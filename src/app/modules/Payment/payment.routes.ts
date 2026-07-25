import express from "express";
import auth from "../../middlewares/auth";
import validateRequest from "../../middlewares/validateRequest";
import { PaymentValidation } from "./payment.validation";
import { PaymentController } from "./payment.controller";

const router = express.Router();

router.post(
  "/initiate",
  auth("ADMIN", "USER"),
  validateRequest(PaymentValidation.initiate),
  PaymentController.initiate,
);
router.post(
  "/verify/:provider",
  auth("ADMIN", "USER"),
  validateRequest(PaymentValidation.verify),
  PaymentController.verify,
);

// Webhooks — no auth middleware, these are called by the provider, not your users.
// IMPORTANT: Stripe webhook needs the raw body for signature verification — mount this route
// with express.raw({ type: "application/json" }) BEFORE the global express.json() middleware
// in app.ts, or signature checks will fail. See note below.
router.post("/webhook/stripe", PaymentController.stripeWebhook);
router.get("/webhook/bkash/callback", PaymentController.bkashCallback);

export const PaymentRoutes = router;
