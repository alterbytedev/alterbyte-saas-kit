import "server-only";

type Delegate = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  findMany: (args?: any) => Promise<unknown[]>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  findUnique: (args: any) => Promise<unknown | null>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  create: (args: any) => Promise<unknown>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  update: (args: any) => Promise<unknown>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  delete: (args: any) => Promise<unknown>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  count: (args?: any) => Promise<number>;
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
  delegate: Delegate,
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
      return { items: items as TEntity[], total };
    },

    getById: async (id: string): Promise<TEntity | null> => {
      const item = await delegate.findUnique({ where: { id } });
      return item as TEntity | null;
    },

    create: async (data: TInput): Promise<TEntity> => {
      const item = await delegate.create({ data });
      return item as TEntity;
    },

    update: async (id: string, data: TInput): Promise<TEntity> => {
      const item = await delegate.update({ where: { id }, data });
      return item as TEntity;
    },

    delete: async (id: string): Promise<void> => {
      await delegate.delete({ where: { id } });
    },

    isAllowedSort,
    isAllowedOrder,
    defaultSort,
  };
}
