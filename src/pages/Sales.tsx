import { useState, useMemo } from "react";
import { ShoppingCart, Search, Minus, Undo2, Check, Package } from "lucide-react";
import { useStore } from "@/store";
import PageHeader from "@/components/PageHeader";
import Modal from "@/components/Modal";
import { CATEGORIES, Category } from "@/types";
import { formatPrice, formatDateTime, getCategoryColor, getSizeColor } from "@/lib/utils";

export default function Sales() {
  const { products, recordSale, getTodaySales, cancelSale } = useStore();
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [toast, setToast] = useState<string | null>(null);
  const [confirmCancel, setConfirmCancel] = useState<string | null>(null);

  const todaySales = getTodaySales();
  const todayRevenue = todaySales.reduce((sum, s) => sum + s.price * s.quantity, 0);
  const todayCount = todaySales.reduce((sum, s) => sum + s.quantity, 0);

  const filteredProducts = useMemo(() => {
    return products
      .filter((p) => p.stock > 0)
      .filter((p) => {
        const matchSearch =
          search === "" ||
          p.name.toLowerCase().includes(search.toLowerCase()) ||
          p.sku.toLowerCase().includes(search.toLowerCase());
        const matchCategory = filterCategory === "all" || p.category === filterCategory;
        return matchSearch && matchCategory;
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [products, search, filterCategory]);

  const handleSale = (productId: string, name: string) => {
    const success = recordSale(productId, 1);
    if (success) {
      setToast(`✓ 已售出：${name}`);
      setTimeout(() => setToast(null), 1800);
    } else {
      setToast("✗ 库存不足！");
      setTimeout(() => setToast(null), 1800);
    }
  };

  const handleCancelSale = (saleId: string) => {
    cancelSale(saleId);
    setConfirmCancel(null);
    setToast("已撤销该笔销售");
    setTimeout(() => setToast(null), 1500);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon={ShoppingCart}
        title="销售收银"
        subtitle="点击商品卡片即可快速扣减库存"
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card !p-4 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center">
            <ShoppingCart className="w-6 h-6 text-emerald-600" />
          </div>
          <div>
            <div className="text-sm text-slate-500">今日订单数</div>
            <div className="text-2xl font-bold text-slate-800">{todaySales.length}</div>
          </div>
        </div>
        <div className="card !p-4 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-primary-100 flex items-center justify-center">
            <Package className="w-6 h-6 text-primary-600" />
          </div>
          <div>
            <div className="text-sm text-slate-500">今日售出件数</div>
            <div className="text-2xl font-bold text-slate-800">{todayCount}</div>
          </div>
        </div>
        <div className="card !p-4 flex items-center gap-4 bg-gradient-to-br from-emerald-50 to-teal-50 border-emerald-200">
          <div className="w-12 h-12 rounded-xl bg-emerald-500 flex items-center justify-center shadow">
            <Check className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="text-sm text-slate-500">今日销售额</div>
            <div className="text-2xl font-bold text-emerald-700">{formatPrice(todayRevenue)}</div>
          </div>
        </div>
      </div>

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
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setFilterCategory("all")}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                filterCategory === "all"
                  ? "bg-primary-600 text-white shadow-md"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              全部
            </button>
            {CATEGORIES.map((c) => (
              <button
                key={c}
                onClick={() => setFilterCategory(c)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  filterCategory === c
                    ? "bg-primary-600 text-white shadow-md"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        {filteredProducts.length === 0 ? (
          <div className="text-center py-20 text-slate-400">
            <Package className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>没有找到商品或库存已售罄</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {filteredProducts.map((p, idx) => (
              <button
                key={p.id}
                onClick={() => handleSale(p.id, p.name)}
                className="group text-left bg-white border border-slate-200 rounded-xl overflow-hidden hover:shadow-xl hover:-translate-y-1 hover:border-primary-300 transition-all duration-200 active:scale-95 animate-fade-in"
                style={{ animationDelay: `${idx * 20}ms` }}
              >
                <div className="relative aspect-square bg-slate-100 overflow-hidden">
                  {p.image ? (
                    <img
                      src={p.image}
                      alt={p.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-300">
                      <Package className="w-12 h-12" />
                    </div>
                  )}
                  <div className="absolute top-2 right-2">
                    <span
                      className={`px-2 py-1 rounded-lg text-xs font-bold shadow-sm ${
                        p.stock <= 5
                          ? "bg-red-500 text-white animate-pulse-soft"
                          : p.stock <= 10
                          ? "bg-accent-500 text-white"
                          : "bg-emerald-500 text-white"
                      }`}
                    >
                      库存 {p.stock}
                    </span>
                  </div>
                  <div className="absolute inset-0 bg-primary-600/0 group-hover:bg-primary-600/10 transition-colors flex items-center justify-center">
                    <div className="opacity-0 group-hover:opacity-100 bg-white rounded-full w-12 h-12 flex items-center justify-center shadow-lg transform scale-75 group-hover:scale-100 transition-all">
                      <ShoppingCart className="w-5 h-5 text-primary-600" />
                    </div>
                  </div>
                </div>
                <div className="p-3">
                  <div className="flex items-center gap-1.5 mb-1.5 flex-wrap">
                    <span className={`badge ${getCategoryColor(p.category)} !text-[10px]`}>
                      {p.category}
                    </span>
                    <span className={`badge ${getSizeColor(p.size)} !text-[10px]`}>
                      {p.size}
                    </span>
                    <span className="badge bg-slate-100 text-slate-600 !text-[10px]">
                      {p.color}
                    </span>
                  </div>
                  <h4 className="font-medium text-slate-800 text-sm line-clamp-2 mb-2 min-h-[40px]">
                    {p.name}
                  </h4>
                  <div className="flex items-center justify-between">
                    <div className="text-lg font-bold text-primary-600">{formatPrice(p.salePrice)}</div>
                    <div className="text-[10px] font-mono text-slate-400">{p.sku}</div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="card">
        <h3 className="font-semibold text-slate-800 text-lg mb-4 flex items-center gap-2">
          <Undo2 className="w-5 h-5 text-slate-400" />
          今日销售记录
        </h3>

        {todaySales.length === 0 ? (
          <div className="text-center py-12 text-slate-400">
            <ShoppingCart className="w-10 h-10 mx-auto mb-2 opacity-50" />
            <p className="text-sm">今天还没有销售记录</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="text-left py-3 px-3 font-medium">时间</th>
                  <th className="text-left py-3 px-3 font-medium">款号</th>
                  <th className="text-left py-3 px-3 font-medium">商品</th>
                  <th className="text-left py-3 px-3 font-medium">尺码</th>
                  <th className="text-left py-3 px-3 font-medium">颜色</th>
                  <th className="text-right py-3 px-3 font-medium">单价</th>
                  <th className="text-right py-3 px-3 font-medium">数量</th>
                  <th className="text-right py-3 px-3 font-medium">小计</th>
                  <th className="text-right py-3 px-3 font-medium">操作</th>
                </tr>
              </thead>
              <tbody>
                {todaySales.map((s, idx) => (
                  <tr
                    key={s.id}
                    className="border-b border-slate-100 hover:bg-slate-50 transition-colors animate-fade-in"
                    style={{ animationDelay: `${idx * 15}ms` }}
                  >
                    <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                      {formatDateTime(s.soldAt)}
                    </td>
                    <td className="py-3 px-3 font-mono text-xs text-slate-600">{s.sku}</td>
                    <td className="py-3 px-3 font-medium text-slate-800">{s.name}</td>
                    <td className="py-3 px-3">
                      <span className={`badge ${getSizeColor(s.size)}`}>{s.size}</span>
                    </td>
                    <td className="py-3 px-3 text-slate-600">{s.color}</td>
                    <td className="py-3 px-3 text-right text-slate-600">{formatPrice(s.price)}</td>
                    <td className="py-3 px-3 text-right font-medium text-slate-800">{s.quantity}</td>
                    <td className="py-3 px-3 text-right font-bold text-emerald-600">
                      {formatPrice(s.price * s.quantity)}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button
                        onClick={() => setConfirmCancel(s.id)}
                        className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50 rounded-md transition-colors"
                      >
                        <Minus className="w-3 h-3" />
                        撤销
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {toast && (
        <div className="fixed bottom-8 right-8 z-50 animate-slide-up">
          <div
            className={`px-5 py-3 rounded-xl shadow-2xl font-medium text-white ${
              toast.startsWith("✓")
                ? "bg-emerald-500"
                : toast.startsWith("✗")
                ? "bg-red-500"
                : "bg-slate-800"
            }`}
          >
            {toast}
          </div>
        </div>
      )}

      <Modal
        isOpen={confirmCancel !== null}
        onClose={() => setConfirmCancel(null)}
        title="确认撤销"
        size="sm"
      >
        <p className="text-slate-600 mb-6">确定要撤销这笔销售吗？库存将会恢复。</p>
        <div className="flex justify-end gap-3">
          <button onClick={() => setConfirmCancel(null)} className="btn-outline">
            取消
          </button>
          <button
            onClick={() => confirmCancel && handleCancelSale(confirmCancel)}
            className="btn-danger"
          >
            确认撤销
          </button>
        </div>
      </Modal>
    </div>
  );
}
