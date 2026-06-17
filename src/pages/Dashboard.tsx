import { useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Shirt,
  ShoppingCart,
  ClipboardList,
  BarChart3,
  Package,
  Clock,
  ArrowRight,
} from "lucide-react";
import { useStore } from "@/store";
import StatCard from "@/components/StatCard";
import PageHeader from "@/components/PageHeader";
import { formatPrice } from "@/lib/utils";

export default function Dashboard() {
  const navigate = useNavigate();
  const { products, getTodaySales, getMonthSales } = useStore();
  const todaySales = getTodaySales();
  const monthSales = getMonthSales();

  const totalStock = products.reduce((sum, p) => sum + p.stock, 0);
  const todayRevenue = todaySales.reduce((sum, s) => sum + s.price * s.quantity, 0);
  const monthRevenue = monthSales.reduce((sum, s) => sum + s.price * s.quantity, 0);
  const lowStockCount = products.filter((p) => p.stock <= 5).length;

  const quickActions = [
    {
      label: "开始销售",
      desc: "点击商品扣减库存",
      path: "/sales",
      icon: ShoppingCart,
      color: "from-emerald-500 to-emerald-700",
    },
    {
      label: "开始盘点",
      desc: "扫码录入实际库存",
      path: "/inventory",
      icon: ClipboardList,
      color: "from-accent-500 to-accent-700",
    },
    {
      label: "商品管理",
      desc: "添加或编辑商品",
      path: "/products",
      icon: Shirt,
      color: "from-primary-500 to-primary-700",
    },
    {
      label: "查看报表",
      desc: "销售排行与分析",
      path: "/reports",
      icon: BarChart3,
      color: "from-purple-500 to-purple-700",
    },
  ];

  return (
    <div className="space-y-8">
      <PageHeader
        icon={LayoutDashboard}
        title="仪表盘"
        subtitle={`欢迎回来！今天是 ${new Date().toLocaleDateString("zh-CN")}`}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard
          title="商品SKU数"
          value={products.length}
          icon={Shirt}
          gradient="from-primary-500 to-primary-700"
          suffix="个款式"
        />
        <StatCard
          title="总库存件数"
          value={totalStock}
          icon={Package}
          gradient="from-emerald-500 to-emerald-700"
          suffix="件"
        />
        <StatCard
          title="今日销售额"
          value={formatPrice(todayRevenue)}
          icon={ShoppingCart}
          gradient="from-accent-500 to-accent-600"
          trend={{ value: todaySales.length, label: "笔订单" }}
        />
        <StatCard
          title="本月销售额"
          value={formatPrice(monthRevenue)}
          icon={BarChart3}
          gradient="from-purple-500 to-purple-700"
          trend={{ value: monthSales.length, label: "笔订单" }}
        />
      </div>

      {lowStockCount > 0 && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 flex items-center gap-4 animate-fade-in">
          <div className="w-10 h-10 rounded-lg bg-red-500 flex items-center justify-center flex-shrink-0">
            <Clock className="w-5 h-5 text-white" />
          </div>
          <div className="flex-1">
            <h4 className="font-semibold text-red-800">库存预警</h4>
            <p className="text-sm text-red-600">
              有 <span className="font-bold">{lowStockCount}</span> 件商品库存不足 5 件，请及时补货
            </p>
          </div>
          <button
            onClick={() => navigate("/products")}
            className="text-sm font-medium text-red-700 hover:text-red-900 flex items-center gap-1"
          >
            查看详情 <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {quickActions.map((action, idx) => (
          <button
            key={action.label}
            onClick={() => navigate(action.path)}
            className="group text-left card card-hover animate-slide-up"
            style={{ animationDelay: `${idx * 50}ms` }}
          >
            <div
              className={`w-12 h-12 rounded-xl bg-gradient-to-br ${action.color} flex items-center justify-center shadow-md mb-4 group-hover:scale-110 transition-transform duration-300`}
            >
              <action.icon className="w-6 h-6 text-white" />
            </div>
            <h3 className="font-semibold text-slate-800 mb-1 flex items-center justify-between">
              {action.label}
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-primary-600 group-hover:translate-x-1 transition-all" />
            </h3>
            <p className="text-sm text-slate-500">{action.desc}</p>
          </button>
        ))}
      </div>

      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-slate-800 text-lg">最近销售记录</h3>
          <button
            onClick={() => navigate("/reports")}
            className="text-sm text-primary-600 hover:text-primary-700 font-medium"
          >
            查看全部
          </button>
        </div>

        {todaySales.length === 0 ? (
          <div className="text-center py-12 text-slate-400">
            <ShoppingCart className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>今天还没有销售记录</p>
            <button
              onClick={() => navigate("/sales")}
              className="mt-4 text-primary-600 hover:text-primary-700 font-medium text-sm"
            >
              去收银台 →
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="text-left py-3 px-2 font-medium">时间</th>
                  <th className="text-left py-3 px-2 font-medium">商品</th>
                  <th className="text-left py-3 px-2 font-medium">尺码</th>
                  <th className="text-left py-3 px-2 font-medium">颜色</th>
                  <th className="text-right py-3 px-2 font-medium">金额</th>
                </tr>
              </thead>
              <tbody>
                {todaySales.slice(0, 5).map((sale) => (
                  <tr
                    key={sale.id}
                    className="border-b border-slate-100 hover:bg-slate-50 transition-colors"
                  >
                    <td className="py-3 px-2 text-slate-600">
                      {new Date(sale.soldAt).toLocaleTimeString("zh-CN", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                    <td className="py-3 px-2 font-medium text-slate-800">{sale.name}</td>
                    <td className="py-3 px-2">
                      <span className="badge bg-slate-100 text-slate-700">{sale.size}</span>
                    </td>
                    <td className="py-3 px-2 text-slate-600">{sale.color}</td>
                    <td className="py-3 px-2 text-right font-semibold text-emerald-600">
                      {formatPrice(sale.price * sale.quantity)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
