import React, { useState } from 'react';
import {
  TrendingUp,
  ShoppingBag,
  AlertTriangle,
  MessageSquare,
  ArrowUpRight,
  PackagePlus,
  RefreshCw,
} from 'lucide-react';
import type { AdminAnalyticsOverview } from '../../types/commerce';
import { formatVND } from '../../utils/commerceRules';

interface AdminDashboardTabProps {
  analytics: AdminAnalyticsOverview | null;
  loading: boolean;
  onRefresh: () => void;
  onGoToOrders: () => void;
  onGoToInventory: (variantId?: number) => void;
  onGoToCrm: () => void;
}

export const AdminDashboardTab: React.FC<AdminDashboardTabProps> = ({
  analytics,
  loading,
  onRefresh,
  onGoToOrders,
  onGoToInventory,
  onGoToCrm,
}) => {
  const [range, setRange] = useState<'7d' | '30d'>('7d');

  if (!analytics) {
    return (
      <div className="bg-white border border-[#E5E2DC] p-8 text-center">
        <p className="text-sm text-[#57534E]">Đang tải dữ liệu tổng quan hệ thống...</p>
      </div>
    );
  }

  const series7d = Array.isArray(analytics.revenue_series_7d) ? analytics.revenue_series_7d : [];
  const series30d = Array.isArray(analytics.revenue_series_30d) ? analytics.revenue_series_30d : [];
  const series = range === '7d' ? series7d : series30d;
  const lowStockVariants = Array.isArray(analytics.low_stock_variants) ? analytics.low_stock_variants : [];
  const topProducts = Array.isArray(analytics.top_products) ? analytics.top_products : [];
  const maxRev = Math.max(1, ...series.map((d) => Number(d.revenue) || 0));

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#2C2A26]">Tổng quan vận hành cửa hàng</h2>
          <p className="text-xs text-[#6B665F] mt-0.5">
            Theo dõi doanh thu, đơn hàng mới, tồn kho cảnh báo và yêu cầu chăm sóc khách hàng theo thời gian thực.
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#D8D3C8] hover:border-[#2D4A3E] text-xs font-semibold text-[#2C2A26] cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Làm mới số liệu</span>
        </button>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E5E2DC] p-4">
          <div className="flex items-center justify-between text-xs text-[#6B665F] font-semibold">
            <span>Tổng doanh thu</span>
            <TrendingUp className="w-4 h-4 text-[#2D4A3E]" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-[#2D4A3E] tabular-nums">
            {formatVND(analytics.total_revenue)}
          </div>
          <div className="mt-1 text-[11px] text-[#6B665F] tabular-nums">
            Đã thu thực tế: <strong className="text-[#2C2A26]">{formatVND(analytics.paid_revenue)}</strong>
          </div>
        </div>

        <button
          type="button"
          onClick={onGoToOrders}
          className="bg-white border border-[#E5E2DC] hover:border-[#2D4A3E] p-4 text-left transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-[#6B665F] font-semibold">
            <span>Đơn hàng cần xử lý</span>
            <ShoppingBag className="w-4 h-4 text-[#B8863B]" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-[#2C2A26] tabular-nums">
              {analytics.pending_orders}
            </span>
            <span className="inline-flex items-center text-[11px] font-semibold text-[#2D4A3E]">
              Mở OMS <ArrowUpRight className="w-3 h-3 ml-0.5" />
            </span>
          </div>
          <div className="mt-1 text-[11px] text-[#6B665F] tabular-nums">
            Tổng {analytics.total_orders} đơn · Giá trị kho lẻ {formatVND(analytics.total_inventory_retail_value)}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onGoToInventory()}
          className="bg-white border border-[#E5E2DC] hover:border-[#B8863B] p-4 text-left transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-[#6B665F] font-semibold">
            <span>Cảnh báo sắp hết hàng</span>
            <AlertTriangle className="w-4 h-4 text-[#C2410C]" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-[#C2410C] tabular-nums">
              {lowStockVariants.length}
            </span>
            <span className="inline-flex items-center text-[11px] font-semibold text-[#2D4A3E]">
              Xem kho <ArrowUpRight className="w-3 h-3 ml-0.5" />
            </span>
          </div>
          <div className="mt-1 text-[11px] text-[#6B665F] tabular-nums">
            Giá trị vốn tồn kho: {formatVND(analytics.total_inventory_cost_value)}
          </div>
        </button>

        <button
          type="button"
          onClick={onGoToCrm}
          className="bg-white border border-[#E5E2DC] hover:border-[#2D4A3E] p-4 text-left transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-[#6B665F] font-semibold">
            <span>Leads &amp; Đánh giá chờ duyệt</span>
            <MessageSquare className="w-4 h-4 text-[#2D4A3E]" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-[#2C2A26] tabular-nums">
              {analytics.new_leads_count + analytics.pending_reviews_count}
            </span>
            <span className="inline-flex items-center text-[11px] font-semibold text-[#2D4A3E]">
              Mở CRM <ArrowUpRight className="w-3 h-3 ml-0.5" />
            </span>
          </div>
          <div className="mt-1 text-[11px] text-[#6B665F] tabular-nums">
            {analytics.new_leads_count} liên hệ mới · {analytics.pending_reviews_count} đánh giá chờ duyệt
          </div>
        </button>
      </div>

      {/* Revenue Chart + Top Products */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Bar Chart */}
        <div className="lg:col-span-2 bg-white border border-[#E5E2DC] p-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-sm font-bold text-[#2C2A26]">Biểu đồ doanh thu</h3>
              <p className="text-[11px] text-[#6B665F]">
                Không tính các đơn hàng đã hủy (đơn vị: VNĐ)
              </p>
            </div>
            <div className="inline-flex border border-[#D8D3C8]">
              <button
                type="button"
                onClick={() => setRange('7d')}
                className={`px-3 py-1 text-xs font-semibold cursor-pointer ${
                  range === '7d'
                    ? 'bg-[#2D4A3E] text-white'
                    : 'bg-white text-[#57534E] hover:bg-[#FAF7F2]'
                }`}
              >
                7 ngày
              </button>
              <button
                type="button"
                onClick={() => setRange('30d')}
                className={`px-3 py-1 text-xs font-semibold cursor-pointer ${
                  range === '30d'
                    ? 'bg-[#2D4A3E] text-white'
                    : 'bg-white text-[#57534E] hover:bg-[#FAF7F2]'
                }`}
              >
                30 ngày
              </button>
            </div>
          </div>

          <div className="h-56 flex items-end gap-1.5 pt-4 border-b border-[#E5E2DC]">
            {series.map((point) => {
              const heightPct = Math.max(3, Math.round((point.revenue / maxRev) * 100));
              return (
                <div
                  key={point.date}
                  className="flex-1 h-full flex flex-col items-center justify-end group relative"
                  title={`${point.date}: ${formatVND(point.revenue)} (${point.orders} đơn)`}
                >
                  <div className="hidden group-hover:block absolute -top-8 z-10 bg-[#2C2A26] text-white text-[10px] px-2 py-1 whitespace-nowrap pointer-events-none tabular-nums">
                    {point.label}: {formatVND(point.revenue)} ({point.orders} đơn)
                  </div>
                  <div
                    className={`w-full transition-all ${
                      point.revenue > 0
                        ? 'bg-[#2D4A3E] group-hover:bg-[#B8863B]'
                        : 'bg-[#ECE8E0]'
                    }`}
                    style={{ height: `${point.revenue > 0 ? heightPct : 3}%` }}
                  />
                </div>
              );
            })}
          </div>
          <div className="flex justify-between text-[10px] text-[#78716C] mt-2 tabular-nums">
            <span>{series[0]?.label}</span>
            <span>{series[Math.floor(series.length / 2)]?.label}</span>
            <span>{series[series.length - 1]?.label}</span>
          </div>
        </div>

        {/* Top Products */}
        <div className="bg-white border border-[#E5E2DC] p-5">
          <h3 className="text-sm font-bold text-[#2C2A26] mb-1">Top sản phẩm bán chạy</h3>
          <p className="text-[11px] text-[#6B665F] mb-4">Xếp hạng theo số lượng bán thực tế</p>

          {topProducts.length === 0 ? (
            <p className="text-xs text-[#78716C] py-8 text-center">Chưa có dữ liệu đơn hàng.</p>
          ) : (
            <div className="divide-y divide-[#F0ECE4]">
              {topProducts.map((item, idx) => (
                <div key={item.product_id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0 flex items-center gap-2">
                    <span className="w-5 h-5 shrink-0 flex items-center justify-center bg-[#FAF7F2] border border-[#E5E2DC] text-[11px] font-bold text-[#2D4A3E] tabular-nums">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#2C2A26] truncate">{item.title}</p>
                      <p className="text-[11px] text-[#6B665F] tabular-nums">
                        Đã bán: {item.units_sold} sp
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-[#2D4A3E] shrink-0 tabular-nums">
                    {formatVND(item.revenue)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Low Stock Alert Table */}
      <div className="bg-white border border-[#E5E2DC]">
        <div className="px-5 py-3.5 border-b border-[#E5E2DC] flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-[#2C2A26]">
              Danh sách SKU tồn kho thấp (≤ ngưỡng cảnh báo)
            </h3>
            <p className="text-[11px] text-[#6B665F]">
              Ưu tiên nhập bổ sung để tránh đứt hàng trên Storefront.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onGoToInventory()}
            className="text-xs font-semibold text-[#2D4A3E] hover:underline cursor-pointer"
          >
            Xem toàn bộ kho →
          </button>
        </div>

        {lowStockVariants.length === 0 ? (
          <div className="p-6 text-center text-xs text-[#2D4A3E] font-medium">
            Tất cả biến thể sản phẩm đều đang có tồn kho an toàn.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FAF7F2] border-b border-[#E5E2DC] text-[11px] uppercase tracking-wider text-[#57534E]">
                  <th className="py-2.5 px-4 font-bold">SKU</th>
                  <th className="py-2.5 px-4 font-bold">Sản phẩm &amp; Phân loại</th>
                  <th className="py-2.5 px-4 font-bold text-right">Tồn hiện tại</th>
                  <th className="py-2.5 px-4 font-bold text-right">Ngưỡng báo</th>
                  <th className="py-2.5 px-4 font-bold text-right">Hành động</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0ECE4] text-xs">
                {lowStockVariants.map((v) => (
                  <tr key={v.variant_id} className="hover:bg-[#FAF7F2]/60">
                    <td className="py-2.5 px-4 font-mono text-[11px] text-[#57534E]">{v.sku}</td>
                    <td className="py-2.5 px-4">
                      <p className="font-semibold text-[#2C2A26]">{v.product_title}</p>
                      <p className="text-[11px] text-[#6B665F]">{v.variant_title}</p>
                    </td>
                    <td className="py-2.5 px-4 text-right font-bold text-[#C2410C] tabular-nums">
                      {v.inventory_quantity}
                    </td>
                    <td className="py-2.5 px-4 text-right text-[#57534E] tabular-nums">
                      {v.low_stock_threshold}
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => onGoToInventory(v.variant_id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#2D4A3E] hover:bg-[#1E332B] text-white text-[11px] font-semibold cursor-pointer"
                      >
                        <PackagePlus className="w-3 h-3" />
                        <span>+ Nhập kho nhanh</span>
                      </button>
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
};
