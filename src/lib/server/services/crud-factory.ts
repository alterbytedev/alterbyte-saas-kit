import "server-only";

/**
 * Minimal Prisma delegate shape for generic CRUD. Pass `prisma.yourModel` from the generated client.
 */
export type CrudDelegate<TEntity, TInput> = {
  findMany: (args?: {
    skip?: number;
    take?: number;
    orderBy?: Record<string, "asc" | "desc">;
    where?: Record<string, unknown>;
  }) => Promise<TEntity[]>;
  findUnique: (args: { where: { id: string } }) => Promise<TEntity | null>;
  create: (args: { data: TInput }) => Promise<TEntity>;
  update: (args: { where: { id: string }; data: TInput }) => Promise<TEntity>;
  delete: (args: { where: { id: string } }) => Promise<unknown>;
  count: (args?: { where?: Record<string, unknown> }) => Promise<number>;
};

export type CrudListOptions = {
  skip: number;
  take: number;
  sort: string;
  order: "asc" | "desc";
  search?: string;
  searchField?: string;
};

export function createCrudService<TEntity, TInput>(
  delegate: CrudDelegate<TEntity, TInput>,
  allowedSortFields: readonly string[]
) {
  const defaultSort = allowedSortFields[0] ?? "createdAt";
  const isAllowedSort = (field: string): field is (typeof allowedSortFields)[number] =>
    allowedSortFields.includes(field as (typeof allowedSortFields)[number]);
  const isAllowedOrder = (order: string): order is "asc" | "desc" =>
    order === "asc" || order === "desc";

  return {
    list: async (
      options: CrudListOptions
    ): Promise<{ items: TEntity[]; total: number }> => {
      const sort = isAllowedSort(options.sort) ? options.sort : defaultSort;
      const order = isAllowedOrder(options.order) ? options.order : "desc";

      const searchField = options.searchField ?? "name";
      const where =
        options.search && options.search.trim()
          ? {
              [searchField]: {
                contains: options.search.trim(),
                mode: "insensitive" as const,
              },
            }
          : undefined;

      const [items, total] = await Promise.all([
        delegate.findMany({
          skip: options.skip,
          take: options.take,
          orderBy: { [sort]: order },
          where,
        }),
        delegate.count({ where }),
      ]);
      return { items, total };
    },

    getById: async (id: string): Promise<TEntity | null> => {
      return delegate.findUnique({ where: { id } });
    },

    create: async (data: TInput): Promise<TEntity> => {
      return delegate.create({ data });
    },

    update: async (id: string, data: TInput): Promise<TEntity> => {
      return delegate.update({ where: { id }, data });
    },

    delete: async (id: string): Promise<void> => {
      await delegate.delete({ where: { id } });
    },

    isAllowedSort,
    isAllowedOrder,
    defaultSort,
  };
}
