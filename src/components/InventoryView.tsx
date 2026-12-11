import React, { useState } from 'react';
import { PackagePlus, Pencil, RefreshCw, Search, SlidersHorizontal, Trash2, X } from 'lucide-react';
import type { Product, UserProfile } from '../shared/schemas.ts';
import { api, ApiClientError } from '../lib/api.ts';

interface InventoryViewProps {
  products: Product[];
  loading: boolean;
  error: string | null;
  search: string;
  filter: string;
  user: UserProfile | null;
  token: string | null;
  onSearchChange: (value: string) => void;
  onFilterChange: (value: string) => void;
  onRetry: () => void;
  onRefresh: () => void;
  onRequireAuth: () => void;
}

function formatMoney(v: number): string {
  return `$${v.toFixed(2)}`;
}

export function InventoryView({
  products,
  loading,
  error,
  search,
  filter,
  user,
  token,
  onSearchChange,
  onFilterChange,
  onRetry,
  onRefresh,
  onRequireAuth,
}: InventoryViewProps) {
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [adjustTarget, setAdjustTarget] = useState<Product | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Add/Edit Product form state
  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Electrical');
  const [unitPrice, setUnitPrice] = useState('');
  const [costPrice, setCostPrice] = useState('');
  const [stock, setStock] = useState('0');
  const [reorderLevel, setReorderLevel] = useState('10');
  const [saving, setSaving] = useState(false);

  // Stock adjustment form state
  const [delta, setDelta] = useState('10');
  const [reason, setReason] = useState('');

  function openAddModal() {
    if (!token) {
      onRequireAuth();
      return;
    }
    setEditingProduct(null);
    setSku('');
    setName('');
    setCategory('Electrical');
    setUnitPrice('');
    setCostPrice('');
    setStock('0');
    setReorderLevel('10');
    setActionError(null);
    setProductModalOpen(true);
  }

  function openEditModal(item: Product) {
    if (!token) {
      onRequireAuth();
      return;
    }
    setEditingProduct(item);
    setSku(item.sku);
    setName(item.name);
    setCategory(item.category);
    setUnitPrice(String(item.unitPrice));
    setCostPrice(String(item.costPrice));
    setStock(String(item.stock));
    setReorderLevel(String(item.reorderLevel));
    setActionError(null);
    setProductModalOpen(true);
  }

  function openAdjustModal(item: Product) {
    if (!token) {
      onRequireAuth();
      return;
    }
    setAdjustTarget(item);
    setDelta('10');
    setReason('');
    setActionError(null);
  }

  async function handleSaveProduct(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setSaving(true);
    setActionError(null);
    try {
      if (editingProduct) {
        await api.updateProduct(
          editingProduct.id,
          {
            sku,
            name,
            category,
            unitPrice: Number(unitPrice),
            costPrice: Number(costPrice),
            reorderLevel: Number(reorderLevel),
          },
          token,
        );
      } else {
        await api.createProduct(
          {
            sku,
            name,
            category,
            unitPrice: Number(unitPrice),
            costPrice: Number(costPrice),
            stock: Number(stock),
            reorderLevel: Number(reorderLevel),
          },
          token,
        );
      }
      setProductModalOpen(false);
      onRefresh();
    } catch (err) {
      setActionError(err instanceof ApiClientError ? err.message : 'Failed to save product.');
    } finally {
      setSaving(false);
    }
  }

  async function handleAdjustStock(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !adjustTarget) return;
    setSaving(true);
    setActionError(null);
    try {
      await api.adjustStock(
        adjustTarget.id,
        { delta: Number(delta), reason },
        token,
      );
      setAdjustTarget(null);
      onRefresh();
    } catch (err) {
      setActionError(err instanceof ApiClientError ? err.message : 'Failed to adjust stock.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: number) {
    if (!token) {
      onRequireAuth();
      return;
    }
    setActionError(null);
    try {
      await api.deleteProduct(id, token);
      setConfirmDeleteId(null);
      onRefresh();
    } catch (err) {
      setActionError(err instanceof ApiClientError ? err.message : 'Unable to delete product.');
    }
  }

  const filterTabs = [
    { id: 'all', label: 'All' },
    { id: 'in', label: 'In Stock' },
    { id: 'low', label: 'Low Stock' },
    { id: 'out', label: 'Out of Stock' },
  ];

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search SKU, name, category..."
              className="w-64 rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-1">
            {filterTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => onFilterChange(tab.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  filter === tab.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
        >
          <PackagePlus className="h-4 w-4" />
          Add Product
        </button>
      </div>

      {actionError && !productModalOpen && !adjustTarget && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
          {actionError}
        </div>
      )}

      {/* Table Container */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        {loading && products.length === 0 ? (
          <div className="divide-y divide-slate-100 p-4">
            {[0, 1, 2, 3, 4].map((i) => (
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
        ) : products.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-slate-700">No inventory items match your filter.</p>
            <p className="mt-1 text-xs text-slate-500">
              Try clearing your search or add a new SKU to the catalog.
            </p>
            <button
              type="button"
              onClick={openAddModal}
              className="mt-4 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
            >
              Add First Product
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="px-5 py-3">SKU</th>
                  <th className="px-4 py-3">Product & Category</th>
                  <th className="px-4 py-3 text-right">Cost</th>
                  <th className="px-4 py-3 text-right">Unit Price</th>
                  <th className="px-4 py-3 text-right">Margin</th>
                  <th className="px-4 py-3 text-right">Stock</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((item) => {
                  const marginPct =
                    item.unitPrice > 0
                      ? Math.round(((item.unitPrice - item.costPrice) / item.unitPrice) * 100)
                      : 0;
                  const statusLabel =
                    item.stock === 0
                      ? 'Out of Stock'
                      : item.stock <= item.reorderLevel
                        ? 'Low Stock'
                        : 'In Stock';
                  const statusClass =
                    item.stock === 0
                      ? 'text-red-700'
                      : item.stock <= item.reorderLevel
                        ? 'text-amber-700'
                        : 'text-emerald-700';

                  return (
                    <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-5 py-3 font-mono text-xs font-medium text-slate-700 whitespace-nowrap">
                        {item.sku}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-900">{item.name}</div>
                        <div className="text-xs text-slate-500">
                          {item.category} · Reorder at {item.reorderLevel}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {formatMoney(item.costPrice)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs font-medium text-slate-900 tabular-nums whitespace-nowrap">
                        {formatMoney(item.unitPrice)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {marginPct}%
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                        {item.stock}
                      </td>
                      <td className={`px-4 py-3 text-xs font-medium whitespace-nowrap ${statusClass}`}>
                        {statusLabel}
                      </td>
                      <td className="px-5 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openAdjustModal(item)}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            title="Adjust stock"
                          >
                            <SlidersHorizontal className="h-3.5 w-3.5" />
                            Stock
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            className="rounded-md border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                            aria-label={`Edit ${item.name}`}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          {user?.role === 'admin' && (
                            confirmDeleteId === item.id ? (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleDelete(item.id)}
                                  className="rounded-md bg-red-700 px-2 py-1 text-xs font-medium text-white hover:bg-red-800"
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="rounded-md border border-slate-200 px-2 py-1 text-xs text-slate-600 hover:bg-slate-50"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(item.id)}
                                className="rounded-md border border-slate-200 bg-white p-1.5 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                                aria-label={`Delete ${item.name}`}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Product Modal */}
      {productModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-lg">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h3 className="text-base font-semibold text-slate-900">
                {editingProduct ? `Edit ${editingProduct.sku}` : 'Add Catalog Product'}
              </h3>
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSaveProduct} className="space-y-4 px-6 py-5">
              {actionError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
                  {actionError}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-700">SKU Code</label>
                  <input
                    type="text"
                    required
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    placeholder="EL-410"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-blue-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-700">Category</label>
                  <input
                    type="text"
                    required
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="Electrical"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700">Product Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Industrial Surge Protector 8-Way"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-700">Cost ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={costPrice}
                    onChange={(e) => setCostPrice(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-blue-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-700">Unit Price ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={unitPrice}
                    onChange={(e) => setUnitPrice(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-blue-700 focus:outline-none"
                  />
                </div>
                {!editingProduct && (
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-700">Initial Stock</label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      required
                      value={stock}
                      onChange={(e) => setStock(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-blue-700 focus:outline-none"
                    />
                  </div>
                )}
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-700">Reorder At</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={reorderLevel}
                    onChange={(e) => setReorderLevel(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-blue-700 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setProductModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editingProduct ? 'Save Changes' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Stock Adjustment Modal */}
      {adjustTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-lg">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h3 className="text-base font-semibold text-slate-900">
                Adjust Stock · {adjustTarget.sku}
              </h3>
              <button
                type="button"
                onClick={() => setAdjustTarget(null)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleAdjustStock} className="space-y-4 px-6 py-5">
              {actionError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
                  {actionError}
                </div>
              )}

              <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
                <div className="font-medium text-slate-900">{adjustTarget.name}</div>
                <div className="mt-1 text-xs text-slate-600 tabular-nums">
                  Current stock: <span className="font-mono font-semibold">{adjustTarget.stock}</span>{' '}
                  <span aria-hidden="true">→</span> Projected:{' '}
                  <span className="font-mono font-semibold">
                    {adjustTarget.stock + (Number.isFinite(Number(delta)) ? Number(delta) : 0)}
                  </span>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700">
                  Quantity Change (use negative for shrinkage/damage)
                </label>
                <input
                  type="number"
                  step="1"
                  required
                  value={delta}
                  onChange={(e) => setDelta(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-blue-700 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700">Audit Reason</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. Supplier restock PO-882 or Damaged in transit"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setAdjustTarget(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
                >
                  {saving ? 'Updating...' : 'Apply Adjustment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
