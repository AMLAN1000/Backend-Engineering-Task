import httpStatus from "http-status";
import prisma from "../../../shared/prisma";
import ApiError from "../../../errors/ApiErrors";
import { getPaymentStrategy } from "./strategies/payment-strategy.factory";
import { ProductService } from "../Product/product.service";

const initiate = async (
  userId: string,
  payload: { orderId: string; provider: string; paymentMethodId?: string },
) => {
  const order = await prisma.order.findUnique({
    where: { id: payload.orderId },
    include: { user: true },
  });

  if (!order)
    throw new ApiError(
      httpStatus.NOT_FOUND,
      "Order not found",
      "ORDER_NOT_FOUND",
    );
  if (order.userId !== userId)
    throw new ApiError(
      httpStatus.FORBIDDEN,
      "This is not your order",
      "FORBIDDEN",
    );
  if (order.status !== "PENDING") {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      `Order is already ${order.status.toLowerCase()}`,
      "INVALID_ORDER_STATE",
    );
  }

  const strategy = getPaymentStrategy(payload.provider);
  const result = await strategy.initiate(
    order.id,
    Number(order.totalAmount),
    payload.paymentMethodId,
    order.user.email,
  );

  const payment = await prisma.payment.create({
    data: {
      orderId: order.id,
      provider: payload.provider.toUpperCase() as "STRIPE" | "BKASH",
      transactionId: result.transactionId,
      status: "PENDING",
      rawResponse: result.rawResponse,
    },
  });

  return {
    payment,
    redirectUrl: result.redirectUrl,
    clientSecret: result.clientSecret,
  };
};

const verifyAndFinalize = async (provider: string, transactionId: string) => {
  const payment = await prisma.payment.findUnique({
    where: { transactionId },
    include: { order: { include: { items: true } } },
  });

  if (!payment)
    throw new ApiError(
      httpStatus.NOT_FOUND,
      "Payment not found",
      "PAYMENT_NOT_FOUND",
    );

  // Idempotency: webhooks can fire more than once — don't double-decrement stock
  if (payment.status === "SUCCESS") {
    return payment;
  }

  const strategy = getPaymentStrategy(provider);
  const result = await strategy.verify(transactionId);

  if (result.status === "SUCCESS") {
    await prisma.$transaction(async (tx) => {
      for (const item of payment.order.items) {
        await ProductService.reduceStock(item.productId, item.quantity, tx);
      }
      await tx.order.update({
        where: { id: payment.orderId },
        data: { status: "PAID" },
      });
      await tx.payment.update({
        where: { id: payment.id },
        data: { status: "SUCCESS", rawResponse: result.rawResponse },
      });
    });
  } else {
    await prisma.payment.update({
      where: { id: payment.id },
      data: { status: result.status, rawResponse: result.rawResponse },
    });
  }

  return prisma.payment.findUnique({ where: { id: payment.id } });
};

const finalizeBkashPayment = async (invoiceId: string) => {
  const strategy = getPaymentStrategy("bkash");
  const result = await strategy.verify(invoiceId);

  const orderId =
    result.rawResponse?.metadata?.order_id ??
    result.rawResponse?.metadata?.orderId;
  if (!orderId) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Could not resolve order from payment metadata",
      "METADATA_MISSING",
    );
  }

  const payment = await prisma.payment.findFirst({
    where: { orderId },
    include: { order: { include: { items: true } } },
  });

  if (!payment)
    throw new ApiError(
      httpStatus.NOT_FOUND,
      "Payment not found",
      "PAYMENT_NOT_FOUND",
    );

  if (payment.status === "SUCCESS") return payment; // idempotent

  if (result.status === "SUCCESS") {
    await prisma.$transaction(async (tx) => {
      for (const item of payment.order.items) {
        await ProductService.reduceStock(item.productId, item.quantity, tx);
      }
      await tx.order.update({
        where: { id: payment.orderId },
        data: { status: "PAID" },
      });
      await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: "SUCCESS",
          transactionId: invoiceId,
          rawResponse: result.rawResponse,
        },
      });
    });
  } else {
    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        transactionId: invoiceId,
        status: result.status,
        rawResponse: result.rawResponse,
      },
    });
  }

  return prisma.payment.findUnique({ where: { id: payment.id } });
};

export const PaymentService = {
  initiate,
  verifyAndFinalize,
  finalizeBkashPayment,
};
