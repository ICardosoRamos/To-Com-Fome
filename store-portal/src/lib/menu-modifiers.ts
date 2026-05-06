import { MenuApi } from '@/api/generated/apis/MenuApi';
import type { CreateModifierGroupDto } from '@/api/generated/models/CreateModifierGroupDto';
import type { CreateModifierOptionDto } from '@/api/generated/models/CreateModifierOptionDto';
import type { UpdateModifierOptionDto } from '@/api/generated/models/UpdateModifierOptionDto';
import { createOpenApiConfiguration } from '@/lib/openapi-configuration';
import { getAccessToken } from '@/lib/tokens';

function menuApi() {
  return new MenuApi(createOpenApiConfiguration(getAccessToken));
}

export async function createModifierGroupApi(
  storeId: string,
  menuItemId: string,
  body: Pick<
    CreateModifierGroupDto,
    'name' | 'minSelect' | 'maxSelect' | 'sortOrder'
  >,
): Promise<void> {
  await menuApi().menuControllerCreateModifierGroup({
    storeId,
    itemId: menuItemId,
    createModifierGroupDto: body as CreateModifierGroupDto,
  });
}

export async function deleteModifierGroupApi(
  storeId: string,
  menuItemId: string,
  groupId: string,
): Promise<void> {
  await menuApi().menuControllerDeleteModifierGroup({
    storeId,
    itemId: menuItemId,
    groupId,
  });
}

export async function createModifierOptionApi(
  storeId: string,
  menuItemId: string,
  groupId: string,
  body: Pick<
    CreateModifierOptionDto,
    'name' | 'priceDelta' | 'sortOrder' | 'nestedMenuItemId'
  >,
): Promise<void> {
  await menuApi().menuControllerCreateModifierOption({
    storeId,
    itemId: menuItemId,
    groupId,
    createModifierOptionDto: body as CreateModifierOptionDto,
  });
}

export async function deleteModifierOptionApi(
  storeId: string,
  menuItemId: string,
  groupId: string,
  optionId: string,
): Promise<void> {
  await menuApi().menuControllerDeleteModifierOption({
    storeId,
    itemId: menuItemId,
    groupId,
    optionId,
  });
}

export async function updateModifierOptionNestedApi(
  storeId: string,
  menuItemId: string,
  groupId: string,
  optionId: string,
  nestedMenuItemId: string | null,
): Promise<void> {
  const dto: UpdateModifierOptionDto & { nestedMenuItemId?: string } =
    nestedMenuItemId
      ? { nestedMenuItemId }
      : { clearNested: true };
  await menuApi().menuControllerUpdateModifierOption({
    storeId,
    itemId: menuItemId,
    groupId,
    optionId,
    updateModifierOptionDto: dto as UpdateModifierOptionDto,
  });
}
