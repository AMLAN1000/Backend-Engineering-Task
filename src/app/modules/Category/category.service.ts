import httpStatus from "http-status";
import prisma from "../../../shared/prisma";
import redisClient from "../../../shared/redisClient";
import ApiError from "../../../errors/ApiErrors";

const CACHE_KEY = "category:tree";
const CACHE_TTL = 60 * 60; // 1 hour

const invalidateTreeCache = async () => {
  await redisClient.del(CACHE_KEY);
};

const create = async (payload: { name: string; parentId?: string | null }) => {
  if (payload.parentId) {
    const parent = await prisma.category.findUnique({
      where: { id: payload.parentId },
    });
    if (!parent) {
      throw new ApiError(
        httpStatus.NOT_FOUND,
        "Parent category not found",
        "PARENT_NOT_FOUND",
      );
    }
  }
  const category = await prisma.category.create({ data: payload });
  await invalidateTreeCache();
  return category;
};

const update = async (
  id: string,
  payload: { name?: string; parentId?: string | null },
) => {
  const existing = await prisma.category.findUnique({ where: { id } });
  if (!existing)
    throw new ApiError(
      httpStatus.NOT_FOUND,
      "Category not found",
      "CATEGORY_NOT_FOUND",
    );
  if (payload.parentId === id) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "A category cannot be its own parent",
      "INVALID_PARENT",
    );
  }
  const category = await prisma.category.update({
    where: { id },
    data: payload,
  });
  await invalidateTreeCache();
  return category;
};

const remove = async (id: string) => {
  const childCount = await prisma.category.count({ where: { parentId: id } });
  if (childCount > 0) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Cannot delete a category with child categories",
      "HAS_CHILDREN",
    );
  }
  await prisma.category.delete({ where: { id } });
  await invalidateTreeCache();
  return null;
};

const getTree = async () => {
  const cached = await redisClient.get(CACHE_KEY);
  if (cached) return JSON.parse(cached);

  const categories = await prisma.category.findMany({
    include: { _count: { select: { products: true } } },
    orderBy: { name: "asc" },
  });

  const nodeMap = new Map<string, any>();
  categories.forEach((cat) => {
    nodeMap.set(cat.id, {
      id: cat.id,
      name: cat.name,
      parentId: cat.parentId,
      productCount: cat._count.products,
      children: [],
    });
  });

  const roots: any[] = [];
  nodeMap.forEach((node) => {
    if (node.parentId && nodeMap.has(node.parentId)) {
      nodeMap.get(node.parentId).children.push(node);
    } else {
      roots.push(node);
    }
  });

  await redisClient.set(CACHE_KEY, JSON.stringify(roots), "EX", CACHE_TTL);
  return roots;
};


const getDescendantIds = async (categoryId: string): Promise<string[]> => {
  const tree = await getTree();

  const findNode = (nodes: any[]): any | null => {
    for (const node of nodes) {
      if (node.id === categoryId) return node;
      const found = findNode(node.children);
      if (found) return found;
    }
    return null;
  };

  const target = findNode(tree);
  if (!target) return [categoryId];

  const ids: string[] = [];
  const dfs = (node: any) => {
    ids.push(node.id);
    node.children.forEach(dfs);
  };
  dfs(target);
  return ids;
};

export const CategoryService = {
  create,
  update,
  remove,
  getTree,
  getDescendantIds,
};
