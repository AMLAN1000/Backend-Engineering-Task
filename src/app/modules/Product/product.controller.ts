import httpStatus from "http-status";
import catchAsync from "../../../shared/catchAsync";
import sendResponse from "../../../shared/sendResponse";
import pick from "../../../shared/pick";
import { ProductService } from "./product.service";

const create = catchAsync(async (req, res) => {
  const result = await ProductService.create(req.body);
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Product created successfully",
    data: result,
  });
});

const update = catchAsync(async (req, res) => {
  const result = await ProductService.update(req.params.id, req.body);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Product updated successfully",
    data: result,
  });
});

const remove = catchAsync(async (req, res) => {
  const result = await ProductService.remove(req.params.id);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Product deactivated successfully",
    data: result,
  });
});

const getSingle = catchAsync(async (req, res) => {
  const result = await ProductService.getSingle(req.params.id);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Product retrieved successfully",
    data: result,
  });
});

const getAll = catchAsync(async (req, res) => {
  const query = pick(req.query, ["searchTerm", "categoryId", "page", "limit"]);
  const result = await ProductService.getAll(query);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Products retrieved successfully",
    meta: result.meta,
    data: result.data,
  });
});

const recommend = catchAsync(async (req, res) => {
  const result = await ProductService.recommend(
    req.params.id,
    Number(req.query.limit) || 10,
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Recommended products retrieved successfully",
    data: result,
  });
});

export const ProductController = {
  create,
  update,
  remove,
  getSingle,
  getAll,
  recommend,
};
