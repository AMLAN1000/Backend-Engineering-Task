import express from "express";
import auth from "../../middlewares/auth";
import validateRequest from "../../middlewares/validateRequest";
import { OrderValidation } from "./order.validation";
import { OrderController } from "./order.controller";

const router = express.Router();

router.post(
  "/",
  auth("ADMIN", "USER"),
  validateRequest(OrderValidation.create),
  OrderController.create,
);
router.get("/my-orders", auth("ADMIN", "USER"), OrderController.getMyOrders);
router.get("/:id", auth("ADMIN", "USER"), OrderController.getSingle);
router.patch("/:id/cancel", auth("ADMIN", "USER"), OrderController.cancel);

export const OrderRoutes = router;
