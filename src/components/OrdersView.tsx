import React, { useMemo, useState } from 'react';
import { Download, Plus, RefreshCw, Search, Trash2, X } from 'lucide-react';
import type { Customer, OrderDetail, OrderSummary, Product } from '../shared/schemas.ts';
import { api, ApiClientError } from '../lib/api.ts';

interface OrdersViewProps {
  orders: OrderSummary[];
  loading: boolean;
  error: string | null;
  search: string;
  statusFilter: string;
  selectedOrder: OrderDetail | null;
  onSearchChange: (val: string) => void;
  onStatusFilterChange: (val: string) => void;
  onInspectOrder: (id: number) => void;
  onCloseOrderDetail: () => void;
  onOpenNewOrder: () => void;
  onExportCsv: () => void;
  onRetry: () => void;
}

function formatMoney(v: number): string {
  return `$${v.toFixed(2)}`;
}

export function OrdersView({
  orders,
  loading,
  error,
  search,
  statusFilter,
  selectedOrder,
  onSearchChange,
  onStatusFilterChange,
  onInspectOrder,
  onCloseOrderDetail,
  onOpenNewOrder,
  onExportCsv,
  onRetry,
}: OrdersViewProps) {
  const statusTabs = [
    { id: 'all', label: 'All' },
    { id: 'paid', label: 'Paid' },
    { id: 'partial', label: 'Partial' },
    { id: 'due', label: 'Due' },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search invoice or customer..."
              className="w-64 rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-1">
            {statusTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => onStatusFilterChange(tab.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  statusFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={onOpenNewOrder}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            New Order
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        {loading && orders.length === 0 ? (
          <div className="divide-y divide-slate-100 p-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-11 animate-pulse py-2" />
            ))}
          </div>
        ) : error ? (
          <div className="p-8 text-center">
            <p className="text-sm font-medium text-red-700">{error}</p>
            <button
              type="button"
              onClick={onRetry}
              className="mt-3 inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className="h-4 w-4" />
              Retry
            </button>
          </div>
        ) : orders.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-slate-700">No invoices match your filter.</p>
            <button
              type="button"
              onClick={onOpenNewOrder}
              className="mt-4 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
            >
              Create First Order
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="px-5 py-3">Invoice</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3 text-right">Paid</th>
                  <th className="px-4 py-3 text-right">Due</th>
                  <th className="px-5 py-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((order) => (
                  <tr
                    key={order.id}
                    onClick={() => onInspectOrder(order.id)}
                    className="cursor-pointer hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="px-5 py-3 font-mono text-xs font-medium text-blue-700 whitespace-nowrap">
                      {order.invoiceNumber}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{order.customerName}</div>
                      <div className="text-xs text-slate-500">Recorded by {order.createdBy}</div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {order.createdAt.slice(0, 10)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs font-medium text-slate-900 tabular-nums whitespace-nowrap">
                      {formatMoney(order.totalAmount)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-emerald-700 tabular-nums whitespace-nowrap">
                      {formatMoney(order.paidAmount)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-amber-700 tabular-nums whitespace-nowrap">
                      {formatMoney(order.dueAmount)}
                    </td>
                    <td className="px-5 py-3 text-right text-xs font-medium whitespace-nowrap">
                      {order.paymentStatus === 'paid' && <span className="text-emerald-700">Paid</span>}
                      {order.paymentStatus === 'partial' && <span className="text-amber-700">Partial</span>}
                      {order.paymentStatus === 'due' && <span className="text-red-700">Due</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Invoice Detail Modal */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl rounded-xl border border-slate-200 bg-white shadow-lg">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h3 className="font-mono text-base font-semibold text-slate-900">
                  {selectedOrder.invoiceNumber}
                </h3>
                <p className="text-xs text-slate-500">
                  {selectedOrder.customerName} · {selectedOrder.createdAt.slice(0, 10)} · By {selectedOrder.createdBy}
                </p>
              </div>
              <button
                type="button"
                onClick={onCloseOrderDetail}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                aria-label="Close invoice details"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="px-6 py-5 space-y-5">
              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                      <th className="px-4 py-2.5">Item</th>
                      <th className="px-4 py-2.5 text-right">Qty</th>
                      <th className="px-4 py-2.5 text-right">Unit Price</th>
                      <th className="px-4 py-2.5 text-right">Line Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {selectedOrder.items.map((item) => (
                      <tr key={item.id}>
                        <td className="px-4 py-2.5">
                          <div className="font-medium text-slate-900">{item.productName}</div>
                          <div className="font-mono text-xs text-slate-500">{item.sku}</div>
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono text-xs tabular-nums">{item.quantity}</td>
                        <td className="px-4 py-2.5 text-right font-mono text-xs tabular-nums">
                          {formatMoney(item.unitPrice)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono text-xs font-medium tabular-nums">
                          {formatMoney(item.lineTotal)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap items-start justify-between gap-4 border-t border-slate-200 pt-4 text-sm">
                <div className="max-w-xs text-xs text-slate-600">
                  {selectedOrder.notes ? `Note: ${selectedOrder.notes}` : 'No additional invoice notes.'}
                </div>
                <div className="w-60 space-y-1.5 font-mono text-xs tabular-nums">
                  <div className="flex justify-between text-slate-600">
                    <span>Subtotal</span>
                    <span>{formatMoney(selectedOrder.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Discount</span>
                    <span>-{formatMoney(selectedOrder.discountAmount)}</span>
                  </div>
                  <div className="flex justify-between border-t border-slate-200 pt-1.5 text-sm font-semibold text-slate-900">
                    <span>Total</span>
                    <span>{formatMoney(selectedOrder.totalAmount)}</span>
                  </div>
                  <div className="flex justify-between text-emerald-700">
                    <span>Paid</span>
                    <span>{formatMoney(selectedOrder.paidAmount)}</span>
                  </div>
                  <div className="flex justify-between text-amber-700 font-semibold">
                    <span>Balance Due</span>
                    <span>{formatMoney(selectedOrder.dueAmount)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface NewOrderModalProps {
  open: boolean;
  products: Product[];
  customers: Customer[];
  token: string | null;
  onClose: () => void;
  onCreated: (order: OrderDetail) => void;
  onRequireAuth: () => void;
}

export function NewOrderModal({
  open,
  products,
  customers,
  token,
  onClose,
  onCreated,
  onRequireAuth,
}: NewOrderModalProps) {
  const availableProducts = useMemo(() => products.filter((p) => p.stock > 0), [products]);
  const [customerId, setCustomerId] = useState<string>(customers[0] ? String(customers[0].id) : '');
  const [cart, setCart] = useState<Array<{ productId: number; quantity: number }>>([]);
  const [selectedProductId, setSelectedProductId] = useState<string>(
    availableProducts[0] ? String(availableProducts[0].id) : '',
  );
  const [discountAmount, setDiscountAmount] = useState('0');
  const [paidAmount, setPaidAmount] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'bank_transfer' | 'mobile_banking' | 'card'>('cash');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const activeCustomerId = customerId || (customers[0] ? String(customers[0].id) : '');
  const activeCustomer = customers.find((c) => String(c.id) === activeCustomerId);

  const subtotal = cart.reduce((acc, item) => {
    const prod = products.find((p) => p.id === item.productId);
    return acc + (prod ? prod.unitPrice * item.quantity : 0);
  }, 0);
  const discountNum = Math.max(0, Number(discountAmount) || 0);
  const totalAmount = Math.max(0, Math.round((subtotal - discountNum) * 100) / 100);
  const paidNum = Math.max(0, Number(paidAmount) || 0);
  const dueNum = Math.max(0, Math.round((totalAmount - paidNum) * 100) / 100);

  function addItemToCart() {
    const pid = Number(selectedProductId || availableProducts[0]?.id);
    if (!pid) return;
    const prod = products.find((p) => p.id === pid);
    if (!prod) return;

    setCart((prev) => {
      const existing = prev.find((i) => i.productId === pid);
      if (existing) {
        if (existing.quantity >= prod.stock) return prev;
        return prev.map((i) => (i.productId === pid ? { ...i, quantity: i.quantity + 1 } : i));
      }
      return [...prev, { productId: pid, quantity: 1 }];
    });
  }

  function updateQuantity(productId: number, nextQty: number) {
    const prod = products.find((p) => p.id === productId);
    if (!prod) return;
    const clamped = Math.max(1, Math.min(prod.stock, nextQty));
    setCart((prev) => prev.map((i) => (i.productId === productId ? { ...i, quantity: clamped } : i)));
  }

  function removeItem(productId: number) {
    setCart((prev) => prev.filter((i) => i.productId !== productId));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token) {
      onRequireAuth();
      return;
    }
    if (cart.length === 0) {
      setError('Add at least one product to create an invoice.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const created = await api.createOrder(
        {
          customerId: Number(activeCustomerId),
          items: cart,
          discountAmount: discountNum,
          paidAmount: paidNum,
          paymentMethod,
          notes,
        },
        token,
      );
      setCart([]);
      setDiscountAmount('0');
      setPaidAmount('0');
      setNotes('');
      onCreated(created);
      onClose();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to create order.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h3 className="text-base font-semibold text-slate-900">Create Invoice & Checkout</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 px-6 py-5">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
              {error}
            </div>
          )}

          {/* Customer Selector */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700">Customer Account</label>
            <select
              value={activeCustomerId}
              onChange={(e) => setCustomerId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
            >
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} {c.company ? `(${c.company})` : ''} — Credit Limit: ${c.creditLimit.toFixed(0)}
                </option>
              ))}
            </select>
            {activeCustomer && (
              <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
                Current due: <span className="font-mono">${activeCustomer.totalDue.toFixed(2)}</span> ·
                Available credit headroom:{' '}
                <span className="font-mono">
                  ${Math.max(0, activeCustomer.creditLimit - activeCustomer.totalDue).toFixed(2)}
                </span>
              </p>
            )}
          </div>

          {/* Product Picker */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700">Add Line Items</label>
            <div className="flex gap-2">
              <select
                value={selectedProductId || (availableProducts[0] ? String(availableProducts[0].id) : '')}
                onChange={(e) => setSelectedProductId(e.target.value)}
                className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
              >
                {availableProducts.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.sku} — {p.name} (${p.unitPrice.toFixed(2)} · {p.stock} in stock)
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={addItemToCart}
                disabled={availableProducts.length === 0}
                className="rounded-lg border border-slate-300 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100 whitespace-nowrap"
              >
                Add Item
              </button>
            </div>
          </div>

          {/* Cart Items */}
          {cart.length > 0 && (
            <div className="overflow-hidden rounded-lg border border-slate-200">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                    <th className="px-4 py-2">Product</th>
                    <th className="px-3 py-2 text-right">Qty</th>
                    <th className="px-3 py-2 text-right">Line Total</th>
                    <th className="px-3 py-2" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {cart.map((item) => {
                    const prod = products.find((p) => p.id === item.productId);
                    if (!prod) return null;
                    return (
                      <tr key={item.productId}>
                        <td className="px-4 py-2.5">
                          <div className="font-medium text-slate-900">{prod.name}</div>
                          <div className="font-mono text-xs text-slate-500">
                            {prod.sku} · ${prod.unitPrice.toFixed(2)} each · max {prod.stock}
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          <input
                            type="number"
                            min={1}
                            max={prod.stock}
                            value={item.quantity}
                            onChange={(e) => updateQuantity(item.productId, Number(e.target.value))}
                            className="w-20 rounded border border-slate-300 px-2 py-1 text-right font-mono text-xs"
                          />
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono text-xs font-medium tabular-nums">
                          ${(prod.unitPrice * item.quantity).toFixed(2)}
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => removeItem(item.productId)}
                            className="rounded p-1 text-slate-400 hover:text-red-700"
                            aria-label={`Remove ${prod.name}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Totals & Payment Controls */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">Discount ($)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={discountAmount}
                onChange={(e) => setDiscountAmount(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-blue-700 focus:outline-none"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-xs font-medium text-slate-700">Paid Now ($)</label>
                <button
                  type="button"
                  onClick={() => setPaidAmount(totalAmount.toFixed(2))}
                  className="text-[11px] font-medium text-blue-700 hover:underline"
                >
                  Pay full
                </button>
              </div>
              <input
                type="number"
                min="0"
                step="0.01"
                value={paidAmount}
                onChange={(e) => setPaidAmount(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-blue-700 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">Payment Method</label>
              <select
                value={paymentMethod}
                onChange={(e) =>
                  setPaymentMethod(e.target.value as 'cash' | 'bank_transfer' | 'mobile_banking' | 'card')
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
              >
                <option value="cash">Cash</option>
                <option value="bank_transfer">Bank Transfer</option>
                <option value="mobile_banking">Mobile Banking</option>
                <option value="card">Card</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700">Invoice Note (optional)</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Delivery reference or payment promise date"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-4">
            <div className="font-mono text-xs text-slate-700 tabular-nums">
              Total: <span className="font-semibold text-slate-900">${totalAmount.toFixed(2)}</span> · Due:{' '}
              <span className="font-semibold text-amber-700">${dueNum.toFixed(2)}</span>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || cart.length === 0}
                className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
              >
                {submitting ? 'Processing...' : 'Complete Checkout'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
