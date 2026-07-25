import { NextFunction, Request, Response } from "express";
import config from "../../config";
import { JwtPayload, Secret } from "jsonwebtoken";
import httpStatus from "http-status";
import ApiError from "../../errors/ApiErrors";
import { jwtHelpers } from "../../helpers/jwtHelpers";
import prisma from "../../shared/prisma";
import { UserRole } from "@prisma/client";

const auth = (...roles: UserRole[]) => {
  return async (
    req: Request & { user?: any },
    res: Response,
    next: NextFunction,
  ) => {
    try {
      const token = req.headers.authorization;

      if (!token) {
        throw new ApiError(
          httpStatus.UNAUTHORIZED,
          "You are not authorized!",
          "UNAUTHORIZED",
        );
      }

      const verifiedUser = jwtHelpers.verifyToken(
        token,
        config.jwt.jwt_secret as Secret,
      );
      const { id, role } = verifiedUser;

      // 🔎 Check user in DB
      const user = await prisma.user.findUnique({
        where: { id },
      });

      if (!user) {
        throw new ApiError(
          httpStatus.NOT_FOUND,
          "User not found!",
          "USER_NOT_FOUND",
        );
      }

      req.user = verifiedUser as JwtPayload;

      // ✅ Role-based access
      if (roles.length && !roles.includes(role)) {
        throw new ApiError(httpStatus.FORBIDDEN, "Forbidden!", "FORBIDDEN");
      }

      next();
    } catch (err) {
      next(err);
    }
  };
};

export default auth;
