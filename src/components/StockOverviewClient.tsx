"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Plus, ArrowLeftRight, AlertTriangle } from "lucide-react";
import { formatQuantity } from "@/lib/money";
import { formatDateInputValue } from "@/lib/datetime";
import { StatusChip } from "./StatusChip";

interface StockItemRow {
  id: string;
  name: string;
  tamilName: string | null;
  category: string;
  unit: string;
  currentQuantity: string;
  minimumQuantity: string;
  description: string | null;
  isActive: boolean;
  isLowStock: boolean;
}

export function StockOverviewClient({
  canManage,
  canRecordMovement,
}: {
  canManage: boolean;
  canRecordMovement: boolean;
}) {
  const [items, setItems] = useState<StockItemRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [lowOnly, setLowOnly] = useState(false);

  const [showAddItem, setShowAddItem] = useState(false);
  const [newItem, setNewItem] = useState({
    name: "",
    tamilName: "",
    category: "Pujai Consumables",
    unit: "packet",
    initialQuantity: "0",
    minimumQuantity: "5",
    description: "",
  });

  const [movementTarget, setMovementTarget] = useState<StockItemRow | null>(null);
  const [movementForm, setMovementForm] = useState({
    movementType: "RECEIVED" as "RECEIVED" | "USED" | "ADJUSTMENT_IN" | "ADJUSTMENT_OUT",
    quantity: "",
    movementDate: formatDateInputValue(new Date()),
    reason: "",
    reference: "",
  });
  const [saving, setSaving] = useState(false);

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = lowOnly ? "?lowOnly=1" : "";
      const res = await fetch(`/api/stock-items${qs}`);
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || "Unable to load stock items.");
      setItems(json.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load stock items.");
    } finally {
      setLoading(false);
    }
  }, [lowOnly]);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const handleCreateItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/stock-items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newItem),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || "Could not create stock item.");
      setShowAddItem(false);
      setNewItem({
        name: "",
        tamilName: "",
        category: "Pujai Consumables",
        unit: "packet",
        initialQuantity: "0",
        minimumQuantity: "5",
        description: "",
      });
      setMessage("Pujai stock item added.");
      await loadItems();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not add stock item.");
    } finally {
      setSaving(false);
    }
  };

  const handleRecordMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!movementTarget) return;
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/stock-movements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          stockItemId: movementTarget.id,
          ...movementForm,
          movementDate: new Date().toISOString(),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || "Could not record movement.");
      setMovementTarget(null);
      setMovementForm({
        movementType: "RECEIVED",
        quantity: "",
        movementDate: formatDateInputValue(new Date()),
        reason: "",
        reference: "",
      });
      setMessage(
        `Stock movement recorded. New balance for ${json.data.stockItem.name}: ${formatQuantity(
          json.data.stockItem.currentQuantity
        )} ${json.data.stockItem.unit}.`
      );
      await loadItems();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not record stock movement.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Pujai & Temple Stock</h1>
          <p className="text-sm text-stone-600">
            Monitor camphor, incense, lamp oil, flowers, and consumables through controlled stock movements.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/stock/movements"
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50"
          >
            <ArrowLeftRight className="h-4 w-4" />
            <span>Movement History</span>
          </Link>
          {canManage && (
            <button
              type="button"
              onClick={() => setShowAddItem(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-700 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-800"
            >
              <Plus className="h-4 w-4" />
              <span>Add Stock Item</span>
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between rounded-xl border border-[#e7dfd1] bg-white px-4 py-3">
        <label className="flex items-center gap-2 text-sm font-medium text-stone-700">
          <input
            type="checkbox"
            checked={lowOnly}
            onChange={(e) => setLowOnly(e.target.checked)}
            className="h-4 w-4 accent-amber-700"
          />
          <span>Show low-stock items only</span>
        </label>
        <Link href="/stock/alerts" className="text-xs font-semibold text-amber-800 hover:underline">
          View Low-Stock Alerts →
        </Link>
      </div>

      {message && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
          {message}
        </div>
      )}
      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-[#e7dfd1] bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-stone-200 text-sm">
            <thead className="bg-[#faf7f2] text-left text-xs font-semibold text-stone-600 uppercase">
              <tr>
                <th className="px-4 py-3">Item</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3 text-right">Available Qty</th>
                <th className="px-4 py-3 text-right">Minimum Threshold</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-stone-500">
                    Loading Pujai stock...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-stone-500">
                    No stock items found.
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id} className="hover:bg-stone-50/70">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-stone-900">{item.name}</p>
                      {item.tamilName && <p className="text-xs text-stone-500">{item.tamilName}</p>}
                    </td>
                    <td className="px-4 py-3 text-stone-600">{item.category}</td>
                    <td className="px-4 py-3 text-right font-bold text-stone-900">
                      {formatQuantity(item.currentQuantity)} {item.unit}
                    </td>
                    <td className="px-4 py-3 text-right text-stone-600">
                      {formatQuantity(item.minimumQuantity)} {item.unit}
                    </td>
                    <td className="px-4 py-3">
                      <StatusChip status={item.isLowStock ? "LOW" : "OK"} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      {canRecordMovement && item.isActive && (
                        <button
                          type="button"
                          onClick={() => {
                            setMovementTarget(item);
                            setError(null);
                          }}
                          className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                        >
                          Record Movement
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Stock Item Modal */}
      {showAddItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/50 p-4">
          <form
            onSubmit={handleCreateItem}
            className="w-full max-w-md space-y-4 rounded-2xl border border-[#e7dfd1] bg-white p-6 shadow-xl"
          >
            <h3 className="text-lg font-bold text-stone-900">Add Pujai Stock Item</h3>
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-700">Item Name *</label>
              <input
                type="text"
                required
                value={newItem.name}
                onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                placeholder="e.g., Vibhuti (Sacred Ash)"
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-700">
                Tamil Name (Optional)
              </label>
              <input
                type="text"
                value={newItem.tamilName}
                onChange={(e) => setNewItem({ ...newItem, tamilName: e.target.value })}
                placeholder="e.g., விபூதி"
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-700">Category *</label>
                <input
                  type="text"
                  required
                  value={newItem.category}
                  onChange={(e) => setNewItem({ ...newItem, category: e.target.value })}
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-700">Unit *</label>
                <input
                  type="text"
                  required
                  value={newItem.unit}
                  onChange={(e) => setNewItem({ ...newItem, unit: e.target.value })}
                  placeholder="packet / litre / kg"
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-700">
                  Opening Quantity
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  required
                  value={newItem.initialQuantity}
                  onChange={(e) => setNewItem({ ...newItem, initialQuantity: e.target.value })}
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-700">
                  Minimum Threshold *
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  required
                  value={newItem.minimumQuantity}
                  onChange={(e) => setNewItem({ ...newItem, minimumQuantity: e.target.value })}
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddItem(false)}
                className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-amber-700 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-800 disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Item"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Record Movement Modal */}
      {movementTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/50 p-4">
          <form
            onSubmit={handleRecordMovement}
            className="w-full max-w-md space-y-4 rounded-2xl border border-[#e7dfd1] bg-white p-6 shadow-xl"
          >
            <div>
              <h3 className="text-lg font-bold text-stone-900">Record Stock Movement</h3>
              <p className="text-xs text-stone-600">
                {movementTarget.name} · Current:{" "}
                {formatQuantity(movementTarget.currentQuantity)} {movementTarget.unit}
              </p>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-700">
                Movement Type *
              </label>
              <select
                value={movementForm.movementType}
                onChange={(e) =>
                  setMovementForm({
                    ...movementForm,
                    movementType: e.target.value as typeof movementForm.movementType,
                  })
                }
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
              >
                <option value="RECEIVED">Stock Received (+)</option>
                <option value="USED">Stock Used for Pujai (-)</option>
                <option value="ADJUSTMENT_IN">Stock Adjustment In (+)</option>
                <option value="ADJUSTMENT_OUT">Stock Adjustment Out (-)</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-700">
                Quantity ({movementTarget.unit}) *
              </label>
              <input
                type="text"
                inputMode="decimal"
                required
                value={movementForm.quantity}
                onChange={(e) => setMovementForm({ ...movementForm, quantity: e.target.value })}
                placeholder="e.g., 5"
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-700">Reason / Note</label>
              <input
                type="text"
                value={movementForm.reason}
                onChange={(e) => setMovementForm({ ...movementForm, reason: e.target.value })}
                placeholder="e.g., Friday evening Abishegam or supplier delivery"
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-700">
                Supplier / Reference (Optional)
              </label>
              <input
                type="text"
                value={movementForm.reference}
                onChange={(e) => setMovementForm({ ...movementForm, reference: e.target.value })}
                placeholder="e.g., Bill #412"
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setMovementTarget(null)}
                className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-amber-700 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-800 disabled:opacity-50"
              >
                {saving ? "Recording..." : "Save Movement"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
