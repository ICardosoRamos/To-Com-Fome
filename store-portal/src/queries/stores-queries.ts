/**
 * Loja: React Query + StoresApi gerado.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { StoresApi } from '@/api/generated/apis/StoresApi';
import type { CreateStoreDto } from '@/api/generated/models/CreateStoreDto';
import type { UpdateStoreDto } from '@/api/generated/models/UpdateStoreDto';
import { createOpenApiConfiguration } from '@/lib/openapi-configuration';
import { getAccessToken } from '@/lib/tokens';
import { readJson } from '@/lib/api-json';
import type { StoreDetail, StoreListItem } from '@/lib/domain-types';
import { qk } from '@/lib/query-keys';

function storesApi() {
  return new StoresApi(createOpenApiConfiguration(getAccessToken));
}

export function useStoresListQuery(enabled: boolean) {
  return useQuery({
    queryKey: qk.stores,
    enabled,
    queryFn: async () => {
      const raw = await storesApi().storesControllerListMineRaw();
      const data = await readJson<StoreListItem[]>(raw.raw);
      return Array.isArray(data) ? data : [];
    },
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
      await storesApi().storesControllerUpdate({
        id: vars.storeId,
        updateStoreDto: vars.body as UpdateStoreDto,
      });
    },
    onSuccess: (_data, vars) => {
      void qc.invalidateQueries({ queryKey: qk.stores });
      void qc.invalidateQueries({ queryKey: qk.store(vars.storeId) });
    },
  });
}
