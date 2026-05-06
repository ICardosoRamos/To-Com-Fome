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

export interface MenuModifierOptionRow {
  id: string;
  groupId: string;
  name: string;
  priceDelta: number | string;
  sortOrder: number;
  nestedMenuItemId: string | null;
}

export interface MenuModifierGroupRow {
  id: string;
  menuItemId: string;
  name: string;
  minSelect: number;
  maxSelect: number | null;
  sortOrder: number;
  options: MenuModifierOptionRow[];
}

export interface MenuItemRow {
  id: string;
  storeId?: string;
  categoryId: string | null;
  name: string;
  description?: string | null;
  price: number | string;
  isAvailable: boolean;
  listedInMenu?: boolean;
  modifierGroups?: MenuModifierGroupRow[];
}

/** Pedido na visão da loja (lista / detalhe API). */
export interface OrderCustomerSummary {
  id?: string;
  email?: string | null;
  fullName?: string | null;
  phone?: string | null;
}

export interface StoreOrderRow {
  id: string;
  storeId: string;
  customerId: string;
  status: string;
  createdAt: string;
  updatedAt?: string;
  customer?: OrderCustomerSummary | null;
}

/** Payload WebSocket `order.event` (backend). */
export interface OrderRealtimeEventPayload {
  event: 'order.created' | 'order.updated';
  orderId: string;
  status: string;
  storeId: string;
  customerId: string;
}
