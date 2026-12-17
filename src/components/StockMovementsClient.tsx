"use client";

import React, { useCallback, useEffect, useState } from "react";
import { formatQuantity } from "@/lib/money";
import { formatTempleDateTime } from "@/lib/datetime";
import { StatusChip } from "./StatusChip";

interface MovementRow {
  id: string;
  movementType: string;
  quantity: string;
  movementDate: string;
  reason: string | null;
  reference: string | null;
  stockItem: { id: string; name: string; unit: string };
  createdBy: { id: string; name: string };
}

export function StockMovementsClient({
  stockItems,
}: {
  stockItems: Array<{ id: string; name: string }>;
}) {
  const [stockItemId, setStockItemId] = useState("");
  const [movementType, setMovementType] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [rows, setRows] = useState<MovementRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (stockItemId) qs.set("stockItemId", stockItemId);
      if (movementType) qs.set("movementType", movementType);
      if (from) qs.set("from", from);
      if (to) qs.set("to", to);

      const res = await fetch(`/api/stock-movements?${qs.toString()}`);
      const json = await res.json();
      if (res.ok && json.ok) {
        setRows(json.data);
      }
    } finally {
      setLoading(false);
    }
  }, [stockItemId, movementType, from, to]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">Stock Movement Ledger</h1>
        <p className="text-sm text-stone-600">
          Complete immutable audit trail of all Pujai stock received, used, and adjusted.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#e7dfd1] bg-white p-4 sm:grid-cols-4">
        <select
          value={stockItemId}
          onChange={(e) => setStockItemId(e.target.value)}
          className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
        >
          <option value="">All Stock Items</option>
          {stockItems.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>

        <select
          value={movementType}
          onChange={(e) => setMovementType(e.target.value)}
          className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
        >
          <option value="">All Movement Types</option>
          <option value="RECEIVED">Stock Received</option>
          <option value="USED">Used for Pujai</option>
          <option value="ADJUSTMENT_IN">Adjustment (+)</option>
          <option value="ADJUSTMENT_OUT">Adjustment (-)</option>
        </select>

        <input
          type="date"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
          className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
        />
        <input
          type="date"
          value={to}
          onChange={(e) => setTo(e.target.value)}
          className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
        />
      </div>

      <div className="overflow-hidden rounded-xl border border-[#e7dfd1] bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-stone-200 text-sm">
            <thead className="bg-[#faf7f2] text-left text-xs font-semibold text-stone-600 uppercase">
              <tr>
                <th className="px-4 py-3">Date & Time</th>
                <th className="px-4 py-3">Item</th>
                <th className="px-4 py-3">Movement</th>
                <th className="px-4 py-3 text-right">Quantity</th>
                <th className="px-4 py-3">Recorded By</th>
                <th className="px-4 py-3">Reason / Reference</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-stone-500">
                    Loading movements...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-stone-500">
                    No stock movements found.
                  </td>
                </tr>
              ) : (
                rows.map((m) => (
                  <tr key={m.id}>
                    <td className="px-4 py-3 text-stone-600">
                      {formatTempleDateTime(m.movementDate)}
                    </td>
                    <td className="px-4 py-3 font-semibold text-stone-900">{m.stockItem.name}</td>
                    <td className="px-4 py-3">
                      <StatusChip status={m.movementType} />
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-stone-900">
                      {formatQuantity(m.quantity)} {m.stockItem.unit}
                    </td>
                    <td className="px-4 py-3 text-stone-700">{m.createdBy.name}</td>
                    <td className="px-4 py-3 text-stone-600">
                      {m.reason || "-"}
                      {m.reference ? ` (Ref: ${m.reference})` : ""}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
