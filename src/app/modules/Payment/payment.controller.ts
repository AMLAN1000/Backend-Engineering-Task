import httpStatus from "http-status";
import Stripe from "stripe";
import catchAsync from "../../../shared/catchAsync";
import sendResponse from "../../../shared/sendResponse";
import config from "../../../config";
import ApiError from "../../../errors/ApiErrors";
import { PaymentService } from "./payment.service";

const stripe = new Stripe(config.stripe.secret_key as string, {
  apiVersion: "2024-06-20",
});

const initiate = catchAsync(async (req, res) => {
  const result = await PaymentService.initiate(req.user.id, req.body);
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Payment initiated successfully",
    data: result,
  });
});

const verify = catchAsync(async (req, res) => {
  const result = await PaymentService.verifyAndFinalize(
    req.params.provider,
    req.body.transactionId,
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Payment verified successfully",
    data: result,
  });
});

const stripeWebhook = catchAsync(async (req, res) => {
  const signature = req.headers["stripe-signature"] as string;
  let event: Stripe.Event;

  try {
    // req.body is a raw Buffer here because of the express.raw() middleware in app.ts
    event = stripe.webhooks.constructEvent(
      req.body,
      signature,
      config.stripe.webhook_secret as string,
    );
  } catch (err: any) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      `Webhook signature verification failed: ${err.message}`,
      "INVALID_SIGNATURE",
    );
  }

  if (
    event.type === "payment_intent.succeeded" ||
    event.type === "payment_intent.payment_failed"
  ) {
    const paymentIntent = event.data.object as Stripe.PaymentIntent;
    await PaymentService.verifyAndFinalize("stripe", paymentIntent.id);
  }

  res.status(httpStatus.OK).json({ received: true });
});

const bkashCallback = catchAsync(async (req, res) => {
  const invoiceId = (req.query.invoice_id || req.body.invoice_id) as string;

  if (invoiceId) {
    await PaymentService.finalizeBkashPayment(invoiceId);
  }
  res.redirect(
    `${process.env.FRONTEND_BASE_URL}/payment-result?invoice_id=${invoiceId}`,
  );
});

export const PaymentController = {
  initiate,
  verify,
  stripeWebhook,
  bkashCallback,
};
