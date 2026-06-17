import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { InventoryRecord, Product, StockAdjustmentSource } from "@/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPrice(price: number): string {
  return `¥${price.toFixed(2)}`;
}

export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
}

export function formatDateTime(dateStr: string): string {
  return new Date(dateStr).toLocaleString("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function getCategoryColor(category: string): string {
  const colors: Record<string, string> = {
    T恤: "bg-blue-100 text-blue-700",
    牛仔裤: "bg-indigo-100 text-indigo-700",
    外套: "bg-orange-100 text-orange-700",
    裙子: "bg-pink-100 text-pink-700",
  };
  return colors[category] || "bg-slate-100 text-slate-700";
}

export function getSizeColor(size: string): string {
  const colors: Record<string, string> = {
    S: "bg-green-100 text-green-700",
    M: "bg-blue-100 text-blue-700",
    L: "bg-purple-100 text-purple-700",
    XL: "bg-orange-100 text-orange-700",
  };
  return colors[size] || "bg-slate-100 text-slate-700";
}

export function isSameMonthKey(dateStr: string, monthKey: string): boolean {
  const d = new Date(dateStr);
  const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  return key === monthKey;
}

export function getMonthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function getPrevMonthKey(monthKey: string): string {
  const [year, month] = monthKey.split("-").map(Number);
  const d = new Date(year, month - 2, 1);
  return getMonthKey(d);
}

export function formatMonthKey(monthKey: string): string {
  const [year, month] = monthKey.split("-");
  return `${year}年${parseInt(month)}月`;
}

export function generateMonthOptions(count = 12): { value: string; label: string }[] {
  const options: { value: string; label: string }[] = [];
  const now = new Date();
  for (let i = 0; i < count; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const value = getMonthKey(d);
    options.push({ value, label: formatMonthKey(value) });
  }
  return options;
}

export function exportInventoryToCSV(
  records: InventoryRecord[],
  products: Product[],
  batchId: string
): void {
  const headers = [
    "款号",
    "商品名称",
    "品类",
    "颜色",
    "尺码",
    "系统库存",
    "实际库存",
    "差异数量",
    "差异状态",
    "进价",
    "售价",
    "差异金额(按售价)",
  ];

  const batchRecords = records.filter((r) => r.batchId === batchId);

  const rows = batchRecords.map((r) => {
    const p = products.find((x) => x.id === r.productId);
    const diffAmount = r.diff * (p?.salePrice || 0);
    return [
      r.sku,
      p?.name || "",
      p?.category || "",
      p?.color || "",
      p?.size || "",
      r.systemStock,
      r.actualStock,
      r.diff > 0 ? `+${r.diff}` : r.diff,
      r.diff === 0 ? "无差异" : r.diff > 0 ? "盘盈" : "盘亏",
      p?.costPrice || 0,
      p?.salePrice || 0,
      diffAmount > 0 ? `+${diffAmount.toFixed(2)}` : diffAmount.toFixed(2),
    ].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",");
  });

  const summary = getBatchInventorySummary(records, batchId);
  let overAmount = 0,
    shortAmount = 0,
    matchAmount = 0;

  batchRecords.forEach((r) => {
    const p = products.find((x) => x.id === r.productId);
    const diffAmount = r.diff * (p?.salePrice || 0);
    if (r.diff > 0) overAmount += diffAmount;
    else if (r.diff < 0) shortAmount += Math.abs(diffAmount);
    else matchAmount += (p?.salePrice || 0) * r.actualStock;
  });

  const totalDiff = summary.overQty - summary.shortQty;
  const totalDiffAmount = overAmount - shortAmount;

  const batch = records.find((r) => r.batchId === batchId);
  const checkDateStr = batch ? formatDateTime(batch.checkedAt) : "";
  const exportDateStr = formatDateTime(new Date().toISOString());

  const titleReport = "===== 服装店盘点报告 =====";
  const titleSummary = "===== 汇总统计 =====";
  const titleDetail = "===== 盘点明细 =====";

  const csvLines: string[] = [];

  csvLines.push(`"${titleReport}"\n`);
  csvLines.push(`\n`);
  csvLines.push(`"盘点批次","${batchId}"\n`);
  csvLines.push(`"盘点时间","${checkDateStr}"\n`);
  csvLines.push(`"导出时间","${exportDateStr}"\n`);
  csvLines.push(`\n`);
  csvLines.push(`"${titleSummary}"\n`);
  csvLines.push(`\n`);
  csvLines.push(`"盘点商品总数","${summary.total}件"\n`);
  csvLines.push(`"账实相符","${summary.match}件，金额 ¥${matchAmount.toFixed(2)}"\n`);
  csvLines.push(`"盘盈","${summary.over}项，${summary.overQty}件，金额 +¥${overAmount.toFixed(2)}"\n`);
  csvLines.push(`"盘亏","${summary.short}项，${summary.shortQty}件，金额 -¥${shortAmount.toFixed(2)}"\n`);
  csvLines.push(`"净差异","${totalDiff > 0 ? "+" : ""}${totalDiff}件，金额 ${totalDiffAmount > 0 ? "+" : ""}¥${totalDiffAmount.toFixed(2)}"\n`);
  csvLines.push(`"相符率","${summary.total > 0 ? ((summary.match / summary.total) * 100).toFixed(1) : 0}%"\n`);
  csvLines.push(`\n`);
  csvLines.push(`"${titleDetail}"\n`);
  csvLines.push(`\n`);
  csvLines.push(`${headers.join(",")}\n`);
  rows.forEach((row) => csvLines.push(`${row}\n`));

  const csvContent = "\ufeff" + csvLines.join("");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `盘点报告_${batchId}_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function getBatchInventorySummary(
  records: InventoryRecord[],
  batchId: string
): {
  total: number;
  match: number;
  over: number;
  overQty: number;
  short: number;
  shortQty: number;
} {
  const batchRecords = records.filter((r) => r.batchId === batchId);
  let match = 0,
    over = 0,
    overQty = 0,
    short = 0,
    shortQty = 0;
  batchRecords.forEach((r) => {
    if (r.diff === 0) match++;
    else if (r.diff > 0) {
      over++;
      overQty += r.diff;
    } else {
      short++;
      shortQty += Math.abs(r.diff);
    }
  });
  return { total: batchRecords.length, match, over, overQty, short, shortQty };
}

export function getStockSourceLabel(source: StockAdjustmentSource): string {
  const labels: Record<StockAdjustmentSource, string> = {
    product_create: "创建商品",
    product_update: "商品管理",
    sale: "销售出库",
    sale_cancel: "撤销销售",
    inventory: "盘点调整",
    purchase: "进货入库",
  };
  return labels[source];
}

export function getStockSourceColor(source: StockAdjustmentSource): string {
  const colors: Record<StockAdjustmentSource, string> = {
    product_create: "bg-purple-100 text-purple-700",
    product_update: "bg-blue-100 text-blue-700",
    sale: "bg-accent-100 text-accent-700",
    sale_cancel: "bg-teal-100 text-teal-700",
    inventory: "bg-indigo-100 text-indigo-700",
    purchase: "bg-emerald-100 text-emerald-700",
  };
  return colors[source];
}
