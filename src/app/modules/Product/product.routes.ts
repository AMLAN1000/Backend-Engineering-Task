import express from "express";
import auth from "../../middlewares/auth";
import validateRequest from "../../middlewares/validateRequest";
import { ProductValidation } from "./product.validation";
import { ProductController } from "./product.controller";

const router = express.Router();

router.get("/", ProductController.getAll);
router.get("/:id", ProductController.getSingle);
router.get("/:id/recommend", ProductController.recommend);
router.post(
  "/",
  auth("ADMIN"),
  validateRequest(ProductValidation.create),
  ProductController.create,
);
router.patch(
  "/:id",
  auth("ADMIN"),
  validateRequest(ProductValidation.update),
  ProductController.update,
);
router.delete("/:id", auth("ADMIN"), ProductController.remove);

export const ProductRoutes = router;
