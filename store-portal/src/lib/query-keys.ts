/** Chaves estáveis para TanStack Query (invalidação / cache). */
export const qk = {
  stores: ['stores'] as const,
  store: (id: string) => ['store', id] as const,
  menuCategories: (storeId: string) => ['menu', 'categories', storeId] as const,
  menuItems: (storeId: string) => ['menu', 'items', storeId] as const,
  storeOrders: (storeId: string) => ['orders', 'store', storeId] as const,
};
