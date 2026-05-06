import { useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import { getApiBaseUrl } from '@/lib/api-env';
import { fetchOrderById } from '@/queries/orders-queries';
import {
  mergeOrderIntoList,
  sortOrdersByCreatedDesc,
} from '@/lib/orders-merge';
import { getAccessToken } from '@/lib/tokens';
import type {
  OrderRealtimeEventPayload,
  StoreOrderRow,
} from '@/lib/domain-types';
import type { QueryClient } from '@tanstack/react-query';
import { qk } from '@/lib/query-keys';

export type StoreOrdersRealtimeStatus =
  | 'idle'
  | 'connecting'
  | 'connected'
  | 'error';

type Params = {
  storeId: string | undefined;
  enabled: boolean;
  queryClient: QueryClient;
};

/**
 * Conecta ao namespace `/realtime`, entra na sala da loja e reconcilia eventos com o cache React Query.
 */
export function useStoreOrdersRealtime({
  storeId,
  enabled,
  queryClient,
}: Params): StoreOrdersRealtimeStatus {
  const [status, setStatus] = useState<StoreOrdersRealtimeStatus>('idle');

  const handlerRef = useRef<(payload: OrderRealtimeEventPayload) => void>(
    () => {},
  );

  handlerRef.current = (payload: OrderRealtimeEventPayload) => {
    if (!storeId || payload.storeId !== storeId) return;

    queryClient.setQueryData<StoreOrderRow[]>(
      qk.storeOrders(storeId),
      (prev) => {
        const list = prev ?? [];
        const i = list.findIndex((o) => o.id === payload.orderId);
        if (i >= 0) {
          const copy = [...list];
          copy[i] = { ...copy[i], status: payload.status };
          return sortOrdersByCreatedDesc(copy);
        }
        return list;
      },
    );

    const after = queryClient.getQueryData<StoreOrderRow[]>(
      qk.storeOrders(storeId),
    );
    if (after?.some((o) => o.id === payload.orderId)) return;

    void fetchOrderById(payload.orderId, getAccessToken)
      .then((detail) => {
        queryClient.setQueryData<StoreOrderRow[]>(
          qk.storeOrders(storeId),
          (prev) => mergeOrderIntoList(prev ?? [], detail),
        );
      })
      .catch(() => {
        /* ignore — lista pode ser atualizada no próximo poll manual */
      });
  };

  useEffect(() => {
    if (!enabled || !storeId) {
      setStatus('idle');
      return;
    }

    const token = getAccessToken();
    if (!token) {
      setStatus('idle');
      return;
    }

    setStatus('connecting');
    const url = `${getApiBaseUrl()}/realtime`;
    const socket: Socket = io(url, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 8,
      reconnectionDelay: 1000,
    });

    const onOrderEvent = (payload: OrderRealtimeEventPayload) => {
      handlerRef.current(payload);
    };

    socket.on('connect', () => {
      const tryJoin = (attempt = 0) => {
        socket.emit(
          'joinStore',
          { storeId },
          (ack: { ok?: boolean; error?: string } | undefined) => {
            if (ack?.ok) {
              setStatus('connected');
              return;
            }
            if (ack?.error === 'unauthorized' && attempt < 6) {
              window.setTimeout(
                () => tryJoin(attempt + 1),
                40 * (attempt + 1),
              );
              return;
            }
            setStatus('error');
          },
        );
      };
      tryJoin();
    });

    socket.on('connect_error', () => setStatus('error'));
    socket.on('disconnect', () => {
      setStatus((s) => (s === 'connected' ? 'connecting' : s));
    });

    socket.on('order.event', onOrderEvent);

    return () => {
      socket.off('order.event', onOrderEvent);
      socket.disconnect();
      setStatus('idle');
    };
  }, [enabled, storeId, queryClient]);

  return status;
}
