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
} from "lucide-react";
import { useStore } from "@/store";
import PageHeader from "@/components/PageHeader";
import Modal from "@/components/Modal";
import { InventoryRecord } from "@/types";
import { formatDateTime, getCategoryColor, getSizeColor } from "@/lib/utils";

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
  const [toast, setToast] = useState<string | null>(null);
  const [showConfirm, setShowConfirm] = useState(false);
  const [lastRecords, setLastRecords] = useState<InventoryRecord[] | null>(null);
  const [notFoundSku, setNotFoundSku] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const isStarted = pendingInventory.length > 0 || currentBatchId !== null;
  const filledCount = pendingInventory.filter((p) => p.actualStock !== null).length;
  const progress = pendingInventory.length > 0 ? (filledCount / pendingInventory.length) * 100 : 0;

  useEffect(() => {
    if (isStarted && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isStarted]);

  useEffect(() => {
    if (notFoundSku) {
      const t = setTimeout(() => setNotFoundSku(null), 2000);
      return () => clearTimeout(t);
    }
  }, [notFoundSku]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2000);
  };

  const handleAddItem = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!skuInput.trim()) return;

    if (!currentBatchId) {
      startInventory();
    }

    const result = addInventoryItem(skuInput.trim());
    if (result) {
      showToast(`已添加：${result.name}`);
    } else {
      setNotFoundSku(skuInput);
      showToast("未找到该款号！");
    }
    setSkuInput("");
    inputRef.current?.focus();
  };

  const handleConfirmAll = () => {
    if (filledCount === 0) {
      showToast("请先填写至少一个实际库存！");
      return;
    }
    setShowConfirm(true);
  };

  const doConfirm = () => {
    const records = confirmInventory();
    setLastRecords(records);
    setShowConfirm(false);
  };

  const totalItems = pendingInventory.length;
  const diffItems = pendingInventory.filter(
    (p) => p.actualStock !== null && p.actualStock !== p.systemStock
  ).length;

  return (
    <div className="space-y-6">
      <PageHeader
        icon={ClipboardList}
        title="盘点管理"
        subtitle={
          isStarted
            ? `当前批次：${currentBatchId} · 已录入 ${filledCount}/${pendingInventory.length}`
            : "扫码或手动输入款号开始盘点"
        }
        actions={
          !isStarted ? (
            <button
              onClick={() => {
                startInventory();
                showToast("已开始新盘点，请扫码录入！");
              }}
              className="btn-accent flex items-center gap-2"
            >
              <Play className="w-4 h-4" />
              开始盘点
            </button>
          ) : (
            <div className="flex gap-2">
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
        <form onSubmit={handleAddItem} className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <ScanLine className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-primary-500" />
              <input
                ref={inputRef}
                type="text"
                value={skuInput}
                onChange={(e) => setSkuInput(e.target.value)}
                placeholder={isStarted ? "扫码枪扫描或输入款号后回车..." : "点击「开始盘点」后开始扫码"}
                disabled={!isStarted}
                className={`input-base pl-12 !py-3.5 text-lg font-medium ${
                  notFoundSku ? "!border-red-400 !ring-2 !ring-red-200 animate-shake" : ""
                } disabled:bg-slate-50 disabled:cursor-not-allowed`}
              />
              {notFoundSku && (
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-red-500 text-sm font-medium flex items-center gap-1">
                  <AlertCircle className="w-4 h-4" />
                  未找到
                </span>
              )}
            </div>
            <button
              type="submit"
              disabled={!isStarted || !skuInput.trim()}
              className="btn-primary !py-3.5 px-6 text-base disabled:opacity-50"
            >
              添加盘点项
            </button>
          </div>

          {!isStarted && (
            <div className="text-center py-6 text-slate-400">
              <Package className="w-10 h-10 mx-auto mb-2 opacity-50" />
              <p className="text-sm">先点击右上角「开始盘点」按钮开始新的盘点批次</p>
            </div>
          )}

          {isStarted && pendingInventory.length === 0 && (
            <div className="text-center py-6 text-slate-400">
              <ScanLine className="w-10 h-10 mx-auto mb-2 opacity-50" />
              <p className="text-sm">使用扫码枪扫描商品条形码，或手动输入款号后回车</p>
              <p className="text-xs text-slate-400 mt-1">
                示例款号：T001-白-M、J001-蓝-L、C001-蓝-S、D001-粉-M
              </p>
            </div>
          )}
        </form>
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
                className={`card animate-slide-up !p-4 transition-all ${
                  hasDiff
                    ? isOver
                      ? "!border-emerald-300 !bg-emerald-50/50"
                      : "!border-red-300 !bg-red-50/50"
                    : item.actualStock !== null
                    ? "!border-emerald-200"
                    : ""
                }`}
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

                  <div className="flex items-center gap-4 sm:gap-6">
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
                            e.target.value === "" ? 0 : parseInt(e.target.value)
                          )
                        }
                        className={`w-full text-center text-2xl font-bold !py-2 ${
                          isShort
                            ? "!border-red-400 !bg-red-50 text-red-700"
                            : isOver
                            ? "!border-emerald-400 !bg-emerald-50 text-emerald-700"
                            : item.actualStock !== null
                            ? "!border-emerald-400 text-slate-800"
                            : "!border-dashed text-slate-400"
                        }`}
                      />
                    </div>

                    {hasDiff && (
                      <div
                        className={`text-center min-w-[80px] p-2 rounded-lg ${
                          isOver ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"
                        }`}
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
          <h3 className="font-semibold text-slate-800 text-lg mb-4 flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-500" />
            历史盘点记录
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="text-left py-3 px-3 font-medium">盘点时间</th>
                  <th className="text-left py-3 px-3 font-medium">批次号</th>
                  <th className="text-left py-3 px-3 font-medium">款号</th>
                  <th className="text-right py-3 px-3 font-medium">系统</th>
                  <th className="text-right py-3 px-3 font-medium">实际</th>
                  <th className="text-right py-3 px-3 font-medium">差异</th>
                </tr>
              </thead>
              <tbody>
                {inventoryRecords.slice(0, 20).map((r, idx) => (
                  <tr
                    key={r.id}
                    className="border-b border-slate-100 hover:bg-slate-50 transition-colors animate-fade-in"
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
                        className={`font-bold ${
                          r.diff < 0
                            ? "text-red-600"
                            : r.diff > 0
                            ? "text-emerald-600"
                            : "text-slate-400"
                        }`}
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
            className={`px-5 py-3 rounded-xl shadow-2xl font-medium text-white ${
              toast.startsWith("未找到") ? "bg-red-500" : "bg-emerald-500"
            }`}
          >
            {toast}
          </div>
        </div>
      )}

      <Modal
        isOpen={showConfirm}
        onClose={() => setShowConfirm(false)}
        title="确认完成盘点"
        size="lg"
      >
        <div className="space-y-4">
          <p className="text-slate-600">
            确认完成本次盘点？系统将自动把库存调整为实际清点数量。
          </p>

          <div className="grid grid-cols-3 gap-3">
            <div className="p-4 rounded-xl bg-slate-50 text-center">
              <div className="text-xs text-slate-500">盘点项数</div>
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
              确认完成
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
                <div className="space-y-2 max-h-96 overflow-y-auto pr-2">
                  {lastRecords
                    .filter((r) => r.diff !== 0)
                    .map((r) => {
                      const p = products.find((x) => x.id === r.productId);
                      const isOver = r.diff > 0;
                      return (
                        <div
                          key={r.id}
                          className={`p-4 rounded-xl border ${
                            isOver
                              ? "bg-emerald-50 border-emerald-200"
                              : "bg-red-50 border-red-200"
                          }`}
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
                              className={`text-center px-3 py-2 rounded-lg ${
                                isOver
                                  ? "bg-emerald-500 text-white"
                                  : "bg-red-500 text-white"
                              }`}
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
            <div className="flex justify-end pt-2 border-t border-slate-200">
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
