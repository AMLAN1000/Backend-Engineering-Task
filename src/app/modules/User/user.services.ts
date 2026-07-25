import httpStatus from "http-status";
import prisma from "../../../shared/prisma";
import ApiError from "../../../errors/ApiErrors";

const getProfile = async (userId: string) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      fullName: true,
      email: true,
      role: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!user) {
    throw new ApiError(
      httpStatus.NOT_FOUND,
      "User not found",
      "USER_NOT_FOUND",
    );
  }

  return user;
};

const updateProfile = async (
  userId: string,
  payload: { fullName?: string; email?: string },
) => {
  if (payload.email) {
    const existing = await prisma.user.findUnique({
      where: { email: payload.email },
    });
    if (existing && existing.id !== userId) {
      throw new ApiError(
        httpStatus.CONFLICT,
        "Email already in use",
        "EMAIL_TAKEN",
      );
    }
  }

  const user = await prisma.user.update({
    where: { id: userId },
    data: payload,
    select: {
      id: true,
      fullName: true,
      email: true,
      role: true,
      updatedAt: true,
    },
  });

  return user;
};

export const UserService = { getProfile, updateProfile };
