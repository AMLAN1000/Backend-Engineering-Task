import express from "express";
import auth from "../../middlewares/auth";
import validateRequest from "../../middlewares/validateRequest";
import { UserValidation } from "./user.validation";
import { UserController } from "./user.controller";

const router = express.Router();

router.get("/me", auth("ADMIN", "USER"), UserController.getProfile);
router.patch(
  "/me",
  auth("ADMIN", "USER"),
  validateRequest(UserValidation.updateProfile),
  UserController.updateProfile,
);

export const UserRoutes = router;
