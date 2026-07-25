import httpStatus from "http-status";
import prisma from "../../../shared/prisma";
import ApiError from "../../../errors/ApiErrors";
import { Order, OrderLineInput } from "./order.class";

const create = async (
  userId: string,
  payload: { items: { productId: string; quantity: number }[] },
) => {
  // Fetch all products in one query, validate existence/stock/status before touching the DB further
  const productIds = payload.items.map((i) => i.productId);
  const products = await prisma.product.findMany({
    where: { id: { in: productIds } },
  });

  const productMap = new Map(products.map((p) => [p.id, p]));

  const lineInputs: OrderLineInput[] = payload.items.map((item) => {
    const product = productMap.get(item.productId);

    if (!product) {
      throw new ApiError(
        httpStatus.NOT_FOUND,
        `Product ${item.productId} not found`,
        "PRODUCT_NOT_FOUND",
      );
    }
    if (product.status !== "ACTIVE") {
      throw new ApiError(
        httpStatus.BAD_REQUEST,
        `Product ${product.name} is not available`,
        "PRODUCT_INACTIVE",
      );
    }
    if (product.stock < item.quantity) {
      throw new ApiError(
        httpStatus.BAD_REQUEST,
        `Insufficient stock for ${product.name}`,
        "INSUFFICIENT_STOCK",
      );
    }

    return {
      productId: product.id,
      quantity: item.quantity,
      unitPrice: Number(product.price),
    };
  });

  // OOP class handles all arithmetic — service layer stays orchestration-only
  const order = new Order(lineInputs);
  const lines = order.getLines();
  const total = order.getTotal();

  // Note: stock is NOT decremented here — only reserved by validation above.
  // Actual decrement happens in ProductService.reduceStock, called by Payment
  // confirmation, inside the same transaction as the payment status update.
  const created = await prisma.order.create({
    data: {
      userId,
      totalAmount: total,
      status: "PENDING",
      items: {
        create: lines.map((line) => ({
          productId: line.productId,
          quantity: line.quantity,
          price: line.unitPrice,
          subtotal: line.subtotal,
        })),
      },
    },
    include: { items: { include: { product: true } } },
  });

  return created;
};

const getSingle = async (orderId: string, userId: string, role: string) => {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: { include: { product: true } }, payments: true },
  });

  if (!order) {
    throw new ApiError(
      httpStatus.NOT_FOUND,
      "Order not found",
      "ORDER_NOT_FOUND",
    );
  }
  // Users can only view their own orders; admins can view any
  if (role !== "ADMIN" && order.userId !== userId) {
    throw new ApiError(
      httpStatus.FORBIDDEN,
      "You do not have access to this order",
      "FORBIDDEN",
    );
  }

  return order;
};

const getMyOrders = async (userId: string) => {
  return prisma.order.findMany({
    where: { userId },
    include: { items: { include: { product: true } }, payments: true },
    orderBy: { createdAt: "desc" },
  });
};

const cancel = async (orderId: string, userId: string, role: string) => {
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order)
    throw new ApiError(
      httpStatus.NOT_FOUND,
      "Order not found",
      "ORDER_NOT_FOUND",
    );
  if (role !== "ADMIN" && order.userId !== userId) {
    throw new ApiError(
      httpStatus.FORBIDDEN,
      "You do not have access to this order",
      "FORBIDDEN",
    );
  }
  if (order.status === "PAID") {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Cannot cancel a paid order",
      "ORDER_ALREADY_PAID",
    );
  }

  return prisma.order.update({
    where: { id: orderId },
    data: { status: "CANCELED" },
  });
};

export const OrderService = { create, getSingle, getMyOrders, cancel };
