import "server-only";

import { prisma } from "@/lib/server/prisma";
import type { Product, ProductInput } from "@/lib/validation/product";
import { createCrudService } from "./crud-factory";

const ALLOWED_SORT_FIELDS = ["createdAt", "name"] as const;

const productService = createCrudService<Product, ProductInput>(
  prisma.product,
  ALLOWED_SORT_FIELDS
);

export const listProducts = productService.list;
export const getProductById = productService.getById;
export const createProduct = productService.create;
export const updateProduct = productService.update;
export const deleteProduct = productService.delete;
export const isAllowedProductSort = productService.isAllowedSort;
export const isAllowedProductOrder = productService.isAllowedOrder;

export type ProductListOptions = Parameters<typeof listProducts>[0];
