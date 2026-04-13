/** Shapes returned by the backend (JSON). Decimal fields may arrive as string. */

export interface StoreListItem {
  id: string;
  name: string;
  slug?: string;
  description?: string | null;
  deliveryFee?: unknown;
  minimumOrder?: unknown;
  city?: string | null;
  state?: string | null;
}

export interface StoreDetail extends StoreListItem {
  ownerId?: string;
  addressLine1?: string | null;
  addressLine2?: string | null;
  postalCode?: string | null;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CategoryRow {
  id: string;
  storeId?: string;
  name: string;
  sortOrder: number;
  _count?: { menuItems: number };
}

export interface MenuItemRow {
  id: string;
  storeId?: string;
  categoryId: string | null;
  name: string;
  description?: string | null;
  price: number | string;
  isAvailable: boolean;
}
