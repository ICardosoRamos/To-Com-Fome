/**
 * Cardápio: React Query + client gerado (OpenAPI). Não usar src/hooks/api.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MenuApi } from '@/api/generated/apis/MenuApi';
import type { CreateCategoryDto } from '@/api/generated/models/CreateCategoryDto';
import type { CreateMenuItemDto } from '@/api/generated/models/CreateMenuItemDto';
import { createOpenApiConfiguration } from '@/api/openapi-configuration';
import { getAccessToken } from '@/api/tokens';
import { readJson } from '@/api/json';
import type { CategoryRow, MenuItemRow } from '@/api/types';
import { qk } from '@/api/query-keys';

function menuApi() {
  return new MenuApi(createOpenApiConfiguration(getAccessToken));
}

function invalidateMenu(qc: ReturnType<typeof useQueryClient>, storeId: string) {
  void qc.invalidateQueries({ queryKey: qk.menuCategories(storeId) });
  void qc.invalidateQueries({ queryKey: qk.menuItems(storeId) });
}

export function useMenuCategoriesQuery(storeId: string | null, enabled: boolean) {
  return useQuery({
    queryKey: storeId ? qk.menuCategories(storeId) : ['menu', 'categories', 'none'],
    enabled: enabled && !!storeId,
    queryFn: async () => {
      const id = storeId as string;
      const raw = await menuApi().menuControllerListCategoriesRaw({ storeId: id });
      return readJson<CategoryRow[]>(raw.raw);
    },
  });
}

export function useMenuItemsQuery(storeId: string | null, enabled: boolean) {
  return useQuery({
    queryKey: storeId ? qk.menuItems(storeId) : ['menu', 'items', 'none'],
    enabled: enabled && !!storeId,
    queryFn: async () => {
      const id = storeId as string;
      const raw = await menuApi().menuControllerListItemsRaw({ storeId: id });
      return readJson<MenuItemRow[]>(raw.raw);
    },
  });
}

export function useCreateCategoryMutation(storeId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (dto: CreateCategoryDto) => {
      await menuApi().menuControllerCreateCategory({ storeId, createCategoryDto: dto });
    },
    onSuccess: () => invalidateMenu(qc, storeId),
  });
}

export function useUpdateCategoryMutation(storeId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vars: { categoryId: string; name: string }) => {
      await menuApi().menuControllerUpdateCategory({
        storeId,
        categoryId: vars.categoryId,
        body: { name: vars.name },
      });
    },
    onSuccess: () => invalidateMenu(qc, storeId),
  });
}

export function useDeleteCategoryMutation(storeId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (categoryId: string) => {
      await menuApi().menuControllerDeleteCategory({ storeId, categoryId });
    },
    onSuccess: () => invalidateMenu(qc, storeId),
  });
}

export function useCreateMenuItemMutation(storeId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (dto: CreateMenuItemDto) => {
      await menuApi().menuControllerCreateItem({ storeId, createMenuItemDto: dto });
    },
    onSuccess: () => invalidateMenu(qc, storeId),
  });
}

export function useUpdateMenuItemMutation(storeId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vars: { itemId: string; body: Record<string, unknown> }) => {
      await menuApi().menuControllerUpdateItem({
        storeId,
        itemId: vars.itemId,
        body: vars.body,
      });
    },
    onSuccess: () => invalidateMenu(qc, storeId),
  });
}

export function useDeleteMenuItemMutation(storeId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (itemId: string) => {
      await menuApi().menuControllerDeleteItem({ storeId, itemId });
    },
    onSuccess: () => invalidateMenu(qc, storeId),
  });
}
