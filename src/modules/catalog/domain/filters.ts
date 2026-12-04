export const ADMIN_PRODUCT_STATUS_VALUES = ['active', 'inactive'] as const;
export const ADMIN_PRODUCT_STOCK_VALUES = ['in', 'out'] as const;

export type AdminProductStatus = (typeof ADMIN_PRODUCT_STATUS_VALUES)[number];
export type AdminProductStock = (typeof ADMIN_PRODUCT_STOCK_VALUES)[number];

export type AdminProductFilters = {
  q?: string;
  category?: string;
  status?: AdminProductStatus;
  stock?: AdminProductStock;
};
