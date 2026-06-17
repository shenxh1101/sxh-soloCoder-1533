import { useState, useMemo } from "react";
import {
  Shirt, Plus, Search, Edit2, Trash2, Filter, AlertCircle, CheckCircle2, History, ArrowUpRight, ArrowDownRight, Minus, Package
} from "lucide-react";
import { useStore } from "@/store";
import PageHeader from "@/components/PageHeader";
import Modal from "@/components/Modal";
import {
  CATEGORIES,
  SIZES,
  COLORS,
  Category,
  Size,
  Product,
  StockAdjustmentRecord,
  StockAdjustmentSource,
} from "@/types";
import {
  formatPrice,
  formatDateTime,
  getCategoryColor,
  getSizeColor,
  getStockSourceLabel,
  getStockSourceColor,
  cn,
} from "@/lib/utils";

interface FormData {
  sku: string;
  name: string;
  category: Category;
  color: string;
  size: Size;
  costPrice: number;
  salePrice: number;
  stock: number;
}

interface PurchaseFormData {
  productId: string;
  quantity: number;
  costPrice: number;
  supplier: string;
  remark: string;
}

const emptyForm: FormData = {
  sku: "",
  name: "",
  category: "T恤",
  color: COLORS[0],
  size: "M",
  costPrice: 0,
  salePrice: 0,
  stock: 0,
};

const emptyPurchaseForm: PurchaseFormData = {
  productId: "",
  quantity: 1,
  costPrice: 0,
  supplier: "",
  remark: "",
};

const STOCK_SOURCE_FILTERS: { value: StockAdjustmentSource | "all"; label: string }[] = [
  { value: "all", label: "全部来源" },
  { value: "purchase", label: "进货入库" },
  { value: "sale", label: "销售出库" },
  { value: "sale_cancel", label: "撤销销售" },
  { value: "inventory", label: "盘点调整" },
  { value: "product_update", label: "商品管理" },
  { value: "product_create", label: "创建商品" },
];

export default function Products() {
  const { products, addProduct, updateProduct, deleteProduct, getStockHistoryByProductId, recordPurchase } = useStore();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<FormData>(emptyForm);
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [skuCheckState, setSkuCheckState] = useState<"idle" | "ok" | "conflict">("idle");
  const [conflictSku, setConflictSku] = useState<string>("");
  const [submitError, setSubmitError] = useState<string>("");
  const [historyProduct, setHistoryProduct] = useState<Product | null>(null);
  const [historyRecords, setHistoryRecords] = useState<StockAdjustmentRecord[]>([]);
  const [historySourceFilter, setHistorySourceFilter] = useState<StockAdjustmentSource | "all">("all");
  const [historyDateStart, setHistoryDateStart] = useState<string>("");
  const [historyDateEnd, setHistoryDateEnd] = useState<string>("");
  const [isPurchaseModalOpen, setIsPurchaseModalOpen] = useState(false);
  const [purchaseFormData, setPurchaseFormData] = useState<PurchaseFormData>(emptyPurchaseForm);
  const [purchaseSubmitSuccess, setPurchaseSubmitSuccess] = useState(false);

  const checkSkuConflict = (sku: string, excludeId: string | null): boolean => {
    if (!sku.trim()) {
      setSkuCheckState("idle");
      setConflictSku("");
      return false;
    }
    const conflict = products.find(
      (p) => p.sku.toLowerCase() === sku.trim().toLowerCase() && p.id !== excludeId
    );
    if (conflict) {
      setSkuCheckState("conflict");
      setConflictSku(conflict.sku);
      return true;
    } else {
      setSkuCheckState("ok");
      setConflictSku("");
      return false;
    }
  };

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchSearch =
        search === "" ||
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.sku.toLowerCase().includes(search.toLowerCase());
      const matchCategory = filterCategory === "all" || p.category === filterCategory;
      const matchLowStock = !lowStockOnly || p.stock <= 5;
      return matchSearch && matchCategory && matchLowStock;
    });
  }, [products, search, filterCategory, lowStockOnly]);

  const filteredHistoryRecords = useMemo(() => {
    return historyRecords.filter((r) => {
      const matchSource = historySourceFilter === "all" || r.source === historySourceFilter;
      const matchStart =
        !historyDateStart || r.createdAt.slice(0, 10) >= historyDateStart;
      const matchEnd =
        !historyDateEnd || r.createdAt.slice(0, 10) <= historyDateEnd;
      return matchSource && matchStart && matchEnd;
    });
  }, [historyRecords, historySourceFilter, historyDateStart, historyDateEnd]);

  const historyTotals = useMemo(() => {
    const totalIn = filteredHistoryRecords
      .filter((r) => r.change > 0)
      .reduce((sum, r) => sum + r.change, 0);
    const totalOut = filteredHistoryRecords
      .filter((r) => r.change < 0)
      .reduce((sum, r) => sum + Math.abs(r.change), 0);
    const netChange = totalIn - totalOut;
    return { totalIn, totalOut, netChange };
  }, [filteredHistoryRecords]);

  const openPurchaseModal = (product: Product) => {
    setPurchaseFormData({
      ...emptyPurchaseForm,
      productId: product.id,
      costPrice: product.costPrice,
    });
    setPurchaseSubmitSuccess(false);
    setIsPurchaseModalOpen(true);
  };

  const openAddModal = () => {
    setEditingId(null);
    setFormData(emptyForm);
    setSkuCheckState("idle");
    setConflictSku("");
    setSubmitError("");
    setIsModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditingId(product.id);
    setFormData({
      sku: product.sku,
      name: product.name,
      category: product.category,
      color: product.color,
      size: product.size,
      costPrice: product.costPrice,
      salePrice: product.salePrice,
      stock: product.stock,
    });
    setSkuCheckState("idle");
    setConflictSku("");
    setSubmitError("");
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.sku || !formData.name) return;

    if (checkSkuConflict(formData.sku, editingId)) {
      setSubmitError(`款号「${conflictSku || formData.sku}」已存在，不能保存！`);
      return;
    }

    if (editingId) {
      updateProduct(editingId, formData);
    } else {
      addProduct(formData);
    }
    setIsModalOpen(false);
  };

  const handleDelete = (id: string) => {
    if (confirm("确定要删除这个商品吗？")) {
      deleteProduct(id);
    }
  };

  const handlePurchaseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!purchaseFormData.productId || purchaseFormData.quantity <= 0) return;

    const success = recordPurchase({
      productId: purchaseFormData.productId,
      quantity: purchaseFormData.quantity,
      costPrice: purchaseFormData.costPrice,
      supplier: purchaseFormData.supplier,
      remark: purchaseFormData.remark,
    });

    if (success) {
      setPurchaseSubmitSuccess(true);
      setTimeout(() => {
        setIsPurchaseModalOpen(false);
        setPurchaseSubmitSuccess(false);
      }, 1500);
    }
  };

  const openHistoryModal = (product: Product) => {
    setHistoryProduct(product);
    setHistoryRecords(getStockHistoryByProductId(product.id));
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Shirt}
        title="商品管理"
        subtitle={`共 ${products.length} 个 SKU`}
        actions={
          <button onClick={openAddModal} className="btn-primary flex items-center gap-2">
            <Plus className="w-4 h-4" />
            新增商品
          </button>
        }
      />

      <div className="card">
        <div className="flex flex-col sm:flex-row gap-3 mb-5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="搜索款号或商品名称..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-base pl-9"
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400" />
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="input-base w-auto sm:w-40"
            >
              <option value="all">全部品类</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <label className="flex items-center gap-2 px-3 py-2 border border-slate-300 rounded-lg cursor-pointer hover:bg-slate-50 transition-colors">
              <input
                type="checkbox"
                checked={lowStockOnly}
                onChange={(e) => setLowStockOnly(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
              />
              <span className="text-sm text-slate-700">只看低库存</span>
            </label>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-slate-500 text-left">
                <th className="py-3 px-3 font-medium rounded-tl-lg">款号</th>
                <th className="py-3 px-3 font-medium">商品名称</th>
                <th className="py-3 px-3 font-medium">品类</th>
                <th className="py-3 px-3 font-medium">颜色</th>
                <th className="py-3 px-3 font-medium">尺码</th>
                <th className="py-3 px-3 font-medium text-right">进价</th>
                <th className="py-3 px-3 font-medium text-right">售价</th>
                <th className="py-3 px-3 font-medium text-right">库存</th>
                <th className="py-3 px-3 font-medium text-right rounded-tr-lg">操作</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-16 text-center text-slate-400">
                    <Shirt className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>没有找到商品</p>
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p, idx) => (
                  <tr
                    key={p.id}
                    className="border-t border-slate-100 hover:bg-slate-50/80 transition-colors animate-fade-in"
                    style={{ animationDelay: `${idx * 20}ms` }}
                  >
                    <td className="py-3 px-3">
                      <span className="font-mono text-xs bg-slate-100 px-2 py-1 rounded text-slate-700">
                        {p.sku}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-medium text-slate-800">{p.name}</td>
                    <td className="py-3 px-3">
                      <span className={`badge ${getCategoryColor(p.category)}`}>{p.category}</span>
                    </td>
                    <td className="py-3 px-3 text-slate-600">{p.color}</td>
                    <td className="py-3 px-3">
                      <span className={`badge ${getSizeColor(p.size)}`}>{p.size}</span>
                    </td>
                    <td className="py-3 px-3 text-right text-slate-600">{formatPrice(p.costPrice)}</td>
                    <td className="py-3 px-3 text-right font-medium text-slate-800">
                      {formatPrice(p.salePrice)}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <span
                        className={`font-semibold ${
                          p.stock <= 5
                            ? "text-red-600"
                            : p.stock <= 10
                            ? "text-accent-600"
                            : "text-emerald-600"
                        }`}
                      >
                        {p.stock}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => openPurchaseModal(p)}
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-emerald-50 hover:text-emerald-600 transition-colors"
                          title="进货入库"
                        >
                          <Package className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => openHistoryModal(p)}
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors"
                          title="库存变动历史"
                        >
                          <History className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => openEditModal(p)}
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-primary-50 hover:text-primary-600 transition-colors"
                          title="编辑"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(p.id)}
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-red-50 hover:text-red-600 transition-colors"
                          title="删除"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingId ? "编辑商品" : "新增商品"}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {submitError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 flex items-center gap-2 animate-fade-in">
              <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
              <span className="text-sm text-red-700 font-medium">{submitError}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label-base flex items-center justify-between">
                <span>款号 (SKU) *</span>
                {skuCheckState === "ok" && (
                  <span className="text-[10px] text-emerald-600 flex items-center gap-0.5">
                    <CheckCircle2 className="w-3 h-3" />
                    款号可用
                  </span>
                )}
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={formData.sku}
                  onChange={(e) => {
                    setFormData({ ...formData, sku: e.target.value });
                    checkSkuConflict(e.target.value, editingId);
                    setSubmitError("");
                  }}
                  onBlur={(e) => checkSkuConflict(e.target.value, editingId)}
                  placeholder="如：T001-白-M"
                  className={cn(
                    "input-base pr-10",
                    skuCheckState === "conflict" &&
                      "!border-red-400 !ring-2 !ring-red-200",
                    skuCheckState === "ok" &&
                      "!border-emerald-400 !ring-2 !ring-emerald-200"
                  )}
                />
                {skuCheckState === "conflict" && (
                  <AlertCircle className="w-5 h-5 absolute right-3 top-1/2 -translate-y-1/2 text-red-500" />
                )}
                {skuCheckState === "ok" && (
                  <CheckCircle2 className="w-5 h-5 absolute right-3 top-1/2 -translate-y-1/2 text-emerald-500" />
                )}
              </div>
              {skuCheckState === "conflict" && (
                <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  款号「<span className="font-mono font-bold">{conflictSku}</span>」已被使用，请更换
                </p>
              )}
              {skuCheckState === "idle" && formData.sku === "" && (
                <p className="mt-1.5 text-xs text-slate-400">
                  建议格式：款号-颜色首字-尺码，例如 T001-白-M
                </p>
              )}
            </div>
            <div>
              <label className="label-base">商品名称 *</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="如：圆领基础款T恤"
                className="input-base"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label className="label-base">品类</label>
              <select
                value={formData.category}
                onChange={(e) =>
                  setFormData({ ...formData, category: e.target.value as Category })
                }
                className="input-base"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-base">颜色</label>
              <select
                value={formData.color}
                onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                className="input-base"
              >
                {COLORS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-base">尺码</label>
              <select
                value={formData.size}
                onChange={(e) => setFormData({ ...formData, size: e.target.value as Size })}
                className="input-base"
              >
                {SIZES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-base">初始库存</label>
              <input
                type="number"
                min="0"
                value={formData.stock}
                onChange={(e) =>
                  setFormData({ ...formData, stock: parseInt(e.target.value) || 0 })
                }
                className="input-base"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label-base">进价 (元)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={formData.costPrice}
                onChange={(e) =>
                  setFormData({ ...formData, costPrice: parseFloat(e.target.value) || 0 })
                }
                className="input-base"
              />
            </div>
            <div>
              <label className="label-base">售价 (元)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={formData.salePrice}
                onChange={(e) =>
                  setFormData({ ...formData, salePrice: parseFloat(e.target.value) || 0 })
                }
                className="input-base"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
            <button type="button" onClick={() => setIsModalOpen(false)} className="btn-outline">
              取消
            </button>
            <button type="submit" className="btn-primary">
              {editingId ? "保存修改" : "创建商品"}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={isPurchaseModalOpen}
        onClose={() => setIsPurchaseModalOpen(false)}
        title="进货入库"
        size="lg"
      >
        {(() => {
          const product = products.find((p) => p.id === purchaseFormData.productId);
          if (!product) return null;

          return (
            <form onSubmit={handlePurchaseSubmit} className="space-y-4">
              {purchaseSubmitSuccess && (
                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center gap-2 animate-fade-in">
                  <CheckCircle2 className="w-5 h-5 text-emerald-500 flex-shrink-0" />
                  <span className="text-sm text-emerald-700 font-medium">入库成功！库存已更新</span>
                </div>
              )}

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center gap-3 flex-wrap">
                  <span className="font-mono text-sm bg-slate-800 text-white px-2 py-1 rounded">
                    {product.sku}
                  </span>
                  <span className={`badge ${getCategoryColor(product.category)}`}>
                    {product.category}
                  </span>
                  <span className={`badge ${getSizeColor(product.size)}`}>
                    {product.size}
                  </span>
                  <span className="badge bg-slate-100 text-slate-600">
                    {product.color}
                  </span>
                </div>
                <h4 className="font-semibold text-slate-800 mt-2">{product.name}</h4>
                <div className="text-sm text-slate-500 mt-1">
                  当前库存：<span className="font-bold text-slate-800">{product.stock} 件</span>
                  <span className="mx-2">·</span>
                  进价：{formatPrice(product.costPrice)}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label-base">进货件数 *</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={purchaseFormData.quantity}
                    onChange={(e) =>
                      setPurchaseFormData({
                        ...purchaseFormData,
                        quantity: parseInt(e.target.value) || 1,
                      })
                    }
                    className="input-base"
                  />
                </div>
                <div>
                  <label className="label-base">进货单价 (元) *</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={purchaseFormData.costPrice}
                    onChange={(e) =>
                      setPurchaseFormData({
                        ...purchaseFormData,
                        costPrice: parseFloat(e.target.value) || 0,
                      })
                    }
                    className="input-base"
                  />
                </div>
              </div>

              <div>
                <label className="label-base">供应商</label>
                <input
                  type="text"
                  value={purchaseFormData.supplier}
                  onChange={(e) =>
                    setPurchaseFormData({ ...purchaseFormData, supplier: e.target.value })
                  }
                  placeholder="如：XX服装厂、XX批发市场"
                  className="input-base"
                />
              </div>

              <div>
                <label className="label-base">备注</label>
                <textarea
                  value={purchaseFormData.remark}
                  onChange={(e) =>
                    setPurchaseFormData({ ...purchaseFormData, remark: e.target.value })
                  }
                  placeholder="选填，如：首次合作、促销进货等"
                  rows={2}
                  className="input-base resize-none"
                />
              </div>

              <div className="p-3 rounded-lg bg-primary-50 border border-primary-200">
                <div className="text-sm">
                  <span className="text-slate-600">入库后库存：</span>
                  <span className="font-bold text-primary-700">
                    {product.stock + purchaseFormData.quantity} 件
                  </span>
                  <span className="mx-2">·</span>
                  <span className="text-slate-600">合计金额：</span>
                  <span className="font-bold text-primary-700">
                    {formatPrice(purchaseFormData.quantity * purchaseFormData.costPrice)}
                  </span>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsPurchaseModalOpen(false)}
                  className="btn-outline"
                >
                  取消
                </button>
                <button type="submit" className="btn-primary">
                  确认入库
                </button>
              </div>
            </form>
          );
        })()}
      </Modal>

      <Modal
        isOpen={historyProduct !== null}
        onClose={() => {
          setHistoryProduct(null);
          setHistoryRecords([]);
          setHistorySourceFilter("all");
          setHistoryDateStart("");
          setHistoryDateEnd("");
        }}
        title="库存变动历史"
        size="xl"
      >
        {historyProduct && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="flex items-center gap-3 flex-wrap">
                <span className="font-mono text-sm bg-slate-800 text-white px-2 py-1 rounded">
                  {historyProduct.sku}
                </span>
                <span className={`badge ${getCategoryColor(historyProduct.category)}`}>
                  {historyProduct.category}
                </span>
                <span className={`badge ${getSizeColor(historyProduct.size)}`}>
                  {historyProduct.size}
                </span>
                <span className="badge bg-slate-100 text-slate-600">
                  {historyProduct.color}
                </span>
              </div>
              <h4 className="font-semibold text-slate-800 mt-2">{historyProduct.name}</h4>
              <div className="text-sm text-slate-500 mt-1">
                当前库存：<span className="font-bold text-slate-800">{historyProduct.stock} 件</span>
                <span className="mx-2">·</span>
                进价：{formatPrice(historyProduct.costPrice)}
                <span className="mx-2">·</span>
                售价：{formatPrice(historyProduct.salePrice)}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-center">
                <div className="text-xs text-emerald-600 font-medium">筛选范围内入库</div>
                <div className="text-xl font-bold text-emerald-700 mt-1">
                  +{historyTotals.totalIn}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-center">
                <div className="text-xs text-red-600 font-medium">筛选范围内出库</div>
                <div className="text-xl font-bold text-red-700 mt-1">
                  -{historyTotals.totalOut}
                </div>
              </div>
              <div className={`p-3 rounded-xl border text-center ${
                historyTotals.netChange > 0
                  ? "bg-blue-50 border-blue-200"
                  : historyTotals.netChange < 0
                  ? "bg-orange-50 border-orange-200"
                  : "bg-slate-50 border-slate-200"
              }`}>
                <div className={`text-xs font-medium ${
                  historyTotals.netChange > 0
                    ? "text-blue-600"
                    : historyTotals.netChange < 0
                    ? "text-orange-600"
                    : "text-slate-600"
                }`}>净变动</div>
                <div className={`text-xl font-bold mt-1 ${
                  historyTotals.netChange > 0
                    ? "text-blue-700"
                    : historyTotals.netChange < 0
                    ? "text-orange-700"
                    : "text-slate-700"
                }`}>
                  {historyTotals.netChange > 0 ? "+" : ""}{historyTotals.netChange}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-center">
                <div className="text-xs text-slate-600 font-medium">记录条数</div>
                <div className="text-xl font-bold text-slate-700 mt-1">
                  {filteredHistoryRecords.length}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <div className="flex-1 min-w-[140px]">
                <label className="label-base text-xs">来源筛选</label>
                <select
                  value={historySourceFilter}
                  onChange={(e) =>
                    setHistorySourceFilter(e.target.value as StockAdjustmentSource | "all")
                  }
                  className="input-base text-sm"
                >
                  {STOCK_SOURCE_FILTERS.map((f) => (
                    <option key={f.value} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex-1 min-w-[140px]">
                <label className="label-base text-xs">开始日期</label>
                <input
                  type="date"
                  value={historyDateStart}
                  onChange={(e) => setHistoryDateStart(e.target.value)}
                  className="input-base text-sm"
                />
              </div>
              <div className="flex-1 min-w-[140px]">
                <label className="label-base text-xs">结束日期</label>
                <input
                  type="date"
                  value={historyDateEnd}
                  onChange={(e) => setHistoryDateEnd(e.target.value)}
                  className="input-base text-sm"
                />
              </div>
            </div>

            {filteredHistoryRecords.length === 0 ? (
              <div className="text-center py-12 text-slate-400">
                <History className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p className="font-medium text-slate-500">暂无符合条件的库存变动记录</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-[400px] overflow-y-auto pr-2">
                {filteredHistoryRecords.map((record, idx) => {
                  const isIncrease = record.change > 0;
                  const isDecrease = record.change < 0;
                  return (
                    <div
                      key={record.id}
                      className="p-3 rounded-xl border border-slate-200 hover:border-slate-300 transition-colors animate-fade-in"
                      style={{ animationDelay: `${idx * 20}ms` }}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap mb-1">
                            <span
                              className={`badge ${getStockSourceColor(record.source)} !py-0.5`}
                            >
                              {getStockSourceLabel(record.source)}
                            </span>
                            <span className="text-xs text-slate-400">
                              {formatDateTime(record.createdAt)}
                            </span>
                          </div>
                          <p className="text-sm text-slate-600">{record.sourceDesc}</p>
                          {record.referenceId && (
                            <p className="text-xs text-slate-400 mt-0.5 font-mono">
                              关联：{record.referenceId}
                            </p>
                          )}
                        </div>
                        <div className="text-right flex-shrink-0">
                          <div
                            className={cn(
                              "font-bold text-lg flex items-center justify-end gap-0.5",
                              isIncrease && "text-emerald-600",
                              isDecrease && "text-red-600",
                              !isIncrease && !isDecrease && "text-slate-400"
                            )}
                          >
                            {isIncrease && <ArrowUpRight className="w-4 h-4" />}
                            {isDecrease && <ArrowDownRight className="w-4 h-4" />}
                            {!isIncrease && !isDecrease && <Minus className="w-4 h-4" />}
                            {isIncrease ? `+${record.change}` : record.change}
                          </div>
                          <div className="text-xs text-slate-400 mt-0.5">
                            {record.beforeStock} → {record.afterStock}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex justify-end pt-2 border-t border-slate-200">
              <button
                onClick={() => {
                  setHistoryProduct(null);
                  setHistoryRecords([]);
                  setHistorySourceFilter("all");
                  setHistoryDateStart("");
                  setHistoryDateEnd("");
                }}
                className="btn-primary"
              >
                关闭
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
