import "server-only";

import { prisma } from "@/lib/server/prisma";
import type { Customer, CustomerInput } from "@/lib/validation/customer";
import { createCrudService } from "./crud-factory";

const ALLOWED_SORT_FIELDS = [
  "createdAt",
  "name",
  "email",
  "city",
  "companyName",
] as const;

const customerService = createCrudService<Customer, CustomerInput>(
  prisma.customer,
  ALLOWED_SORT_FIELDS
);

export const listCustomers = customerService.list;
export const getCustomerById = customerService.getById;
export const createCustomer = customerService.create;
export const updateCustomer = customerService.update;
export const deleteCustomer = customerService.delete;
export const isAllowedCustomerSort = customerService.isAllowedSort;
export const isAllowedCustomerOrder = customerService.isAllowedOrder;

export type CustomerListOptions = Parameters<typeof listCustomers>[0];
