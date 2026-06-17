import { useState, useMemo } from "react";
import { Shirt, Plus, Search, Edit2, Trash2, Filter } from "lucide-react";
import { useStore } from "@/store";
import PageHeader from "@/components/PageHeader";
import Modal from "@/components/Modal";
import { CATEGORIES, SIZES, COLORS, Category, Size, Product } from "@/types";
import { formatPrice, getCategoryColor, getSizeColor } from "@/lib/utils";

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

export default function Products() {
  const { products, addProduct, updateProduct, deleteProduct } = useStore();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<FormData>(emptyForm);
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [lowStockOnly, setLowStockOnly] = useState(false);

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

  const openAddModal = () => {
    setEditingId(null);
    setFormData(emptyForm);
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
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.sku || !formData.name) return;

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
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label-base">款号 (SKU) *</label>
              <input
                type="text"
                required
                value={formData.sku}
                onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                placeholder="如：T001-白-M"
                className="input-base"
              />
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
    </div>
  );
}
