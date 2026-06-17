export type Category = "T恤" | "牛仔裤" | "外套" | "裙子";
export type Size = "S" | "M" | "L" | "XL";

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: Category;
  color: string;
  size: Size;
  costPrice: number;
  salePrice: number;
  stock: number;
  image?: string;
  createdAt: string;
}

export interface SaleRecord {
  id: string;
  productId: string;
  sku: string;
  name: string;
  size: Size;
  color: string;
  price: number;
  quantity: number;
  soldAt: string;
}

export interface InventoryRecord {
  id: string;
  productId: string;
  sku: string;
  systemStock: number;
  actualStock: number;
  diff: number;
  checkedAt: string;
  batchId: string;
}

export interface PendingInventoryItem {
  productId: string;
  sku: string;
  name: string;
  category: Category;
  color: string;
  size: Size;
  systemStock: number;
  actualStock: number | null;
}

export type StockAdjustmentSource =
  | "product_create"
  | "product_update"
  | "sale"
  | "sale_cancel"
  | "inventory"
  | "purchase";

export interface StockAdjustmentRecord {
  id: string;
  productId: string;
  sku: string;
  name: string;
  source: StockAdjustmentSource;
  sourceDesc: string;
  beforeStock: number;
  afterStock: number;
  change: number;
  createdAt: string;
  referenceId?: string;
}

export interface PurchaseRecord {
  id: string;
  productId: string;
  sku: string;
  name: string;
  quantity: number;
  costPrice: number;
  totalAmount: number;
  supplier: string;
  remark: string;
  createdAt: string;
}

export const CATEGORIES: Category[] = ["T恤", "牛仔裤", "外套", "裙子"];
export const SIZES: Size[] = ["S", "M", "L", "XL"];
export const COLORS = ["白色", "黑色", "灰色", "蓝色", "红色", "绿色", "粉色", "卡其色", "藏青色", "米白色"];
