import { useState, useEffect, useRef } from "react";
import {
  ClipboardList,
  ScanLine,
  Play,
  XCircle,
  CheckCircle2,
  AlertTriangle,
  TrendingDown,
  TrendingUp,
  Minus,
  AlertCircle,
  Package,
  ListPlus,
  FileDown,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { useStore } from "@/store";
import PageHeader from "@/components/PageHeader";
import Modal from "@/components/Modal";
import { InventoryRecord } from "@/types";
import {
  formatDateTime,
  getCategoryColor,
  getSizeColor,
  exportInventoryToCSV,
  getBatchInventorySummary,
  cn,
} from "@/lib/utils";
import type { AddInventoryResult } from "@/store";

interface BatchResult {
  added: { sku: string; name: string }[];
  duplicate: { sku: string; name: string }[];
  notFound: string[];
}

export default function Inventory() {
  const {
    pendingInventory,
    currentBatchId,
    startInventory,
    addInventoryItem,
    updatePendingActualStock,
    removePendingItem,
    confirmInventory,
    cancelInventory,
    inventoryRecords,
    products,
  } = useStore();

  const [skuInput, setSkuInput] = useState("");
  const [toast, setToast] = useState<{ msg: string; type: "success" | "warn" | "error" } | null>(null);
  const [showConfirm, setShowConfirm] = useState(false);
  const [lastRecords, setLastRecords] = useState<InventoryRecord[] | null>(null);
  const [notFoundSku, setNotFoundSku] = useState<string | null>(null);
  const [duplicateSku, setDuplicateSku] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [batchMode, setBatchMode] = useState(false);
  const [batchText, setBatchText] = useState("");
  const [lastBatchResult, setLastBatchResult] = useState<BatchResult | null>(null);

  const isStarted = pendingInventory.length > 0 || currentBatchId !== null;
  const filledCount = pendingInventory.filter((p) => p.actualStock !== null).length;
  const progress = pendingInventory.length > 0 ? (filledCount / pendingInventory.length) * 100 : 0;

  useEffect(() => {
    if (isStarted && !batchMode && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isStarted, batchMode]);

  useEffect(() => {
    if (notFoundSku) {
      const t = setTimeout(() => setNotFoundSku(null), 2000);
      return () => clearTimeout(t);
    }
  }, [notFoundSku]);

  useEffect(() => {
    if (duplicateSku) {
      const t = setTimeout(() => setDuplicateSku(null), 2000);
      return () => clearTimeout(t);
    }
  }, [duplicateSku]);

  const showToastMsg = (msg: string, type: "success" | "warn" | "error" = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 2500);
  };

  const processOneSku = (skuRaw: string): AddInventoryResult | null => {
    const sku = skuRaw.trim();
    if (!sku) return null;
    return addInventoryItem(sku);
  };

  const handleAddItem = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!skuInput.trim()) return;

    if (!currentBatchId) {
      startInventory();
    }

    const result = processOneSku(skuInput);
    if (!result) {
      setSkuInput("");
      return;
    }

    if (result.status === "added") {
      showToastMsg(`✓ 已添加：${result.item.name}`);
    } else if (result.status === "duplicate") {
      setDuplicateSku(result.item.sku);
      showToastMsg(`! 已在清单中：${result.item.name}`, "warn");
    } else {
      setNotFoundSku(skuInput);
      showToastMsg(`✗ 未找到款号：${result.sku}`, "error");
    }
    setSkuInput("");
    inputRef.current?.focus();
  };

  const handleBatchImport = () => {
    if (!batchText.trim()) return;

    if (!currentBatchId) {
      startInventory();
    }

    const tokens = batchText
      .split(/[\n\r,，;；\s\t]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const batchResult: BatchResult = { added: [], duplicate: [], notFound: [] };

    tokens.forEach((sku) => {
      const r = processOneSku(sku);
      if (!r) return;
      if (r.status === "added") batchResult.added.push({ sku: r.item.sku, name: r.item.name });
      else if (r.status === "duplicate")
        batchResult.duplicate.push({ sku: r.item.sku, name: r.item.name });
      else batchResult.notFound.push(r.sku);
    });

    setLastBatchResult(batchResult);
    setBatchText("");
    setBatchMode(false);

    const summary = [
      batchResult.added.length > 0 && `新增 ${batchResult.added.length} 件`,
      batchResult.duplicate.length > 0 && `重复 ${batchResult.duplicate.length} 件`,
      batchResult.notFound.length > 0 && `未找到 ${batchResult.notFound.length} 件`,
    ]
      .filter(Boolean)
      .join("，");

    showToastMsg(
      `批量导入完成：${summary || "无有效款号"}`,
      batchResult.notFound.length > 0
        ? "error"
        : batchResult.duplicate.length > 0
        ? "warn"
        : "success"
    );
  };

  const unfilledItems = pendingInventory.filter((p) => p.actualStock === null);

  const handleConfirmAll = () => {
    if (filledCount === 0) {
      showToastMsg("请先填写至少一个实际库存！", "error");
      return;
    }
    setShowConfirm(true);
  };

  const doConfirm = () => {
    const records = confirmInventory();
    setLastRecords(records);
    setShowConfirm(false);
    setLastBatchResult(null);
  };

  const diffItems = pendingInventory.filter(
    (p) => p.actualStock !== null && p.actualStock !== p.systemStock
  ).length;

  const batchOptions = Array.from(new Set(inventoryRecords.map((r) => r.batchId)))
    .sort((a, b) => {
      const ra = inventoryRecords.find((x) => x.batchId === a);
      const rb = inventoryRecords.find((x) => x.batchId === b);
      return new Date(rb?.checkedAt || 0).getTime() - new Date(ra?.checkedAt || 0).getTime();
    })
    .map((id) => {
      const first = inventoryRecords.find((r) => r.batchId === id);
      const summary = getBatchInventorySummary(inventoryRecords, id);
      return {
        value: id,
        label: `${id}（${first ? formatDateTime(first.checkedAt).split(" ")[0] : ""}，${summary.total}项）`,
      };
    });

  const [selectedHistoryBatch, setSelectedHistoryBatch] = useState<string>("all");
  const displayedHistory = inventoryRecords.filter(
    (r) => selectedHistoryBatch === "all" || r.batchId === selectedHistoryBatch
  );
  const historySummary =
    selectedHistoryBatch !== "all"
      ? getBatchInventorySummary(inventoryRecords, selectedHistoryBatch)
      : null;

  return (
    <div className="space-y-6">
      <PageHeader
        icon={ClipboardList}
        title="盘点管理"
        subtitle={
          isStarted
            ? `当前批次：${currentBatchId} · 已录入 ${filledCount}/${pendingInventory.length}`
            : "扫码或手动输入款号开始盘点，支持批量导入"
        }
        actions={
          !isStarted ? (
            <button
              onClick={() => {
                startInventory();
                showToastMsg("已开始新盘点，请扫码录入！");
              }}
              className="btn-accent flex items-center gap-2"
            >
              <Play className="w-4 h-4" />
              开始盘点
            </button>
          ) : (
            <div className="flex gap-2 flex-wrap">
              <button onClick={() => cancelInventory()} className="btn-outline flex items-center gap-2">
                <XCircle className="w-4 h-4" />
                取消盘点
              </button>
              <button
                onClick={handleConfirmAll}
                disabled={filledCount === 0}
                className="btn-success flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                完成盘点
              </button>
            </div>
          )
        }
      />

      {isStarted && (
        <div className="card">
          <div className="flex items-center justify-between mb-2 text-sm">
            <span className="text-slate-500">盘点进度</span>
            <span className="font-semibold text-primary-600">
              {filledCount} / {pendingInventory.length} 项
              {diffItems > 0 && (
                <span className="ml-3 text-accent-600">
                  <AlertTriangle className="w-4 h-4 inline mr-1" />
                  {diffItems} 项有差异
                </span>
              )}
            </span>
          </div>
          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-primary-500 to-primary-700 rounded-full transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      <div className={`card ${isStarted ? "" : "border-2 border-dashed border-primary-300"}`}>
        {!isStarted && (
          <div className="text-center py-8 text-slate-400">
            <Package className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p className="font-medium text-slate-600">先点击右上角「开始盘点」按钮</p>
            <p className="text-sm mt-1">开始后可逐个扫码或批量粘贴款号</p>
          </div>
        )}

        {isStarted && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-slate-800 flex items-center gap-2">
                <ScanLine className="w-4 h-4 text-primary-500" />
                {batchMode ? "批量导入款号" : "逐个扫码 / 输入款号"}
              </h3>
              <button
                onClick={() => {
                  setBatchMode((v) => !v);
                  setLastBatchResult(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors"
              >
                {batchMode ? (
                  <>
                    <ChevronUp className="w-4 h-4" />
                    收起批量导入
                  </>
                ) : (
                  <>
                    <ListPlus className="w-4 h-4" />
                    批量导入款号
                  </>
                )}
              </button>
            </div>

            {!batchMode ? (
              <form onSubmit={handleAddItem} className="space-y-3">
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1">
                    <ScanLine className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-primary-500" />
                    <input
                      ref={inputRef}
                      type="text"
                      value={skuInput}
                      onChange={(e) => setSkuInput(e.target.value)}
                      placeholder="扫码枪扫描或输入款号后回车..."
                      className={cn(
                        "input-base pl-12 !py-3.5 text-lg font-medium",
                        notFoundSku && "!border-red-400 !ring-2 !ring-red-200",
                        duplicateSku && "!border-accent-400 !ring-2 !ring-accent-200"
                      )}
                    />
                    {notFoundSku && (
                      <span className="absolute right-4 top-1/2 -translate-y-1/2 text-red-500 text-sm font-medium flex items-center gap-1">
                        <AlertCircle className="w-4 h-4" />
                        未找到
                      </span>
                    )}
                    {duplicateSku && (
                      <span className="absolute right-4 top-1/2 -translate-y-1/2 text-accent-600 text-sm font-medium flex items-center gap-1">
                        <AlertTriangle className="w-4 h-4" />
                        已存在
                      </span>
                    )}
                  </div>
                  <button
                    type="submit"
                    disabled={!skuInput.trim()}
                    className="btn-primary !py-3.5 px-6 text-base disabled:opacity-50"
                  >
                    添加盘点项
                  </button>
                </div>

                {pendingInventory.length === 0 && (
                  <div className="text-center py-4 text-slate-400 text-sm">
                    <p>示例款号：T001-白-M、J001-蓝-L、C001-蓝-S、D001-粉-M</p>
                  </div>
                )}
              </form>
            ) : (
              <div className="space-y-3 animate-fade-in">
                <textarea
                  value={batchText}
                  onChange={(e) => setBatchText(e.target.value)}
                  placeholder={`粘贴或输入多个款号，支持以下分隔方式：\n· 换行（每行一个）\n· 英文逗号 , 或中文逗号 ，\n· 空格、制表符、分号 ;\n\n例如：\nT001-白-M\nT001-白-L, J001-蓝-M；C001-蓝-S`}
                  rows={8}
                  className="input-base !py-3 font-mono text-sm leading-relaxed resize-y"
                />
                <div className="flex items-center justify-between">
                  <p className="text-xs text-slate-500">
                    已输入 {batchText.split(/[\n\r,，;；\s\t]+/).filter(Boolean).length} 个款号
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        setBatchText("");
                      }}
                      className="btn-outline !py-2"
                    >
                      清空
                    </button>
                    <button
                      onClick={handleBatchImport}
                      disabled={!batchText.trim()}
                      className="btn-accent !py-2 flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <ListPlus className="w-4 h-4" />
                      批量导入
                    </button>
                  </div>
                </div>

                {lastBatchResult && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 space-y-2 animate-fade-in">
                    <div className="font-semibold text-sm text-slate-700">批量导入结果</div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-center">
                        <div className="text-xs text-emerald-600">成功新增</div>
                        <div className="text-2xl font-bold text-emerald-700">
                          {lastBatchResult.added.length}
                        </div>
                      </div>
                      <div className="rounded-lg bg-accent-50 border border-accent-200 p-3 text-center">
                        <div className="text-xs text-accent-600">已在清单</div>
                        <div className="text-2xl font-bold text-accent-700">
                          {lastBatchResult.duplicate.length}
                        </div>
                      </div>
                      <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-center">
                        <div className="text-xs text-red-600">未找到</div>
                        <div className="text-2xl font-bold text-red-700">
                          {lastBatchResult.notFound.length}
                        </div>
                      </div>
                    </div>
                    {(lastBatchResult.duplicate.length > 0 ||
                      lastBatchResult.notFound.length > 0) && (
                      <div className="text-xs space-y-1 pt-2 border-t border-slate-200">
                        {lastBatchResult.duplicate.length > 0 && (
                          <p>
                            <span className="text-accent-700 font-medium">重复：</span>
                            {lastBatchResult.duplicate
                              .map((x) => x.sku)
                              .slice(0, 5)
                              .join("、")}
                            {lastBatchResult.duplicate.length > 5 &&
                              ` 等 ${lastBatchResult.duplicate.length} 个`}
                          </p>
                        )}
                        {lastBatchResult.notFound.length > 0 && (
                          <p>
                            <span className="text-red-700 font-medium">未找到：</span>
                            {lastBatchResult.notFound.slice(0, 5).join("、")}
                            {lastBatchResult.notFound.length > 5 &&
                              ` 等 ${lastBatchResult.notFound.length} 个`}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {pendingInventory.length > 0 && (
        <div className="space-y-3">
          {pendingInventory.map((item, idx) => {
            const hasDiff =
              item.actualStock !== null && item.actualStock !== item.systemStock;
            const isOver = item.actualStock !== null && item.actualStock > item.systemStock;
            const isShort = item.actualStock !== null && item.actualStock < item.systemStock;

            return (
              <div
                key={item.productId}
                className={cn(
                  "card animate-slide-up !p-4 transition-all",
                  hasDiff
                    ? isOver
                      ? "!border-emerald-300 !bg-emerald-50/50"
                      : "!border-red-300 !bg-red-50/50"
                    : item.actualStock !== null
                    ? "!border-emerald-200"
                    : ""
                )}
                style={{ animationDelay: `${idx * 30}ms` }}
              >
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="font-mono text-xs bg-slate-800 text-white px-2 py-0.5 rounded">
                        {item.sku}
                      </span>
                      <span className={`badge ${getCategoryColor(item.category)}`}>
                        {item.category}
                      </span>
                      <span className={`badge ${getSizeColor(item.size)}`}>{item.size}</span>
                      <span className="badge bg-slate-100 text-slate-600">{item.color}</span>
                    </div>
                    <h4 className="font-semibold text-slate-800 truncate">{item.name}</h4>
                  </div>

                  <div className="flex items-center gap-4 sm:gap-6 flex-wrap">
                    <div className="text-center min-w-[80px]">
                      <div className="text-xs text-slate-500 mb-1">系统库存</div>
                      <div className="text-2xl font-bold text-slate-700">{item.systemStock}</div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Minus className="w-5 h-5 text-slate-300" />
                    </div>

                    <div className="text-center min-w-[100px]">
                      <div className="text-xs text-slate-500 mb-1">实际库存</div>
                      <input
                        type="number"
                        min="0"
                        value={item.actualStock ?? ""}
                        placeholder="?"
                        onChange={(e) =>
                          updatePendingActualStock(
                            item.productId,
                            e.target.value === "" ? null : parseInt(e.target.value)
                          )
                        }
                        className={cn(
                          "w-full text-center text-2xl font-bold !py-2",
                          isShort && "!border-red-400 !bg-red-50 text-red-700",
                          isOver && "!border-emerald-400 !bg-emerald-50 text-emerald-700",
                          item.actualStock !== null &&
                            !hasDiff &&
                            "!border-emerald-400 text-slate-800",
                          item.actualStock === null && "!border-dashed text-slate-400"
                        )}
                      />
                    </div>

                    {hasDiff && (
                      <div
                        className={cn(
                          "text-center min-w-[80px] p-2 rounded-lg",
                          isOver
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-red-100 text-red-700"
                        )}
                      >
                        <div className="flex items-center justify-center gap-0.5">
                          {isOver ? (
                            <TrendingUp className="w-4 h-4" />
                          ) : (
                            <TrendingDown className="w-4 h-4" />
                          )}
                          <span className="font-bold text-lg">
                            {isOver ? "+" : ""}
                            {item.actualStock! - item.systemStock}
                          </span>
                        </div>
                        <div className="text-[10px] mt-0.5">{isOver ? "盘盈" : "盘亏"}</div>
                      </div>
                    )}

                    <button
                      onClick={() => removePendingItem(item.productId)}
                      className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:bg-red-50 hover:text-red-500 transition-colors"
                      title="移除该项"
                    >
                      <XCircle className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {inventoryRecords.length > 0 && !isStarted && (
        <div className="card">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
            <h3 className="font-semibold text-slate-800 text-lg flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-500" />
              历史盘点记录
            </h3>
            <div className="flex items-center gap-2 flex-wrap">
              <div className="relative">
                <select
                  value={selectedHistoryBatch}
                  onChange={(e) => setSelectedHistoryBatch(e.target.value)}
                  className="appearance-none bg-white border border-slate-300 rounded-lg pl-4 pr-9 py-2 text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 cursor-pointer hover:bg-slate-50 transition-colors min-w-[260px]"
                >
                  <option value="all">全部批次（{inventoryRecords.length} 条记录）</option>
                  {batchOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              </div>
              {selectedHistoryBatch !== "all" && (
                <button
                  onClick={() =>
                    exportInventoryToCSV(inventoryRecords, products, selectedHistoryBatch)
                  }
                  className="btn-accent flex items-center gap-1.5 !py-2"
                >
                  <FileDown className="w-4 h-4" />
                  导出 CSV
                </button>
              )}
            </div>
          </div>

          {historySummary && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-4">
              <div className="bg-slate-50 rounded-xl p-3 text-center border border-slate-200">
                <div className="text-xs text-slate-500">总商品数</div>
                <div className="text-2xl font-bold text-slate-800 mt-1">{historySummary.total}</div>
              </div>
              <div className="bg-emerald-50 rounded-xl p-3 text-center border border-emerald-200">
                <div className="text-xs text-emerald-600">账实相符</div>
                <div className="text-2xl font-bold text-emerald-700 mt-1">{historySummary.match}</div>
              </div>
              <div className="bg-teal-50 rounded-xl p-3 text-center border border-teal-200">
                <div className="text-xs text-teal-600">盘盈(项/件)</div>
                <div className="text-2xl font-bold text-teal-700 mt-1">
                  {historySummary.over}
                  <span className="text-sm ml-0.5">/ {historySummary.overQty}</span>
                </div>
              </div>
              <div className="bg-red-50 rounded-xl p-3 text-center border border-red-200">
                <div className="text-xs text-red-600">盘亏(项/件)</div>
                <div className="text-2xl font-bold text-red-700 mt-1">
                  {historySummary.short}
                  <span className="text-sm ml-0.5">/ {historySummary.shortQty}</span>
                </div>
              </div>
              <div className="bg-white rounded-xl p-3 text-center border border-slate-200">
                <div className="text-xs text-slate-500">相符率</div>
                <div className="text-2xl font-bold text-slate-800 mt-1">
                  {historySummary.total > 0
                    ? ((historySummary.match / historySummary.total) * 100).toFixed(0)
                    : 0}
                  %
                </div>
              </div>
              <div className="bg-white rounded-xl p-3 text-center border border-slate-200">
                <div className="text-xs text-slate-500">净差异</div>
                <div
                  className={cn(
                    "text-2xl font-bold mt-1",
                    historySummary.overQty - historySummary.shortQty < 0 && "text-red-600",
                    historySummary.overQty - historySummary.shortQty > 0 && "text-teal-600",
                    historySummary.overQty - historySummary.shortQty === 0 && "text-slate-800"
                  )}
                >
                  {historySummary.overQty - historySummary.shortQty > 0 ? "+" : ""}
                  {historySummary.overQty - historySummary.shortQty}件
                </div>
              </div>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-100 text-slate-600 text-left">
                  <th className="py-3 px-3 font-medium rounded-tl-lg">盘点时间</th>
                  <th className="py-3 px-3 font-medium">批次号</th>
                  <th className="py-3 px-3 font-medium">款号</th>
                  <th className="py-3 px-3 font-medium text-right">系统</th>
                  <th className="py-3 px-3 font-medium text-right">实际</th>
                  <th className="py-3 px-3 font-medium text-right">差异</th>
                </tr>
              </thead>
              <tbody>
                {displayedHistory.slice(0, 100).map((r, idx) => (
                  <tr
                    key={r.id}
                    className={cn(
                      "border-t border-slate-100 hover:bg-slate-50 transition-colors animate-fade-in",
                      r.diff !== 0 && r.diff > 0 && "hover:bg-teal-50/60",
                      r.diff !== 0 && r.diff < 0 && "hover:bg-red-50/60"
                    )}
                    style={{ animationDelay: `${idx * 15}ms` }}
                  >
                    <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                      {formatDateTime(r.checkedAt)}
                    </td>
                    <td className="py-3 px-3 font-mono text-xs text-slate-500">{r.batchId}</td>
                    <td className="py-3 px-3 font-mono text-xs">{r.sku}</td>
                    <td className="py-3 px-3 text-right text-slate-600">{r.systemStock}</td>
                    <td className="py-3 px-3 text-right font-medium">{r.actualStock}</td>
                    <td className="py-3 px-3 text-right">
                      <span
                        className={cn(
                          "font-bold",
                          r.diff < 0 && "text-red-600",
                          r.diff > 0 && "text-emerald-600",
                          r.diff === 0 && "text-slate-400"
                        )}
                      >
                        {r.diff > 0 ? "+" : ""}
                        {r.diff}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-8 right-8 z-50 animate-slide-up">
          <div
            className={cn(
              "px-5 py-3 rounded-xl shadow-2xl font-medium text-white",
              toast.type === "success" && "bg-emerald-500",
              toast.type === "warn" && "bg-accent-500",
              toast.type === "error" && "bg-red-500"
            )}
          >
            {toast.msg}
          </div>
        </div>
      )}

      <Modal isOpen={showConfirm} onClose={() => setShowConfirm(false)} title="确认完成盘点" size="lg">
        <div className="space-y-4">
          <p className="text-slate-600">确认完成本次盘点？系统将自动把库存调整为实际清点数量。</p>

          {unfilledItems.length > 0 && (
            <div className="p-4 rounded-xl bg-accent-50 border border-accent-200">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-5 h-5 text-accent-600 flex-shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-accent-800 mb-2">
                    ⚠️ 还有 {unfilledItems.length} 个款号未填写实际库存
                  </div>
                  <div className="text-sm text-accent-700 space-y-1 max-h-48 overflow-y-auto">
                    {unfilledItems.map((item) => (
                      <div key={item.productId} className="flex items-center gap-2">
                        <span className="font-mono text-xs bg-accent-200 text-accent-800 px-1.5 py-0.5 rounded">
                          {item.sku}
                        </span>
                        <span>{item.name}</span>
                        <span className={`badge ${getSizeColor(item.size)} !py-0`}>{item.size}</span>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-accent-600 mt-2">
                    这些款号将不会参与本次盘点，库存不会被修改。如需包含请先填写实际库存。
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-3 gap-3">
            <div className="p-4 rounded-xl bg-slate-50 text-center">
              <div className="text-xs text-slate-500">已录入项</div>
              <div className="text-2xl font-bold text-slate-800 mt-1">{filledCount}</div>
            </div>
            <div className="p-4 rounded-xl bg-emerald-50 text-center">
              <div className="text-xs text-emerald-600">盘盈项</div>
              <div className="text-2xl font-bold text-emerald-700 mt-1">
                {
                  pendingInventory.filter(
                    (p) => p.actualStock !== null && p.actualStock > p.systemStock
                  ).length
                }
              </div>
            </div>
            <div className="p-4 rounded-xl bg-red-50 text-center">
              <div className="text-xs text-red-600">盘亏项</div>
              <div className="text-2xl font-bold text-red-700 mt-1">
                {
                  pendingInventory.filter(
                    (p) => p.actualStock !== null && p.actualStock < p.systemStock
                  ).length
                }
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button onClick={() => setShowConfirm(false)} className="btn-outline">
              再检查一下
            </button>
            <button onClick={doConfirm} className="btn-primary">
              {unfilledItems.length > 0 ? "忽略未填写，确认完成" : "确认完成"}
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={lastRecords !== null}
        onClose={() => setLastRecords(null)}
        title="盘点完成！差异报告"
        size="lg"
      >
        {lastRecords && (
          <div className="space-y-4">
            {lastRecords.filter((r) => r.diff !== 0).length === 0 ? (
              <div className="text-center py-8">
                <CheckCircle2 className="w-16 h-16 mx-auto text-emerald-500 mb-4" />
                <h4 className="text-xl font-bold text-slate-800">太棒了！</h4>
                <p className="text-slate-600 mt-2">所有商品盘点无误，库存完全一致</p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                  <div className="bg-slate-50 rounded-xl p-3 text-center">
                    <div className="text-xs text-slate-500">总盘点</div>
                    <div className="text-xl font-bold text-slate-800">{lastRecords.length}</div>
                  </div>
                  <div className="bg-emerald-50 rounded-xl p-3 text-center">
                    <div className="text-xs text-emerald-600">相符</div>
                    <div className="text-xl font-bold text-emerald-700">
                      {lastRecords.filter((r) => r.diff === 0).length}
                    </div>
                  </div>
                  <div className="bg-teal-50 rounded-xl p-3 text-center">
                    <div className="text-xs text-teal-600">盘盈</div>
                    <div className="text-xl font-bold text-teal-700">
                      {lastRecords.filter((r) => r.diff > 0).length}
                    </div>
                  </div>
                  <div className="bg-red-50 rounded-xl p-3 text-center">
                    <div className="text-xs text-red-600">盘亏</div>
                    <div className="text-xl font-bold text-red-700">
                      {lastRecords.filter((r) => r.diff < 0).length}
                    </div>
                  </div>
                </div>

                <div className="space-y-2 max-h-96 overflow-y-auto pr-2">
                  {lastRecords
                    .filter((r) => r.diff !== 0)
                    .map((r) => {
                      const p = products.find((x) => x.id === r.productId);
                      const isOver = r.diff > 0;
                      return (
                        <div
                          key={r.id}
                          className={cn(
                            "p-4 rounded-xl border",
                            isOver
                              ? "bg-emerald-50 border-emerald-200"
                              : "bg-red-50 border-red-200"
                          )}
                        >
                          <div className="flex items-start justify-between">
                            <div>
                              <div className="font-mono text-xs bg-slate-800 text-white px-2 py-0.5 rounded inline-block mb-1">
                                {r.sku}
                              </div>
                              <div className="font-medium text-slate-800">{p?.name}</div>
                              <div className="text-sm text-slate-500 mt-1">
                                系统 {r.systemStock} 件 → 实际 {r.actualStock} 件
                              </div>
                            </div>
                            <div
                              className={cn(
                                "text-center px-3 py-2 rounded-lg",
                                isOver
                                  ? "bg-emerald-500 text-white"
                                  : "bg-red-500 text-white"
                              )}
                            >
                              <div className="text-lg font-bold flex items-center gap-1 justify-center">
                                {isOver ? (
                                  <TrendingUp className="w-4 h-4" />
                                ) : (
                                  <TrendingDown className="w-4 h-4" />
                                )}
                                {isOver ? "+" : ""}
                                {r.diff}
                              </div>
                              <div className="text-[10px] opacity-90">{isOver ? "盘盈" : "盘亏"}</div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                </div>
                <p className="text-xs text-slate-500 text-center pt-2">
                  库存已自动根据盘点结果调整完成
                </p>
              </>
            )}
            <div className="flex justify-end gap-3 pt-2 border-t border-slate-200">
              <button
                onClick={() => {
                  if (lastRecords.length > 0) {
                    exportInventoryToCSV(
                      lastRecords.map((r) => ({ ...r, batchId: r.batchId })),
                      products,
                      lastRecords[0]?.batchId || currentBatchId || "current"
                    );
                  }
                }}
                className="btn-outline flex items-center gap-1.5"
              >
                <FileDown className="w-4 h-4" />
                导出本批次
              </button>
              <button onClick={() => setLastRecords(null)} className="btn-primary">
                好的，知道了
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
