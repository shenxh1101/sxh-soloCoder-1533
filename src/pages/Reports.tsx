import { useMemo, useState } from "react";
import {
  BarChart3,
  Trophy,
  Ruler,
  Layers,
  AlertTriangle,
  TrendingDown,
  TrendingUp,
  Package,
  Calendar,
  ChevronDown,
  CheckCircle2,
  FileDown,
  Filter,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  GitCompare,
  ShoppingCart,
  Clock,
  AlertCircle,
} from "lucide-react";
import { useStore } from "@/store";
import PageHeader from "@/components/PageHeader";
import { CATEGORIES, SIZES, Size, Category } from "@/types";
import {
  formatPrice,
  getCategoryColor,
  getSizeColor,
  generateMonthOptions,
  formatMonthKey,
  isSameMonthKey,
  getMonthKey,
  getPrevMonthKey,
  formatDateTime,
  exportInventoryToCSV,
  getBatchInventorySummary,
  cn,
} from "@/lib/utils";

const SAFE_STOCK_DAYS = 7;
const DAYS_FOR_AVERAGE = 30;

export default function Reports() {
  const { products, sales, inventoryRecords } = useStore();
  const [selectedMonth, setSelectedMonth] = useState(getMonthKey(new Date()));
  const [selectedBatch, setSelectedBatch] = useState<string>("all");
  const [restockCategoryFilter, setRestockCategoryFilter] = useState<string>("all");

  const monthOptions = generateMonthOptions(12);

  const filteredSales = useMemo(() => {
    return sales.filter((s) => isSameMonthKey(s.soldAt, selectedMonth));
  }, [sales, selectedMonth]);

  const totalRevenue = filteredSales.reduce((sum, s) => sum + s.price * s.quantity, 0);
  const totalItems = filteredSales.reduce((sum, s) => sum + s.quantity, 0);
  const totalProfit = filteredSales.reduce((sum, s) => {
    const product = products.find((p) => p.id === s.productId);
    return sum + (s.price - (product?.costPrice || 0)) * s.quantity;
  }, 0);

  const topProducts = useMemo(() => {
    const map = new Map<
      string,
      { name: string; sku: string; category: Category; qty: number; revenue: number }
    >();
    filteredSales.forEach((s) => {
      const key = s.productId;
      const existing = map.get(key);
      if (existing) {
        existing.qty += s.quantity;
        existing.revenue += s.price * s.quantity;
      } else {
        const p = products.find((x) => x.id === s.productId);
        map.set(key, {
          name: s.name,
          sku: s.sku,
          category: (p?.category || "T恤") as Category,
          qty: s.quantity,
          revenue: s.price * s.quantity,
        });
      }
    });
    return Array.from(map.values()).sort((a, b) => b.qty - a.qty).slice(0, 10);
  }, [filteredSales, products]);

  const maxQty = topProducts[0]?.qty || 1;

  const prevMonthKey = getPrevMonthKey(selectedMonth);
  const prevMonthSales = useMemo(() => {
    return sales.filter((s) => isSameMonthKey(s.soldAt, prevMonthKey));
  }, [sales, prevMonthKey]);

  const monthComparison = useMemo(() => {
    const thisMonthRevenue = totalRevenue;
    const thisMonthItems = totalItems;

    const prevMonthRevenue = prevMonthSales.reduce((sum, s) => sum + s.price * s.quantity, 0);
    const prevMonthItems = prevMonthSales.reduce((sum, s) => sum + s.quantity, 0);

    const revenueDiff = thisMonthRevenue - prevMonthRevenue;
    const itemsDiff = thisMonthItems - prevMonthItems;

    const revenuePercent =
      prevMonthRevenue > 0
        ? ((revenueDiff / prevMonthRevenue) * 100).toFixed(1)
        : thisMonthRevenue > 0
        ? "100"
        : "0";
    const itemsPercent =
      prevMonthItems > 0
        ? ((itemsDiff / prevMonthItems) * 100).toFixed(1)
        : thisMonthItems > 0
        ? "100"
        : "0";

    const getProductMap = (saleList: typeof sales) => {
      const map = new Map<string, { name: string; sku: string; category: Category; qty: number }>();
      saleList.forEach((s) => {
        const existing = map.get(s.productId);
        if (existing) {
          existing.qty += s.quantity;
        } else {
          const p = products.find((x) => x.id === s.productId);
          map.set(s.productId, {
            name: s.name,
            sku: s.sku,
            category: (p?.category || "T恤") as Category,
            qty: s.quantity,
          });
        }
      });
      return map;
    };

    const thisMonthMap = getProductMap(filteredSales);
    const prevMonthMap = getProductMap(prevMonthSales);

    const productTrends: {
      productId: string;
      name: string;
      sku: string;
      category: Category;
      thisMonthQty: number;
      prevMonthQty: number;
      diff: number;
      diffPercent: string;
      trend: "up" | "down" | "flat" | "new" | "dropped";
    }[] = [];

    const allProductIds = new Set([...thisMonthMap.keys(), ...prevMonthMap.keys()]);
    allProductIds.forEach((id) => {
      const thisMonth = thisMonthMap.get(id);
      const prevMonth = prevMonthMap.get(id);
      const thisQty = thisMonth?.qty || 0;
      const prevQty = prevMonth?.qty || 0;
      const diff = thisQty - prevQty;

      let trend: "up" | "down" | "flat" | "new" | "dropped" = "flat";
      if (prevQty === 0 && thisQty > 0) trend = "new";
      else if (thisQty === 0 && prevQty > 0) trend = "dropped";
      else if (diff > 0) trend = "up";
      else if (diff < 0) trend = "down";

      const diffPercent =
        prevQty > 0
          ? ((diff / prevQty) * 100).toFixed(0)
          : thisQty > 0
          ? "100"
          : "0";

      productTrends.push({
        productId: id,
        name: thisMonth?.name || prevMonth?.name || "",
        sku: thisMonth?.sku || prevMonth?.sku || "",
        category: thisMonth?.category || prevMonth?.category || "T恤",
        thisMonthQty: thisQty,
        prevMonthQty: prevQty,
        diff,
        diffPercent,
        trend,
      });
    });

    productTrends.sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff));

    const getCategoryMap = (saleList: typeof sales) => {
      const map: Record<string, number> = {};
      CATEGORIES.forEach((c) => (map[c] = 0));
      saleList.forEach((s) => {
        const p = products.find((x) => x.id === s.productId);
        const cat = (p?.category || "T恤") as string;
        if (map[cat] !== undefined) map[cat] += s.quantity;
      });
      return map;
    };

    const thisMonthCat = getCategoryMap(filteredSales);
    const prevMonthCat = getCategoryMap(prevMonthSales);

    const categoryTrends = CATEGORIES.map((c) => ({
      category: c,
      thisMonthQty: thisMonthCat[c],
      prevMonthQty: prevMonthCat[c],
      diff: thisMonthCat[c] - prevMonthCat[c],
    }));

    return {
      thisMonthRevenue,
      prevMonthRevenue,
      revenueDiff,
      revenuePercent,
      thisMonthItems,
      prevMonthItems,
      itemsDiff,
      itemsPercent,
      productTrends: productTrends.slice(0, 10),
      categoryTrends,
    };
  }, [filteredSales, prevMonthSales, totalRevenue, totalItems, products]);

  const sizeStats = useMemo(() => {
    const stats: Record<Size, { qty: number; revenue: number }> = {
      S: { qty: 0, revenue: 0 },
      M: { qty: 0, revenue: 0 },
      L: { qty: 0, revenue: 0 },
      XL: { qty: 0, revenue: 0 },
    };
    filteredSales.forEach((s) => {
      if (stats[s.size]) {
        stats[s.size].qty += s.quantity;
        stats[s.size].revenue += s.price * s.quantity;
      }
    });
    const totalQty = Object.values(stats).reduce((sum, v) => sum + v.qty, 0);
    return SIZES.map((s) => ({
      size: s,
      ...stats[s],
      percent: totalQty > 0 ? (stats[s].qty / totalQty) * 100 : 0,
    }));
  }, [filteredSales]);

  const categoryStats = useMemo(() => {
    const stats: Record<string, { qty: number; revenue: number }> = {};
    CATEGORIES.forEach((c) => (stats[c] = { qty: 0, revenue: 0 }));
    filteredSales.forEach((s) => {
      const p = products.find((x) => x.id === s.productId);
      const cat = (p?.category || "T恤") as string;
      if (stats[cat]) {
        stats[cat].qty += s.quantity;
        stats[cat].revenue += s.price * s.quantity;
      }
    });
    const max = Math.max(...Object.values(stats).map((v) => v.qty), 1);
    return CATEGORIES.map((c) => ({
      category: c,
      ...stats[c],
      heightPercent: (stats[c].qty / max) * 100,
    }));
  }, [filteredSales, products]);

  const lowStockProducts = products.filter((p) => p.stock <= 5).sort((a, b) => a.stock - b.stock);

  const restockAdvice = useMemo(() => {
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - DAYS_FOR_AVERAGE * 24 * 60 * 60 * 1000);
    const recentSales = sales.filter(
      (s) => new Date(s.soldAt).getTime() >= thirtyDaysAgo.getTime()
    );

    const productSalesMap = new Map<string, number>();
    recentSales.forEach((s) => {
      const existing = productSalesMap.get(s.productId) || 0;
      productSalesMap.set(s.productId, existing + s.quantity);
    });

    const advice = products
      .filter((p) => {
        if (restockCategoryFilter !== "all" && p.category !== restockCategoryFilter) {
          return false;
        }
        return true;
      })
      .map((p) => {
        const qtySold = productSalesMap.get(p.id) || 0;
        const avgDaily = qtySold / DAYS_FOR_AVERAGE;
        const daysLeft = avgDaily > 0 ? p.stock / avgDaily : p.stock > 0 ? 999 : 0;
        const suggestQty =
          avgDaily > 0
            ? Math.max(0, Math.ceil(avgDaily * SAFE_STOCK_DAYS * 2 - p.stock))
            : p.stock === 0
            ? 5
            : 0;
        const status =
          p.stock === 0
            ? "out_of_stock"
            : daysLeft < SAFE_STOCK_DAYS
            ? "urgent"
            : daysLeft < SAFE_STOCK_DAYS * 2
            ? "warning"
            : "safe";

        return {
          ...p,
          qtySold,
          avgDaily,
          daysLeft,
          suggestQty,
          status,
        };
      });

    return advice.sort((a, b) => {
      const statusOrder = { out_of_stock: 0, urgent: 1, warning: 2, safe: 3 };
      if (statusOrder[a.status] !== statusOrder[b.status]) {
        return statusOrder[a.status] - statusOrder[b.status];
      }
      return a.daysLeft - b.daysLeft;
    });
  }, [products, sales, restockCategoryFilter]);

  const restockSummary = useMemo(() => {
    const urgent = restockAdvice.filter((a) => a.status === "urgent" || a.status === "out_of_stock");
    const warning = restockAdvice.filter((a) => a.status === "warning");
    const safe = restockAdvice.filter((a) => a.status === "safe");
    const totalSuggest = restockAdvice.reduce((sum, a) => sum + a.suggestQty, 0);
    return { urgent: urgent.length, warning: warning.length, safe: safe.length, totalSuggest };
  }, [restockAdvice]);

  const pieColors: Record<Size, string> = {
    S: "#10b981",
    M: "#3b82f6",
    L: "#8b5cf6",
    XL: "#f59e0b",
  };
  const totalSizeQty = sizeStats.reduce((sum, s) => sum + s.qty, 0);
  let cumulativePercent = 0;
  const pieSegments = sizeStats.map((s) => {
    const startAngle = (cumulativePercent / 100) * 360;
    cumulativePercent += s.percent;
    const endAngle = (cumulativePercent / 100) * 360;
    return { ...s, startAngle, endAngle, color: pieColors[s.size] };
  });

  const batchOptions = useMemo(() => {
    const set = new Set<string>();
    inventoryRecords.forEach((r) => set.add(r.batchId));
    const batches = Array.from(set).sort((a, b) => {
      const ra = inventoryRecords.find((x) => x.batchId === a);
      const rb = inventoryRecords.find((x) => x.batchId === b);
      return new Date(rb?.checkedAt || 0).getTime() - new Date(ra?.checkedAt || 0).getTime();
    });
    return batches.map((id) => {
      const first = inventoryRecords.find((r) => r.batchId === id);
      return {
        value: id,
        label: `${id} (${first ? formatDateTime(first.checkedAt).split(" ")[0] : ""})`,
      };
    });
  }, [inventoryRecords]);

  const displayedRecords = useMemo(() => {
    let records = inventoryRecords;
    if (selectedBatch !== "all") {
      records = records.filter((r) => r.batchId === selectedBatch);
    }
    return records
      .filter((r) => r.diff !== 0)
      .slice(0, 20)
      .map((r) => {
        const p = products.find((x) => x.id === r.productId);
        return { ...r, name: p?.name || "未知商品" };
      });
  }, [inventoryRecords, selectedBatch, products]);

  const batchSummary = useMemo(() => {
    if (selectedBatch === "all") return null;
    return getBatchInventorySummary(inventoryRecords, selectedBatch);
  }, [inventoryRecords, selectedBatch]);

  return (
    <div className="space-y-6">
      <PageHeader
        icon={BarChart3}
        title="统计报表"
        subtitle="查看销售趋势、库存分析与盘点差异"
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative">
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="appearance-none bg-white border border-slate-300 rounded-lg pl-10 pr-9 py-2 text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 cursor-pointer hover:bg-slate-50 transition-colors"
              >
                {monthOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <Calendar className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-primary-500 pointer-events-none" />
              <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
          </div>
        }
      />

      <div className="card !p-4 bg-gradient-to-r from-primary-50 to-slate-50 border-primary-100 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white shadow flex items-center justify-center">
            <Calendar className="w-5 h-5 text-primary-600" />
          </div>
          <div>
            <div className="font-semibold text-slate-800">
              正在查看：{formatMonthKey(selectedMonth)} 的销售数据
            </div>
            <div className="text-xs text-slate-500">
              切换上方月份选择器可查看其他月份的排行与偏好分析
            </div>
          </div>
        </div>
        <div className="hidden sm:flex items-center gap-4 text-xs text-slate-500">
          <span>订单数 <b className="text-slate-700">{filteredSales.length}</b></span>
          <span>总件数 <b className="text-slate-700">{totalItems}</b></span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="card !p-5 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-emerald-400/20 to-transparent rounded-bl-full" />
          <div className="relative flex items-start justify-between">
            <div>
              <div className="text-sm text-slate-500 mb-1">销售额</div>
              <div className="text-3xl font-bold text-slate-800">{formatPrice(totalRevenue)}</div>
            </div>
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center shadow-md">
              <Trophy className="w-6 h-6 text-white" />
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-slate-100 text-sm text-slate-500">
            共 {filteredSales.length} 笔订单
          </div>
        </div>

        <div className="card !p-5 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-primary-400/20 to-transparent rounded-bl-full" />
          <div className="relative flex items-start justify-between">
            <div>
              <div className="text-sm text-slate-500 mb-1">售出件数</div>
              <div className="text-3xl font-bold text-slate-800">{totalItems}</div>
            </div>
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center shadow-md">
              <Package className="w-6 h-6 text-white" />
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-slate-100 text-sm text-slate-500">
            均价 {totalItems > 0 ? formatPrice(totalRevenue / totalItems) : "-"}
          </div>
        </div>

        <div className="card !p-5 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-accent-400/20 to-transparent rounded-bl-full" />
          <div className="relative flex items-start justify-between">
            <div>
              <div className="text-sm text-slate-500 mb-1">预估毛利</div>
              <div className="text-3xl font-bold text-slate-800">{formatPrice(totalProfit)}</div>
            </div>
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-accent-500 to-accent-600 flex items-center justify-center shadow-md">
              <TrendingUp className="w-6 h-6 text-white" />
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-slate-100 text-sm text-slate-500">
            毛利率 {totalRevenue > 0 ? ((totalProfit / totalRevenue) * 100).toFixed(1) : "0"}%
          </div>
        </div>
      </div>

      <div className="card border-primary-100 bg-gradient-to-br from-primary-50/50 to-white">
        <h3 className="font-semibold text-slate-800 text-lg mb-5 flex items-center gap-2">
          <GitCompare className="w-5 h-5 text-primary-600" />
          月度对比分析
          <span className="ml-auto text-xs text-slate-400 font-normal">
            {formatMonthKey(selectedMonth)} vs {formatMonthKey(prevMonthKey)}
          </span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-6">
          <div className="p-4 rounded-xl bg-white border border-slate-200">
            <div className="flex items-center justify-between mb-3">
              <div className="text-sm text-slate-500">销售额对比</div>
              <div
                className={cn(
                  "inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-xs font-bold",
                  monthComparison.revenueDiff > 0 && "bg-emerald-100 text-emerald-700",
                  monthComparison.revenueDiff < 0 && "bg-red-100 text-red-700",
                  monthComparison.revenueDiff === 0 && "bg-slate-100 text-slate-500"
                )}
              >
                {monthComparison.revenueDiff > 0 ? (
                  <ArrowUpRight className="w-3 h-3" />
                ) : monthComparison.revenueDiff < 0 ? (
                  <ArrowDownRight className="w-3 h-3" />
                ) : (
                  <Minus className="w-3 h-3" />
                )}
                {monthComparison.revenueDiff > 0 ? "+" : ""}
                {monthComparison.revenuePercent}%
              </div>
            </div>
            <div className="flex items-end gap-4">
              <div>
                <div className="text-xs text-slate-400 mb-0.5">上月</div>
                <div className="text-xl font-bold text-slate-400 line-through">
                  {formatPrice(monthComparison.prevMonthRevenue)}
                </div>
              </div>
              <div className="text-2xl font-bold text-slate-300">→</div>
              <div>
                <div className="text-xs text-primary-600 mb-0.5">本月</div>
                <div className="text-2xl font-bold text-primary-700">
                  {formatPrice(monthComparison.thisMonthRevenue)}
                </div>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-white border border-slate-200">
            <div className="flex items-center justify-between mb-3">
              <div className="text-sm text-slate-500">售出件数对比</div>
              <div
                className={cn(
                  "inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-xs font-bold",
                  monthComparison.itemsDiff > 0 && "bg-emerald-100 text-emerald-700",
                  monthComparison.itemsDiff < 0 && "bg-red-100 text-red-700",
                  monthComparison.itemsDiff === 0 && "bg-slate-100 text-slate-500"
                )}
              >
                {monthComparison.itemsDiff > 0 ? (
                  <ArrowUpRight className="w-3 h-3" />
                ) : monthComparison.itemsDiff < 0 ? (
                  <ArrowDownRight className="w-3 h-3" />
                ) : (
                  <Minus className="w-3 h-3" />
                )}
                {monthComparison.itemsDiff > 0 ? "+" : ""}
                {monthComparison.itemsPercent}%
              </div>
            </div>
            <div className="flex items-end gap-4">
              <div>
                <div className="text-xs text-slate-400 mb-0.5">上月</div>
                <div className="text-xl font-bold text-slate-400 line-through">
                  {monthComparison.prevMonthItems} 件
                </div>
              </div>
              <div className="text-2xl font-bold text-slate-300">→</div>
              <div>
                <div className="text-xs text-primary-600 mb-0.5">本月</div>
                <div className="text-2xl font-bold text-primary-700">
                  {monthComparison.thisMonthItems} 件
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mb-6">
          <div className="text-sm font-medium text-slate-700 mb-3">品类销量变化</div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {monthComparison.categoryTrends.map((c) => (
              <div
                key={c.category}
                className="p-3 rounded-xl bg-white border border-slate-200 text-center"
              >
                <span className={`badge ${getCategoryColor(c.category)} !text-[11px] mb-2`}>
                  {c.category}
                </span>
                <div className="mt-2">
                  <div
                    className={cn(
                      "text-xl font-bold flex items-center justify-center gap-0.5",
                      c.diff > 0 && "text-emerald-600",
                      c.diff < 0 && "text-red-600",
                      c.diff === 0 && "text-slate-400"
                    )}
                  >
                    {c.diff > 0 ? (
                      <ArrowUpRight className="w-4 h-4" />
                    ) : c.diff < 0 ? (
                      <ArrowDownRight className="w-4 h-4" />
                    ) : (
                      <Minus className="w-4 h-4" />
                    )}
                    {c.diff > 0 ? "+" : ""}
                    {c.diff}
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    {c.prevMonthQty} → {c.thisMonthQty}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="text-sm font-medium text-slate-700 mb-3">
            款式销量变化 Top 10（按变动幅度排序）
          </div>
          {monthComparison.productTrends.every(
            (t) => t.trend === "flat" && t.thisMonthQty === 0 && t.prevMonthQty === 0
          ) ? (
            <div className="text-center py-8 text-slate-400 bg-white rounded-xl border border-dashed border-slate-200">
              <GitCompare className="w-10 h-10 mx-auto mb-2 opacity-50" />
              <p className="text-sm">两个月均无销售数据</p>
            </div>
          ) : (
            <div className="space-y-2">
              {monthComparison.productTrends.map((p, idx) => (
                <div
                  key={p.productId}
                  className="p-3 rounded-xl bg-white border border-slate-200 hover:border-slate-300 transition-colors animate-fade-in"
                  style={{ animationDelay: `${idx * 30}ms` }}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={cn(
                        "w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0",
                        p.trend === "up" && "bg-emerald-100 text-emerald-700",
                        p.trend === "down" && "bg-red-100 text-red-700",
                        p.trend === "new" && "bg-blue-100 text-blue-700",
                        p.trend === "dropped" && "bg-slate-100 text-slate-500",
                        p.trend === "flat" && "bg-slate-100 text-slate-400"
                      )}
                    >
                      {p.trend === "up" && <ArrowUpRight className="w-4 h-4" />}
                      {p.trend === "down" && <ArrowDownRight className="w-4 h-4" />}
                      {p.trend === "new" && "新"}
                      {p.trend === "dropped" && "停"}
                      {p.trend === "flat" && <Minus className="w-4 h-4" />}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium text-slate-800 truncate">{p.name}</span>
                        <span className={`badge ${getCategoryColor(p.category)} !text-[10px]`}>
                          {p.category}
                        </span>
                      </div>
                      <div className="text-xs font-mono text-slate-400">{p.sku}</div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <div
                        className={cn(
                          "font-bold flex items-center justify-end gap-0.5",
                          p.trend === "up" && "text-emerald-600",
                          p.trend === "down" && "text-red-600",
                          p.trend === "new" && "text-blue-600",
                          p.trend === "dropped" && "text-slate-500",
                          p.trend === "flat" && "text-slate-400"
                        )}
                      >
                        {p.trend === "up" && "+"}
                        {p.trend !== "flat" && p.trend !== "new" && p.trend !== "dropped" && p.diff}
                        {p.trend === "new" && `+${p.thisMonthQty}`}
                        {p.trend === "dropped" && `-${p.prevMonthQty}`}
                        {p.trend === "flat" && "0"}
                        <span className="text-xs ml-1">
                          ({p.trend === "new" ? "新上架" : p.trend === "dropped" ? "本月停售" : `${p.diffPercent}%`})
                        </span>
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        {p.prevMonthQty} → {p.thisMonthQty} 件
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="card border-accent-100 bg-gradient-to-br from-accent-50/50 to-white">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-5">
          <div>
            <h3 className="font-semibold text-slate-800 text-lg flex items-center gap-2">
              <ShoppingCart className="w-5 h-5 text-accent-600" />
              补货建议
            </h3>
            <p className="text-sm text-slate-500 mt-1">
              根据近 {DAYS_FOR_AVERAGE} 天销量估算可售天数，安全库存 {SAFE_STOCK_DAYS} 天
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-slate-400" />
              <select
                value={restockCategoryFilter}
                onChange={(e) => setRestockCategoryFilter(e.target.value)}
                className="input-base w-auto sm:w-32 text-sm !py-1.5"
              >
                <option value="all">全部品类</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-center">
            <div className="text-xs text-red-600 font-medium">缺货/紧急</div>
            <div className="text-2xl font-bold text-red-700 mt-1">
              {restockSummary.urgent}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-accent-50 border border-accent-200 text-center">
            <div className="text-xs text-accent-600 font-medium">预警</div>
            <div className="text-2xl font-bold text-accent-700 mt-1">
              {restockSummary.warning}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-center">
            <div className="text-xs text-emerald-600 font-medium">充足</div>
            <div className="text-2xl font-bold text-emerald-700 mt-1">
              {restockSummary.safe}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-primary-50 border border-primary-200 text-center">
            <div className="text-xs text-primary-600 font-medium">建议补货</div>
            <div className="text-2xl font-bold text-primary-700 mt-1">
              {restockSummary.totalSuggest} 件
            </div>
          </div>
        </div>

        {restockAdvice.filter((a) => a.status !== "safe").length === 0 ? (
          <div className="text-center py-12 text-slate-400 bg-white rounded-xl border border-dashed border-slate-200">
            <CheckCircle2 className="w-12 h-12 mx-auto mb-3 text-emerald-400" />
            <p className="font-medium text-slate-500">库存充足，暂无补货需求</p>
            <p className="text-xs mt-1">所有款式可售天数均超过 {SAFE_STOCK_DAYS * 2} 天</p>
          </div>
        ) : (
          <div className="space-y-2 max-h-[480px] overflow-y-auto pr-2">
            {restockAdvice
              .filter((a) => a.status !== "safe")
              .map((item, idx) => {
                const isOutOfStock = item.status === "out_of_stock";
                const isUrgent = item.status === "urgent";
                const isWarning = item.status === "warning";
                return (
                  <div
                    key={item.id}
                    className={cn(
                      "p-3 rounded-xl border transition-colors animate-fade-in",
                      isOutOfStock && "bg-red-50 border-red-200",
                      isUrgent && "bg-accent-50 border-accent-200",
                      isWarning && "bg-yellow-50 border-yellow-200"
                    )}
                    style={{ animationDelay: `${idx * 20}ms` }}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={cn(
                          "w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0",
                          isOutOfStock && "bg-red-100",
                          isUrgent && "bg-accent-100",
                          isWarning && "bg-yellow-100"
                        )}
                      >
                        {isOutOfStock ? (
                          <AlertCircle className="w-5 h-5 text-red-600" />
                        ) : isUrgent ? (
                          <Clock className="w-5 h-5 text-accent-600" />
                        ) : (
                          <AlertTriangle className="w-5 h-5 text-yellow-600" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium text-slate-800 truncate">
                            {item.name}
                          </span>
                          <span className={`badge ${getCategoryColor(item.category)} !text-[10px]`}>
                            {item.category}
                          </span>
                          <span className={`badge ${getSizeColor(item.size)} !text-[10px]`}>
                            {item.size}
                          </span>
                          <span
                            className={cn(
                              "badge !text-[10px]",
                              isOutOfStock && "bg-red-200 text-red-800",
                              isUrgent && "bg-accent-200 text-accent-800",
                              isWarning && "bg-yellow-200 text-yellow-800"
                            )}
                          >
                            {isOutOfStock ? "已售罄" : isUrgent ? "紧急补货" : "即将缺货"}
                          </span>
                        </div>
                        <div className="text-xs font-mono text-slate-400 mt-0.5">
                          {item.sku} · {item.color}
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-3 text-center flex-shrink-0">
                        <div>
                          <div className="text-[10px] text-slate-500">当前库存</div>
                          <div
                            className={cn(
                              "font-bold",
                              isOutOfStock && "text-red-600",
                              isUrgent && "text-accent-600",
                              isWarning && "text-yellow-600"
                            )}
                          >
                            {item.stock}
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-500">日均销</div>
                          <div className="font-bold text-slate-700">
                            {item.avgDaily.toFixed(1)}
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-500">可售天数</div>
                          <div
                            className={cn(
                              "font-bold",
                              isOutOfStock && "text-red-600",
                              isUrgent && "text-accent-600",
                              isWarning && "text-yellow-600"
                            )}
                          >
                            {item.daysLeft >= 999 ? "∞" : Math.floor(item.daysLeft)}
                          </div>
                        </div>
                      </div>
                      <div className="text-right flex-shrink-0 pl-3 border-l border-slate-200">
                        <div className="text-[10px] text-slate-500">建议补货</div>
                        <div className="text-xl font-bold text-primary-600">
                          +{item.suggestQty}
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5">
                          近30天销 {item.qtySold} 件
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h3 className="font-semibold text-slate-800 text-lg mb-5 flex items-center gap-2">
            <Trophy className="w-5 h-5 text-accent-500" />
            销售排行榜 Top 10
            <span className="ml-auto text-xs text-slate-400 font-normal">
              {formatMonthKey(selectedMonth)}
            </span>
          </h3>
          {topProducts.length === 0 ? (
            <div className="text-center py-16 text-slate-400">
              <Trophy className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>该月暂无销售数据</p>
            </div>
          ) : (
            <div className="space-y-3">
              {topProducts.map((p, idx) => (
                <div
                  key={p.sku}
                  className="animate-slide-up"
                  style={{ animationDelay: `${idx * 50}ms` }}
                >
                  <div className="flex items-center gap-3 mb-1.5">
                    <span
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                        idx === 0
                          ? "bg-gradient-to-br from-yellow-400 to-yellow-600 text-white shadow"
                          : idx === 1
                          ? "bg-gradient-to-br from-slate-300 to-slate-500 text-white"
                          : idx === 2
                          ? "bg-gradient-to-br from-orange-400 to-orange-600 text-white"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium text-slate-800 truncate">{p.name}</span>
                        <span className={`badge ${getCategoryColor(p.category)} !text-[10px]`}>
                          {p.category}
                        </span>
                      </div>
                      <div className="text-xs font-mono text-slate-400">{p.sku}</div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <div className="font-bold text-primary-600">{p.qty} 件</div>
                      <div className="text-xs text-slate-500">{formatPrice(p.revenue)}</div>
                    </div>
                  </div>
                  <div className="ml-10 h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-primary-500 to-primary-700 rounded-full transition-all duration-700"
                      style={{ width: `${(p.qty / maxQty) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-6">
          <div className="card">
            <h3 className="font-semibold text-slate-800 text-lg mb-5 flex items-center gap-2">
              <Ruler className="w-5 h-5 text-purple-500" />
              尺码销售分布
              <span className="ml-auto text-xs text-slate-400 font-normal">
                {formatMonthKey(selectedMonth)}
              </span>
            </h3>
            {totalSizeQty === 0 ? (
              <div className="text-center py-10 text-slate-400">
                <Ruler className="w-10 h-10 mx-auto mb-2 opacity-50" />
                <p className="text-sm">该月暂无尺码数据</p>
              </div>
            ) : (
              <div className="flex items-center gap-6">
                <div className="w-36 h-36 flex-shrink-0 relative">
                  <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                    {pieSegments.map((seg, i) => {
                      if (seg.qty === 0) return null;
                      const startRad = (seg.startAngle * Math.PI) / 180;
                      const endRad = (seg.endAngle * Math.PI) / 180;
                      const x1 = 50 + 40 * Math.cos(startRad);
                      const y1 = 50 + 40 * Math.sin(startRad);
                      const x2 = 50 + 40 * Math.cos(endRad);
                      const y2 = 50 + 40 * Math.sin(endRad);
                      const largeArc = seg.percent > 50 ? 1 : 0;
                      return (
                        <path
                          key={i}
                          d={`M 50 50 L ${x1} ${y1} A 40 40 0 ${largeArc} 1 ${x2} ${y2} Z`}
                          fill={seg.color}
                          className="transition-all duration-500 hover:opacity-80"
                        />
                      );
                    })}
                    <circle cx="50" cy="50" r="22" fill="white" />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <div className="text-2xl font-bold text-slate-800">{totalSizeQty}</div>
                    <div className="text-[10px] text-slate-500">总件数</div>
                  </div>
                </div>
                <div className="flex-1 space-y-2.5">
                  {sizeStats.map((s) => (
                    <div key={s.size} className="flex items-center gap-3">
                      <span className={`badge ${getSizeColor(s.size)}`}>{s.size}</span>
                      <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-700"
                          style={{
                            width: `${s.percent}%`,
                            backgroundColor: pieColors[s.size],
                          }}
                        />
                      </div>
                      <span className="text-sm font-semibold text-slate-700 w-14 text-right">
                        {s.qty}件
                      </span>
                      <span className="text-xs text-slate-400 w-12 text-right">
                        {s.percent.toFixed(0)}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="card">
            <h3 className="font-semibold text-slate-800 text-lg mb-5 flex items-center gap-2">
              <Layers className="w-5 h-5 text-blue-500" />
              品类销量对比
              <span className="ml-auto text-xs text-slate-400 font-normal">
                {formatMonthKey(selectedMonth)}
              </span>
            </h3>
            <div className="flex items-end justify-around gap-4 h-40 px-2">
              {categoryStats.map((c) => (
                <div key={c.category} className="flex-1 flex flex-col items-center gap-2">
                  <div className="text-xs font-bold text-slate-700">{c.qty}</div>
                  <div
                    className="w-full rounded-t-xl transition-all duration-700 relative group"
                    style={{
                      height: `${Math.max(c.heightPercent, 2)}%`,
                      minHeight: c.qty > 0 ? "8px" : "2px",
                      background:
                        c.category === "T恤"
                          ? "linear-gradient(to top, #3b82f6, #60a5fa)"
                          : c.category === "牛仔裤"
                          ? "linear-gradient(to top, #6366f1, #818cf8)"
                          : c.category === "外套"
                          ? "linear-gradient(to top, #f59e0b, #fbbf24)"
                          : "linear-gradient(to top, #ec4899, #f472b6)",
                    }}
                  >
                    <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-slate-800 text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                      {formatPrice(c.revenue)}
                    </div>
                  </div>
                  <span className={`badge ${getCategoryColor(c.category)} !text-[11px]`}>
                    {c.category}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="card border-slate-200 bg-gradient-to-br from-slate-50 to-white">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-5">
          <div>
            <h3 className="font-semibold text-slate-800 text-lg flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-primary-500" />
              盘点报告（按批次查看）
            </h3>
            <p className="text-sm text-slate-500 mt-1">
              筛选特定盘点批次，查看汇总、明细并导出 CSV 存档
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative">
              <select
                value={selectedBatch}
                onChange={(e) => setSelectedBatch(e.target.value)}
                className="appearance-none bg-white border border-slate-300 rounded-lg pl-10 pr-9 py-2 text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 cursor-pointer hover:bg-slate-50 transition-colors min-w-[240px]"
              >
                <option value="all">全部批次 ({inventoryRecords.length} 条)</option>
                {batchOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <Filter className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-primary-500 pointer-events-none" />
              <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
            {selectedBatch !== "all" && (
              <button
                onClick={() => exportInventoryToCSV(inventoryRecords, products, selectedBatch)}
                className="btn-accent flex items-center gap-2 !py-2"
              >
                <FileDown className="w-4 h-4" />
                导出 CSV
              </button>
            )}
          </div>
        </div>

        {batchSummary && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-5">
            <div className="bg-white rounded-xl p-3 border border-slate-200 text-center">
              <div className="text-xs text-slate-500">总商品数</div>
              <div className="text-2xl font-bold text-slate-800 mt-1">{batchSummary.total}</div>
            </div>
            <div className="bg-white rounded-xl p-3 border border-emerald-200 text-center bg-emerald-50/50">
              <div className="text-xs text-emerald-600">账实相符</div>
              <div className="text-2xl font-bold text-emerald-700 mt-1">{batchSummary.match}</div>
            </div>
            <div className="bg-white rounded-xl p-3 border border-teal-200 text-center bg-teal-50/50">
              <div className="text-xs text-teal-600">盘盈商品</div>
              <div className="text-2xl font-bold text-teal-700 mt-1">
                {batchSummary.over}
                <span className="text-sm ml-1">/ {batchSummary.overQty}件</span>
              </div>
            </div>
            <div className="bg-white rounded-xl p-3 border border-red-200 text-center bg-red-50/50">
              <div className="text-xs text-red-600">盘亏商品</div>
              <div className="text-2xl font-bold text-red-700 mt-1">
                {batchSummary.short}
                <span className="text-sm ml-1">/ {batchSummary.shortQty}件</span>
              </div>
            </div>
            <div className="bg-white rounded-xl p-3 border border-slate-200 text-center">
              <div className="text-xs text-slate-500">相符率</div>
              <div className="text-2xl font-bold text-slate-800 mt-1">
                {batchSummary.total > 0
                  ? ((batchSummary.match / batchSummary.total) * 100).toFixed(0)
                  : 0}
                %
              </div>
            </div>
            <div className="bg-white rounded-xl p-3 border border-slate-200 text-center">
              <div className="text-xs text-slate-500">净差异</div>
              <div
                className={`text-2xl font-bold mt-1 ${
                  batchSummary.overQty - batchSummary.shortQty < 0
                    ? "text-red-600"
                    : batchSummary.overQty - batchSummary.shortQty > 0
                    ? "text-teal-600"
                    : "text-slate-800"
                }`}
              >
                {batchSummary.overQty - batchSummary.shortQty > 0 ? "+" : ""}
                {batchSummary.overQty - batchSummary.shortQty}件
              </div>
            </div>
          </div>
        )}

        {displayedRecords.length === 0 ? (
          <div className="text-center py-12 text-slate-400">
            <CheckCircle2 className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>当前批次无差异记录</p>
            <p className="text-xs mt-1">完成盘点后可在此查看盘盈盘亏明细</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-100 text-slate-600 text-left">
                  <th className="py-3 px-3 font-medium rounded-tl-lg">批次号</th>
                  <th className="py-3 px-3 font-medium">款号</th>
                  <th className="py-3 px-3 font-medium">商品名称</th>
                  <th className="py-3 px-3 font-medium text-right">系统</th>
                  <th className="py-3 px-3 font-medium text-right">实际</th>
                  <th className="py-3 px-3 font-medium text-right">差异</th>
                  <th className="py-3 px-3 font-medium rounded-tr-lg">时间</th>
                </tr>
              </thead>
              <tbody>
                {displayedRecords.map((r, idx) => {
                  const isOver = r.diff > 0;
                  return (
                    <tr
                      key={r.id}
                      className={`border-t border-slate-100 transition-colors animate-fade-in ${
                        isOver ? "hover:bg-teal-50" : "hover:bg-red-50"
                      }`}
                      style={{ animationDelay: `${idx * 15}ms` }}
                    >
                      <td className="py-3 px-3 font-mono text-xs text-slate-500">{r.batchId}</td>
                      <td className="py-3 px-3 font-mono text-xs">{r.sku}</td>
                      <td className="py-3 px-3 font-medium text-slate-800">{r.name}</td>
                      <td className="py-3 px-3 text-right text-slate-600">{r.systemStock}</td>
                      <td className="py-3 px-3 text-right font-medium">{r.actualStock}</td>
                      <td className="py-3 px-3 text-right">
                        <span
                          className={`inline-flex items-center gap-1 font-bold px-2 py-1 rounded ${
                            isOver
                              ? "text-teal-700 bg-teal-100"
                              : "text-red-700 bg-red-100"
                          }`}
                        >
                          {isOver ? (
                            <TrendingUp className="w-3 h-3" />
                          ) : (
                            <TrendingDown className="w-3 h-3" />
                          )}
                          {isOver ? "+" : ""}
                          {r.diff}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-500 whitespace-nowrap">
                        {formatDateTime(r.checkedAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {lowStockProducts.length > 0 && (
          <div className="card border-red-200 bg-red-50/30">
            <h3 className="font-semibold text-slate-800 text-lg mb-4 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-500" />
              库存预警（不足5件）
            </h3>
            <div className="space-y-2 max-h-72 overflow-y-auto pr-2">
              {lowStockProducts.map((p, idx) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between p-3 bg-white rounded-xl border border-red-100 animate-fade-in"
                  style={{ animationDelay: `${idx * 30}ms` }}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-slate-800 truncate">{p.name}</span>
                      <span className={`badge ${getSizeColor(p.size)} !text-[10px]`}>
                        {p.size}
                      </span>
                    </div>
                    <div className="text-xs font-mono text-slate-400">{p.sku}</div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className="text-sm text-slate-500">剩余</span>
                    <span
                      className={`text-xl font-bold px-3 py-1 rounded-lg ${
                        p.stock === 0
                          ? "bg-red-100 text-red-700"
                          : "bg-accent-100 text-accent-700"
                      }`}
                    >
                      {p.stock}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="card border-slate-200 bg-slate-50/50">
          <h3 className="font-semibold text-slate-800 text-lg mb-4 flex items-center gap-2">
            <TrendingDown className="w-5 h-5 text-rose-500" />
            最近盘点差异（全部批次）
          </h3>
          {inventoryRecords.filter((r) => r.diff !== 0).length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <CheckCircle2 className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>暂无盘点差异记录</p>
              <p className="text-xs mt-1">完成盘点后会在此显示差异情况</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-72 overflow-y-auto pr-2">
              {inventoryRecords
                .filter((r) => r.diff !== 0)
                .slice(0, 10)
                .map((r, idx) => {
                  const p = products.find((x) => x.id === r.productId);
                  const isOver = r.diff > 0;
                  return (
                    <div
                      key={r.id}
                      className={`flex items-center justify-between p-3 rounded-xl border animate-fade-in ${
                        isOver
                          ? "bg-white border-emerald-100"
                          : "bg-white border-red-100"
                      }`}
                      style={{ animationDelay: `${idx * 30}ms` }}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="font-medium text-slate-800 truncate text-sm">
                          {p?.name || "未知"}
                        </div>
                        <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-500">
                          <span className="font-mono">{r.sku}</span>
                          <span>
                            {r.systemStock} → {r.actualStock}
                          </span>
                        </div>
                      </div>
                      <div
                        className={`text-lg font-bold px-3 py-1 rounded-lg flex items-center gap-1 ${
                          isOver
                            ? "bg-emerald-500 text-white"
                            : "bg-red-500 text-white"
                        }`}
                      >
                        {isOver ? (
                          <TrendingUp className="w-4 h-4" />
                        ) : (
                          <TrendingDown className="w-4 h-4" />
                        )}
                        {isOver ? "+" : ""}
                        {r.diff}
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
