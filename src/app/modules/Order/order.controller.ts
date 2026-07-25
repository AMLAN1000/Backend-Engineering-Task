import httpStatus from "http-status";
import catchAsync from "../../../shared/catchAsync";
import sendResponse from "../../../shared/sendResponse";
import { OrderService } from "./order.service";

const create = catchAsync(async (req, res) => {
  const result = await OrderService.create(req.user.id, req.body);
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Order created successfully",
    data: result,
  });
});

const getSingle = catchAsync(async (req, res) => {
  const result = await OrderService.getSingle(
    req.params.id,
    req.user.id,
    req.user.role,
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Order retrieved successfully",
    data: result,
  });
});

const getMyOrders = catchAsync(async (req, res) => {
  const result = await OrderService.getMyOrders(req.user.id);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Orders retrieved successfully",
    data: result,
  });
});

const cancel = catchAsync(async (req, res) => {
  const result = await OrderService.cancel(
    req.params.id,
    req.user.id,
    req.user.role,
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Order canceled successfully",
    data: result,
  });
});

export const OrderController = { create, getSingle, getMyOrders, cancel };
