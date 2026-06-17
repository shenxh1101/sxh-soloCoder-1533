import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Shirt,
  ShoppingCart,
  ClipboardList,
  BarChart3,
  Store,
  Menu,
  X,
} from "lucide-react";
import { useState } from "react";

const navItems = [
  { path: "/", label: "仪表盘", icon: LayoutDashboard },
  { path: "/products", label: "商品管理", icon: Shirt },
  { path: "/sales", label: "销售收银", icon: ShoppingCart },
  { path: "/inventory", label: "盘点管理", icon: ClipboardList },
  { path: "/reports", label: "统计报表", icon: BarChart3 },
];

export default function Sidebar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-3 px-6 py-5 border-b border-slate-700/50">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-accent-400 to-accent-600 flex items-center justify-center shadow-lg">
          <Store className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-lg font-bold text-white">服装店管理</h1>
          <p className="text-xs text-slate-400">库存盘点系统</p>
        </div>
        <button
          className="md:hidden ml-auto text-slate-400 hover:text-white transition-colors"
          onClick={() => setMobileOpen(false)}
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === "/"}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${
                isActive
                  ? "bg-white/10 text-white shadow-inner border-l-4 border-accent-500"
                  : "text-slate-300 hover:bg-white/5 hover:text-white border-l-4 border-transparent"
              }`
            }
          >
            <item.icon className="w-5 h-5 flex-shrink-0" />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="px-4 py-4 border-t border-slate-700/50">
        <div className="text-xs text-slate-500 text-center">
          数据保存在本地浏览器
        </div>
      </div>
    </div>
  );

  return (
    <>
      <button
        className="md:hidden fixed top-4 left-4 z-50 w-10 h-10 rounded-lg bg-primary-600 text-white flex items-center justify-center shadow-lg"
        onClick={() => setMobileOpen(true)}
      >
        <Menu className="w-5 h-5" />
      </button>

      {mobileOpen && (
        <div
          className="md:hidden fixed inset-0 bg-black/50 z-40 animate-fade-in"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={`fixed md:sticky top-0 left-0 h-screen w-64 bg-gradient-to-b from-primary-600 to-primary-700 z-40 transform transition-transform duration-300 flex-shrink-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
      >
        <SidebarContent />
      </aside>
    </>
  );
}
