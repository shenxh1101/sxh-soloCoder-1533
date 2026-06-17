import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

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
