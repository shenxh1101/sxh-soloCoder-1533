import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  Product,
  SaleRecord,
  InventoryRecord,
  PendingInventoryItem,
  StockAdjustmentRecord,
  StockAdjustmentSource,
  PurchaseRecord,
} from "@/types";
import { generateSeedProducts } from "@/data/seedData";

export type AddInventoryResult =
  | { status: "added"; item: PendingInventoryItem }
  | { status: "duplicate"; item: PendingInventoryItem }
  | { status: "notfound"; sku: string };

interface StoreState {
  products: Product[];
  sales: SaleRecord[];
  inventoryRecords: InventoryRecord[];
  stockAdjustments: StockAdjustmentRecord[];
  purchases: PurchaseRecord[];
  pendingInventory: PendingInventoryItem[];
  currentBatchId: string | null;

  addProduct: (product: Omit<Product, "id" | "createdAt">) => void;
  updateProduct: (id: string, updates: Partial<Product>) => void;
  deleteProduct: (id: string) => void;
  getProductBySku: (sku: string) => Product | undefined;
  getStockHistoryByProductId: (productId: string) => StockAdjustmentRecord[];
  recordPurchase: (params: {
    productId: string;
    quantity: number;
    costPrice: number;
    supplier: string;
    remark: string;
  }) => boolean;

  recordSale: (productId: string, quantity?: number) => boolean;
  cancelSale: (saleId: string) => void;
  getTodaySales: () => SaleRecord[];
  getMonthSales: () => SaleRecord[];

  startInventory: () => string;
  addInventoryItem: (sku: string) => AddInventoryResult;
  updatePendingActualStock: (productId: string, actualStock: number | null) => void;
  removePendingItem: (productId: string) => void;
  confirmInventory: () => InventoryRecord[];
  cancelInventory: () => void;
}

const generateId = () => Math.random().toString(36).substring(2, 15);

const isSameDay = (d1: string, d2: string) => {
  const date1 = new Date(d1);
  const date2 = new Date(d2);
  return (
    date1.getFullYear() === date2.getFullYear() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getDate() === date2.getDate()
  );
};

const isSameMonth = (d1: string, d2: string) => {
  const date1 = new Date(d1);
  const date2 = new Date(d2);
  return date1.getFullYear() === date2.getFullYear() && date1.getMonth() === date2.getMonth();
};

export const useStore = create<StoreState>()(
  persist(
    (set, get) => ({
      products: generateSeedProducts(),
      sales: [],
      inventoryRecords: [],
      stockAdjustments: [],
      purchases: [],
      pendingInventory: [],
      currentBatchId: null,

      getStockHistoryByProductId: (productId) =>
        get().stockAdjustments.filter((a) => a.productId === productId),

      recordPurchase: ({ productId, quantity, costPrice, supplier, remark }) => {
        const state = get();
        const product = state.products.find((p) => p.id === productId);
        if (!product) return false;

        const purchaseId = generateId();
        const now = new Date().toISOString();
        const totalAmount = quantity * costPrice;

        const purchase: PurchaseRecord = {
          id: purchaseId,
          productId: product.id,
          sku: product.sku,
          name: product.name,
          quantity,
          costPrice,
          totalAmount,
          supplier,
          remark,
          createdAt: now,
        };

        const adjustment: StockAdjustmentRecord = {
          id: generateId(),
          productId: product.id,
          sku: product.sku,
          name: product.name,
          source: "purchase",
          sourceDesc: `进货入库 ${quantity} 件，供应商：${supplier || "未填写"}${remark ? `，备注：${remark}` : ""}`,
          beforeStock: product.stock,
          afterStock: product.stock + quantity,
          change: quantity,
          createdAt: now,
          referenceId: purchaseId,
        };

        set((s) => ({
          products: s.products.map((p) =>
            p.id === productId ? { ...p, stock: p.stock + quantity } : p
          ),
          purchases: [purchase, ...s.purchases],
          stockAdjustments: [adjustment, ...s.stockAdjustments],
        }));

        return true;
      },

      addProduct: (product) => {
        const newProduct: Product = {
          ...product,
          id: generateId(),
          createdAt: new Date().toISOString(),
        };
        const adjustment: StockAdjustmentRecord = {
          id: generateId(),
          productId: newProduct.id,
          sku: newProduct.sku,
          name: newProduct.name,
          source: "product_create",
          sourceDesc: "创建商品，初始库存",
          beforeStock: 0,
          afterStock: newProduct.stock,
          change: newProduct.stock,
          createdAt: new Date().toISOString(),
        };
        set((state) => ({
          products: [...state.products, newProduct],
          stockAdjustments: [adjustment, ...state.stockAdjustments],
        }));
      },

      updateProduct: (id, updates) => {
        const state = get();
        const product = state.products.find((p) => p.id === id);
        if (!product) return;

        const stockChanged =
          updates.stock !== undefined && updates.stock !== product.stock;

        const adjustments: StockAdjustmentRecord[] = [];
        if (stockChanged) {
          const oldStock = product.stock;
          const newStock = updates.stock!;
          adjustments.push({
            id: generateId(),
            productId: id,
            sku: product.sku,
            name: product.name,
            source: "product_update",
            sourceDesc: "商品管理中修改库存",
            beforeStock: oldStock,
            afterStock: newStock,
            change: newStock - oldStock,
            createdAt: new Date().toISOString(),
          });
        }

        set((s) => ({
          products: s.products.map((p) => (p.id === id ? { ...p, ...updates } : p)),
          stockAdjustments: [...adjustments, ...s.stockAdjustments],
        }));
      },

      deleteProduct: (id) =>
        set((state) => ({
          products: state.products.filter((p) => p.id !== id),
        })),

      getProductBySku: (sku) => get().products.find((p) => p.sku.toLowerCase() === sku.toLowerCase()),

      recordSale: (productId, quantity = 1) => {
        const state = get();
        const product = state.products.find((p) => p.id === productId);
        if (!product || product.stock < quantity) return false;

        const sale: SaleRecord = {
          id: generateId(),
          productId: product.id,
          sku: product.sku,
          name: product.name,
          size: product.size,
          color: product.color,
          price: product.salePrice,
          quantity,
          soldAt: new Date().toISOString(),
        };

        const adjustment: StockAdjustmentRecord = {
          id: generateId(),
          productId: product.id,
          sku: product.sku,
          name: product.name,
          source: "sale",
          sourceDesc: `销售 ${quantity} 件`,
          beforeStock: product.stock,
          afterStock: product.stock - quantity,
          change: -quantity,
          createdAt: new Date().toISOString(),
          referenceId: sale.id,
        };

        set((s) => ({
          products: s.products.map((p) =>
            p.id === productId ? { ...p, stock: p.stock - quantity } : p
          ),
          sales: [sale, ...s.sales],
          stockAdjustments: [adjustment, ...s.stockAdjustments],
        }));

        return true;
      },

      cancelSale: (saleId) => {
        const state = get();
        const sale = state.sales.find((s) => s.id === saleId);
        if (!sale) return;

        const product = state.products.find((p) => p.id === sale.productId);
        const adjustment: StockAdjustmentRecord = {
          id: generateId(),
          productId: sale.productId,
          sku: sale.sku,
          name: sale.name,
          source: "sale_cancel",
          sourceDesc: `撤销销售，退回 ${sale.quantity} 件`,
          beforeStock: product?.stock ?? 0,
          afterStock: (product?.stock ?? 0) + sale.quantity,
          change: sale.quantity,
          createdAt: new Date().toISOString(),
          referenceId: saleId,
        };

        set((s) => ({
          products: s.products.map((p) =>
            p.id === sale.productId ? { ...p, stock: p.stock + sale.quantity } : p
          ),
          sales: s.sales.filter((x) => x.id !== saleId),
          stockAdjustments: [adjustment, ...s.stockAdjustments],
        }));
      },

      getTodaySales: () => {
        const today = new Date().toISOString();
        return get().sales.filter((s) => isSameDay(s.soldAt, today));
      },

      getMonthSales: () => {
        const now = new Date().toISOString();
        return get().sales.filter((s) => isSameMonth(s.soldAt, now));
      },

      startInventory: () => {
        const batchId = `INV-${new Date().toISOString().slice(0, 10)}-${generateId().slice(0, 6)}`;
        set({ pendingInventory: [], currentBatchId: batchId });
        return batchId;
      },

      addInventoryItem: (sku) => {
        const state = get();
        const normalizedSku = sku.trim().toLowerCase();
        const product = state.products.find((p) => p.sku.toLowerCase() === normalizedSku);
        if (!product) return { status: "notfound", sku: sku.trim() };

        const existing = state.pendingInventory.find((pi) => pi.productId === product.id);
        if (existing) return { status: "duplicate", item: existing };

        const item: PendingInventoryItem = {
          productId: product.id,
          sku: product.sku,
          name: product.name,
          category: product.category,
          color: product.color,
          size: product.size,
          systemStock: product.stock,
          actualStock: null,
        };

        set((s) => ({ pendingInventory: [...s.pendingInventory, item] }));
        return { status: "added", item };
      },

      updatePendingActualStock: (productId, actualStock) =>
        set((state) => ({
          pendingInventory: state.pendingInventory.map((pi) =>
            pi.productId === productId ? { ...pi, actualStock } : pi
          ),
        })),

      removePendingItem: (productId) =>
        set((state) => ({
          pendingInventory: state.pendingInventory.filter((pi) => pi.productId !== productId),
        })),

      confirmInventory: () => {
        const state = get();
        const batchId = state.currentBatchId || generateId();
        const now = new Date().toISOString();

        const records: InventoryRecord[] = state.pendingInventory
          .filter((pi) => pi.actualStock !== null)
          .map((pi) => ({
            id: generateId(),
            productId: pi.productId,
            sku: pi.sku,
            systemStock: pi.systemStock,
            actualStock: pi.actualStock!,
            diff: pi.actualStock! - pi.systemStock,
            checkedAt: now,
            batchId,
          }));

        const adjustments: StockAdjustmentRecord[] = records
          .filter((r) => r.diff !== 0)
          .map((r) => {
            const pi = state.pendingInventory.find((p) => p.productId === r.productId)!;
            const diffText =
              r.diff > 0 ? `盘盈 +${r.diff} 件` : `盘亏 ${r.diff} 件`;
            return {
              id: generateId(),
              productId: r.productId,
              sku: r.sku,
              name: pi.name,
              source: "inventory" as StockAdjustmentSource,
              sourceDesc: `盘点调整（批次 ${batchId}）：${diffText}`,
              beforeStock: r.systemStock,
              afterStock: r.actualStock,
              change: r.diff,
              createdAt: now,
              referenceId: batchId,
            };
          });

        const updatedProducts = state.products.map((p) => {
          const record = records.find((r) => r.productId === p.id);
          if (record) {
            return { ...p, stock: record.actualStock };
          }
          return p;
        });

        set({
          products: updatedProducts,
          inventoryRecords: [...records, ...state.inventoryRecords],
          stockAdjustments: [...adjustments, ...state.stockAdjustments],
          pendingInventory: [],
          currentBatchId: null,
        });

        return records;
      },

      cancelInventory: () =>
        set({ pendingInventory: [], currentBatchId: null }),
    }),
    {
      name: "clothing-inventory-store",
    }
  )
);
