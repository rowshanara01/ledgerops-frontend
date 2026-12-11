import React from 'react';
import { ArrowRight, RefreshCw } from 'lucide-react';
import type { DashboardSummary } from '../shared/schemas.ts';

interface OverviewViewProps {
  data: DashboardSummary | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onNavigate: (tab: 'inventory' | 'orders' | 'customers') => void;
  onOpenNewOrder: () => void;
  onInspectOrder: (orderId: number) => void;
}

function formatMoney(value: number): string {
  return `$${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function OverviewView({
  data,
  loading,
  error,
  onRetry,
  onNavigate,
  onOpenNewOrder,
  onInspectOrder,
}: OverviewViewProps) {
  if (loading && !data) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((idx) => (
            <div key={idx} className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white p-5" />
          ))}
        </div>
        <div className="h-72 animate-pulse rounded-xl border border-slate-200 bg-white p-6" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-white p-6">
        <p className="text-sm font-medium text-red-800">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className="h-4 w-4" />
          Retry
        </button>
      </div>
    );
  }

  if (!data) return null;

  const maxChartVal = Math.max(
    100,
    ...data.revenueSeries.map((d) => Math.max(d.revenue, d.collected)),
  );
  const collectionRate =
    data.totalRevenue > 0 ? Math.round((data.totalCollected / data.totalRevenue) * 100) : 100;

  return (
    <div className="space-y-6">
      {/* 4-column KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Total Billed Revenue</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {formatMoney(data.totalRevenue)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
            {data.orderCount} invoices · {data.customerCount} accounts
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Cash Collected</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-emerald-700 tabular-nums">
            {formatMoney(data.totalCollected)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
            {collectionRate}% collection rate
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Outstanding Credit Due</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-amber-700 tabular-nums">
            {formatMoney(data.totalOutstandingDue)}
          </p>
          <button
            type="button"
            onClick={() => onNavigate('customers')}
            className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800"
          >
            Review customer ledger
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Stock Alerts</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {data.lowStockCount + data.outOfStockCount} items
          </p>
          <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
            <span className="text-amber-700 font-medium">{data.lowStockCount} low</span>
            <span aria-hidden="true"> · </span>
            <span className="text-red-700 font-medium">{data.outOfStockCount} out of stock</span>
          </p>
        </div>
      </div>

      {/* Daily Revenue vs Collected Chart */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Revenue vs. Cash Collection</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Daily invoiced volume compared against verified payments received
            </p>
          </div>
          <div className="flex items-center gap-5 text-xs text-slate-600">
            <span className="inline-flex items-center gap-2">
              <span className="inline-block h-2.5 w-2.5 rounded-sm bg-slate-900" />
              Invoiced
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="inline-block h-2.5 w-2.5 rounded-sm bg-blue-700" />
              Collected
            </span>
          </div>
        </div>

        {data.revenueSeries.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm text-slate-500">No invoices recorded yet.</p>
            <button
              type="button"
              onClick={onOpenNewOrder}
              className="mt-3 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
            >
              Create First Order
            </button>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4 md:grid-cols-7">
            {data.revenueSeries.map((point) => {
              const revHeight = Math.max(8, Math.round((point.revenue / maxChartVal) * 140));
              const colHeight = Math.max(4, Math.round((point.collected / maxChartVal) * 140));
              return (
                <div key={point.day} className="flex flex-col items-center">
                  <div className="flex h-40 w-full items-end justify-center gap-2 border-b border-slate-200 pb-2">
                    <div
                      className="w-5 rounded-t bg-slate-900 transition-all"
                      style={{ height: `${revHeight}px` }}
                      title={`Invoiced: ${formatMoney(point.revenue)}`}
                    />
                    <div
                      className="w-5 rounded-t bg-blue-700 transition-all"
                      style={{ height: `${colHeight}px` }}
                      title={`Collected: ${formatMoney(point.collected)}`}
                    />
                  </div>
                  <span className="mt-2 font-mono text-[11px] text-slate-500 tabular-nums">
                    {point.day.slice(5)}
                  </span>
                  <span className="font-mono text-xs font-medium text-slate-900 tabular-nums">
                    {formatMoney(point.revenue)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Two-Column Operational Tables */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Recent Invoices */}
        <section className="rounded-xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <h2 className="text-base font-semibold text-slate-900">Recent Invoices</h2>
            <button
              type="button"
              onClick={() => onNavigate('orders')}
              className="text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap"
            >
              View all orders
            </button>
          </div>

          {data.recentOrders.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">No orders yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                    <th className="px-6 py-3">Invoice</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3 text-right">Total</th>
                    <th className="px-6 py-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.recentOrders.map((order) => (
                    <tr
                      key={order.id}
                      onClick={() => onInspectOrder(order.id)}
                      className="cursor-pointer hover:bg-slate-50 transition-colors"
                    >
                      <td className="px-6 py-3 font-mono text-xs font-medium text-slate-900 whitespace-nowrap">
                        {order.invoiceNumber}
                      </td>
                      <td className="px-4 py-3 text-slate-700 truncate max-w-[160px]">
                        {order.customerName}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-slate-900 tabular-nums whitespace-nowrap">
                        {formatMoney(order.totalAmount)}
                      </td>
                      <td className="px-6 py-3 text-right text-xs font-medium whitespace-nowrap">
                        {order.paymentStatus === 'paid' && (
                          <span className="text-emerald-700">Paid</span>
                        )}
                        {order.paymentStatus === 'partial' && (
                          <span className="text-amber-700">Partial</span>
                        )}
                        {order.paymentStatus === 'due' && (
                          <span className="text-red-700">Due</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Low Stock Reorder Queue */}
        <section className="rounded-xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <h2 className="text-base font-semibold text-slate-900">Reorder Queue</h2>
            <button
              type="button"
              onClick={() => onNavigate('inventory')}
              className="text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap"
            >
              Manage inventory
            </button>
          </div>

          {data.lowStockProducts.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              All products are above their reorder threshold.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                    <th className="px-6 py-3">SKU</th>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3 text-right">Stock</th>
                    <th className="px-6 py-3 text-right">State</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.lowStockProducts.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50">
                      <td className="px-6 py-3 font-mono text-xs font-medium text-slate-700 whitespace-nowrap">
                        {item.sku}
                      </td>
                      <td className="px-4 py-3 text-slate-900 truncate max-w-[180px]">{item.name}</td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-slate-900 tabular-nums whitespace-nowrap">
                        {item.stock} / {item.reorderLevel}
                      </td>
                      <td className="px-6 py-3 text-right text-xs font-medium whitespace-nowrap">
                        {item.stock === 0 ? (
                          <span className="text-red-700">Out of Stock</span>
                        ) : (
                          <span className="text-amber-700">Low Stock</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
