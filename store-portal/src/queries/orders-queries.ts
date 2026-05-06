/**
 * Pedidos da loja: TanStack Query + OrdersApi (OpenAPI gerado).
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { OrdersApi } from '@/api/generated/apis/OrdersApi';
import {
  StoreOrderResponseDtoDecisionEnum,
  type StoreOrderResponseDto,
} from '@/api/generated/models/StoreOrderResponseDto';
import { createOpenApiConfiguration } from '@/lib/openapi-configuration';
import { readJson } from '@/lib/api-json';
import { mergeOrderIntoList, sortOrdersByCreatedDesc } from '@/lib/orders-merge';
import { getAccessToken } from '@/lib/tokens';
import type { StoreOrderRow } from '@/lib/domain-types';
import { qk } from '@/lib/query-keys';

function ordersApi() {
  return new OrdersApi(createOpenApiConfiguration(getAccessToken));
}

export async function fetchOrderById(orderId: string): Promise<StoreOrderRow> {
  const raw = await ordersApi().ordersControllerGetByIdRaw({ id: orderId });
  return readJson<StoreOrderRow>(raw.raw);
}

export function useStoreOrdersQuery(storeId: string | null, enabled: boolean) {
  return useQuery({
    queryKey: storeId ? qk.storeOrders(storeId) : ['orders', 'store', 'none'],
    enabled: enabled && !!storeId,
    queryFn: async () => {
      const raw = await ordersApi().ordersControllerListForStoreRaw({
        storeId: storeId as string,
      });
      const data = await readJson<StoreOrderRow[]>(raw.raw);
      const list = Array.isArray(data) ? data : [];
      return sortOrdersByCreatedDesc(list);
    },
  });
}

export function useRespondToOrderMutation(storeId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vars: {
      orderId: string;
      decision: 'accept' | 'reject';
    }) => {
      const storeOrderResponseDto: StoreOrderResponseDto = {
        decision:
          vars.decision === 'accept'
            ? StoreOrderResponseDtoDecisionEnum.Accept
            : StoreOrderResponseDtoDecisionEnum.Reject,
      };
      const raw = await ordersApi().ordersControllerRespondAsStoreRaw({
        id: vars.orderId,
        storeOrderResponseDto,
      });
      return readJson<StoreOrderRow>(raw.raw);
    },
    onSuccess: (updated: StoreOrderRow) => {
      if (!storeId) return;
      qc.setQueryData<StoreOrderRow[]>(
        qk.storeOrders(storeId),
        (prev) => mergeOrderIntoList(prev ?? [], updated),
      );
    },
  });
}
