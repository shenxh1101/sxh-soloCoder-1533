import { create } from "zustand";
import { persist } from "zustand/middleware";
import { Product, SaleRecord, InventoryRecord, PendingInventoryItem } from "@/types";
import { generateSeedProducts } from "@/data/seedData";

export type AddInventoryResult =
  | { status: "added"; item: PendingInventoryItem }
  | { status: "duplicate"; item: PendingInventoryItem }
  | { status: "notfound"; sku: string };

interface StoreState {
  products: Product[];
  sales: SaleRecord[];
  inventoryRecords: InventoryRecord[];
  pendingInventory: PendingInventoryItem[];
  currentBatchId: string | null;

  addProduct: (product: Omit<Product, "id" | "createdAt">) => void;
  updateProduct: (id: string, updates: Partial<Product>) => void;
  deleteProduct: (id: string) => void;
  getProductBySku: (sku: string) => Product | undefined;

  recordSale: (productId: string, quantity?: number) => boolean;
  cancelSale: (saleId: string) => void;
  getTodaySales: () => SaleRecord[];
  getMonthSales: () => SaleRecord[];

  startInventory: () => string;
  addInventoryItem: (sku: string) => AddInventoryResult;
  updatePendingActualStock: (productId: string, actualStock: number) => void;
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
      pendingInventory: [],
      currentBatchId: null,

      addProduct: (product) =>
        set((state) => ({
          products: [
            ...state.products,
            { ...product, id: generateId(), createdAt: new Date().toISOString() },
          ],
        })),

      updateProduct: (id, updates) =>
        set((state) => ({
          products: state.products.map((p) => (p.id === id ? { ...p, ...updates } : p)),
        })),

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

        set((s) => ({
          products: s.products.map((p) =>
            p.id === productId ? { ...p, stock: p.stock - quantity } : p
          ),
          sales: [sale, ...s.sales],
        }));

        return true;
      },

      cancelSale: (saleId) => {
        const state = get();
        const sale = state.sales.find((s) => s.id === saleId);
        if (!sale) return;

        set((s) => ({
          products: s.products.map((p) =>
            p.id === sale.productId ? { ...p, stock: p.stock + sale.quantity } : p
          ),
          sales: s.sales.filter((x) => x.id !== saleId),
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
