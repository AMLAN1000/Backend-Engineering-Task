import httpStatus from "http-status";
import prisma from "../../../shared/prisma";
import ApiError from "../../../errors/ApiErrors";
import { paginationHelper } from "../../../helpers/paginationHelper";
import { CategoryService } from "../Category/category.service";

const create = async (payload: any) => {
  const existing = await prisma.product.findUnique({
    where: { sku: payload.sku },
  });
  if (existing)
    throw new ApiError(httpStatus.CONFLICT, "SKU already exists", "SKU_TAKEN");
  return prisma.product.create({ data: payload });
};

const update = async (id: string, payload: any) => {
  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing)
    throw new ApiError(
      httpStatus.NOT_FOUND,
      "Product not found",
      "PRODUCT_NOT_FOUND",
    );
  return prisma.product.update({ where: { id }, data: payload });
};

const remove = async (id: string) => {
  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing)
    throw new ApiError(
      httpStatus.NOT_FOUND,
      "Product not found",
      "PRODUCT_NOT_FOUND",
    );
  return prisma.product.update({ where: { id }, data: { status: "INACTIVE" } });
};

const getSingle = async (id: string) => {
  const product = await prisma.product.findUnique({
    where: { id },
    include: { category: true },
  });
  if (!product)
    throw new ApiError(
      httpStatus.NOT_FOUND,
      "Product not found",
      "PRODUCT_NOT_FOUND",
    );
  return product;
};

// List with pagination + optional category filter that expands to subcategories via DFS
const getAll = async (query: Record<string, any>) => {
  const { page, limit, skip } = paginationHelper.calculatePagination(query);
  const { searchTerm, categoryId } = query;

  const andConditions: any[] = [{ status: "ACTIVE" }];

  if (searchTerm) {
    andConditions.push({
      OR: [
        { name: { contains: searchTerm, mode: "insensitive" } },
        { sku: { contains: searchTerm, mode: "insensitive" } },
      ],
    });
  }

  if (categoryId) {
    const categoryIds = await CategoryService.getDescendantIds(categoryId);
    andConditions.push({ categoryId: { in: categoryIds } });
  }

  const where = { AND: andConditions };

  const [data, total] = await Promise.all([
    prisma.product.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: { category: true },
    }),
    prisma.product.count({ where }),
  ]);

  return { meta: { page, limit, total }, data };
};

// Recommend products from the same category subtree (DFS via CategoryService)
const recommend = async (productId: string, limit = 10) => {
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product)
    throw new ApiError(
      httpStatus.NOT_FOUND,
      "Product not found",
      "PRODUCT_NOT_FOUND",
    );
  if (!product.categoryId) return [];

  const categoryIds = await CategoryService.getDescendantIds(
    product.categoryId,
  );

  return prisma.product.findMany({
    where: {
      categoryId: { in: categoryIds },
      id: { not: productId },
      status: "ACTIVE",
    },
    take: limit,
    orderBy: { createdAt: "desc" },
  });
};

// Deterministic, race-safe stock reduction — atomic conditional update inside a transaction.
// Called by Order/Payment service after a payment succeeds.
const reduceStock = async (
  productId: string,
  quantity: number,
  tx: any = prisma,
) => {
  const result = await tx.product.updateMany({
    where: { id: productId, stock: { gte: quantity } },
    data: { stock: { decrement: quantity } },
  });
  if (result.count === 0) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      `Insufficient stock for product ${productId}`,
      "INSUFFICIENT_STOCK",
    );
  }
};

export const ProductService = {
  create,
  update,
  remove,
  getSingle,
  getAll,
  recommend,
  reduceStock,
};
