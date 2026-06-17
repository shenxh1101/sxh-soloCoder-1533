import { LucideIcon, TrendingUp, TrendingDown } from "lucide-react";
import { ReactNode } from "react";

interface StatCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  trend?: { value: number; label: string };
  gradient?: string;
  iconBg?: string;
  suffix?: ReactNode;
}

export default function StatCard({
  title,
  value,
  icon: Icon,
  trend,
  gradient = "from-primary-500 to-primary-700",
  iconBg = "bg-white/20",
  suffix,
}: StatCardProps) {
  return (
    <div
      className={`relative overflow-hidden rounded-2xl p-5 bg-gradient-to-br ${gradient} text-white shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all duration-300 animate-slide-up`}
    >
      <div className="absolute -right-6 -top-6 w-32 h-32 rounded-full bg-white/10 blur-2xl" />
      <div className="relative z-10">
        <div className="flex items-start justify-between mb-4">
          <div>
            <p className="text-sm font-medium text-white/80">{title}</p>
            <div className="flex items-baseline gap-2 mt-2">
              <span className="text-3xl font-bold tracking-tight">{value}</span>
              {suffix && <span className="text-sm text-white/70">{suffix}</span>}
            </div>
          </div>
          <div className={`w-12 h-12 rounded-xl ${iconBg} flex items-center justify-center backdrop-blur-sm`}>
            <Icon className="w-6 h-6 text-white" />
          </div>
        </div>
        {trend && (
          <div className="flex items-center gap-2 text-sm">
            {trend.value >= 0 ? (
              <TrendingUp className="w-4 h-4" />
            ) : (
              <TrendingDown className="w-4 h-4" />
            )}
            <span className="text-white/90">
              {trend.value >= 0 ? "+" : ""}
              {trend.value} {trend.label}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
