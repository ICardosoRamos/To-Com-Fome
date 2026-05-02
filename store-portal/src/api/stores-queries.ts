/**
 * Loja: React Query + client gerado (OpenAPI). Não usar src/hooks/api.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { StoresApi } from '@/api/generated/apis/StoresApi';
import type { CreateStoreDto } from '@/api/generated/models/CreateStoreDto';
import { createOpenApiConfiguration } from '@/api/openapi-configuration';
import { getAccessToken } from '@/api/tokens';
import { readJson } from '@/api/json';
import { patchStoreJson } from '@/api/stores-http';
import { fetchStoresMine } from '@/api/stores-mine';
import type { StoreDetail } from '@/api/types';
import { qk } from '@/api/query-keys';

function storesApi() {
  return new StoresApi(createOpenApiConfiguration(getAccessToken));
}

export function useStoresListQuery(enabled: boolean) {
  return useQuery({
    queryKey: qk.stores,
    enabled,
    queryFn: () => fetchStoresMine(),
  });
}

export function useStoreDetailQuery(storeId: string | null, enabled: boolean) {
  return useQuery({
    queryKey: storeId ? qk.store(storeId) : ['store', 'none'],
    enabled: enabled && !!storeId,
    queryFn: async () => {
      const id = storeId as string;
      const raw = await storesApi().storesControllerGetByIdRaw({ id });
      return readJson<StoreDetail>(raw.raw);
    },
  });
}

export function useCreateStoreMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (dto: CreateStoreDto) => {
      await storesApi().storesControllerCreate({ createStoreDto: dto });
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: qk.stores });
    },
  });
}

export function useUpdateStoreMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vars: {
      storeId: string;
      body: Record<string, unknown>;
    }) => {
      await patchStoreJson(vars.storeId, vars.body, getAccessToken);
    },
    onSuccess: (_data, vars) => {
      void qc.invalidateQueries({ queryKey: qk.stores });
      void qc.invalidateQueries({ queryKey: qk.store(vars.storeId) });
    },
  });
}
