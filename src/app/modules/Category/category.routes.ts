import express from "express";
import auth from "../../middlewares/auth";
import validateRequest from "../../middlewares/validateRequest";
import { CategoryValidation } from "./category.validation";
import { CategoryController } from "./category.controller";

const router = express.Router();

router.get("/tree", CategoryController.getTree);
router.post(
  "/",
  auth("ADMIN"),
  validateRequest(CategoryValidation.create),
  CategoryController.create,
);
router.patch(
  "/:id",
  auth("ADMIN"),
  validateRequest(CategoryValidation.update),
  CategoryController.update,
);
router.delete("/:id", auth("ADMIN"), CategoryController.remove);

export const CategoryRoutes = router;
