import * as bcrypt from "bcrypt";
import httpStatus from "http-status";
import { Secret } from "jsonwebtoken";
import prisma from "../../../shared/prisma";
import ApiError from "../../../errors/ApiErrors";
import config from "../../../config";
import { jwtHelpers } from "../../../helpers/jwtHelpers";

const generateAuthTokens = (userId: string, role: string) => {
  const accessToken = jwtHelpers.generateToken(
    { id: userId, role },
    config.jwt.jwt_secret as Secret,
    config.jwt.expires_in as string,
  );

  const refreshToken = jwtHelpers.generateToken(
    { id: userId, role },
    config.jwt.refresh_token_secret as Secret,
    config.jwt.refresh_token_expires_in as string,
  );

  return { accessToken, refreshToken };
};

const register = async (payload: {
  fullName: string;
  email: string;
  password: string;
}) => {
  const existing = await prisma.user.findUnique({
    where: { email: payload.email },
  });

  if (existing) {
    throw new ApiError(
      httpStatus.CONFLICT,
      "Email already in use",
      "EMAIL_TAKEN",
    );
  }

  const hashedPassword = await bcrypt.hash(
    payload.password,
    Number(config.bcrypt_salt_rounds),
  );

  const user = await prisma.user.create({
    data: {
      fullName: payload.fullName,
      email: payload.email,
      password: hashedPassword,
    },
    select: {
      id: true,
      fullName: true,
      email: true,
      role: true,
      createdAt: true,
    },
  });

  const tokens = generateAuthTokens(user.id, user.role);

  return { user, ...tokens };
};

const login = async (payload: { email: string; password: string }) => {
  const user = await prisma.user.findUnique({
    where: { email: payload.email },
  });

  if (!user) {
    throw new ApiError(
      httpStatus.NOT_FOUND,
      "Invalid email or password",
      "INVALID_CREDENTIALS",
    );
  }

  const isCorrectPassword = await bcrypt.compare(
    payload.password,
    user.password,
  );

  if (!isCorrectPassword) {
    throw new ApiError(
      httpStatus.UNAUTHORIZED,
      "Invalid email or password",
      "INVALID_CREDENTIALS",
    );
  }

  const tokens = generateAuthTokens(user.id, user.role);
  const { password, ...userWithoutPassword } = user;

  return { user: userWithoutPassword, ...tokens };
};

const refreshToken = async (token: string) => {
  let decoded;
  try {
    decoded = jwtHelpers.verifyToken(
      token,
      config.jwt.refresh_token_secret as Secret,
    );
  } catch (err) {
    throw new ApiError(
      httpStatus.UNAUTHORIZED,
      "Invalid or expired refresh token",
      "INVALID_REFRESH_TOKEN",
    );
  }

  const user = await prisma.user.findUnique({ where: { id: decoded.id } });

  if (!user) {
    throw new ApiError(
      httpStatus.NOT_FOUND,
      "User not found",
      "USER_NOT_FOUND",
    );
  }

  const accessToken = jwtHelpers.generateToken(
    { id: user.id, role: user.role },
    config.jwt.jwt_secret as Secret,
    config.jwt.expires_in as string,
  );

  return { accessToken };
};

export const AuthService = {
  register,
  login,
  refreshToken,
};
