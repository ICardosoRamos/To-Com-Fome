import type { StoreOrderRow } from '@/lib/domain-types';

export function sortOrdersByCreatedDesc(rows: StoreOrderRow[]): StoreOrderRow[] {
  return [...rows].sort(
    (a, b) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

/** Upserta por `id` sem duplicar e ordena por data. */
export function mergeOrderIntoList(
  prev: StoreOrderRow[],
  order: StoreOrderRow,
): StoreOrderRow[] {
  const others = prev.filter((o) => o.id !== order.id);
  return sortOrdersByCreatedDesc([...others, order]);
}
