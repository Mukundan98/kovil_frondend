"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { BellRing, FilePlus2, Package, ReceiptText, RefreshCw } from "lucide-react";
import { formatMoney, formatQuantity } from "@/lib/money";
import { formatTempleDate, formatTempleDateTime } from "@/lib/datetime";
import { StatusChip } from "./StatusChip";

interface DashboardPayload {
  canSeeFinancials: boolean;
  canSeeReceipts: boolean;
  canSeeStock: boolean;
  canSeeAlerts: boolean;
  summary: {
    receiptsIssuedCount: number | null;
    totalCollections: string | null;
    paidAmount: string | null;
    pendingAmount: string | null;
    lowStockCount: number | null;
    activeAlertCount: number | null;
  };
  recentReceipts: Array<{
    id: string;
    receiptNumber: string | null;
    donorName: string;
    amount: string | null;
    currencyCode: string;
    paymentDate: string;
    paymentStatus: string;
    documentStatus: string;
    categoryName: string;
  }>;
  recentMovements: Array<{
    id: string;
    stockItemName: string;
    unit: string;
    movementType: string;
    quantity: string;
    movementDate: string;
    actorName: string;
  }>;
  activeAlerts: Array<{
    id: string;
    status: string;
    createdAt: string;
    stockItemName: string;
    unit: string;
    currentQuantity: string;
    minimumQuantity: string;
  }>;
}

export function DashboardClient({
  categories,
  currencyCode,
  canCreateReceipt,
  permissionDeniedBanner,
}: {
  categories: Array<{ id: string; name: string }>;
  currencyCode: string;
  canCreateReceipt: boolean;
  permissionDeniedBanner?: boolean;
}) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams();
      if (from) qs.set("from", from);
      if (to) qs.set("to", to);
      if (categoryId) qs.set("categoryId", categoryId);
      const res = await fetch(`/api/dashboard?${qs.toString()}`);
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Unable to load dashboard.");
      }
      setData(json.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard.");
    } finally {
      setLoading(false);
    }
  }, [from, to, categoryId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Temple Dashboard</h1>
          <p className="text-sm text-stone-600">
            Overview of Kovil collections, receipts, and Pujai consumable stock.
          </p>
        </div>
        {canCreateReceipt && (
          <Link
            href="/receipts/new"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-amber-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-800"
          >
            <FilePlus2 className="h-4 w-4" />
            <span>Issue Receipt</span>
          </Link>
        )}
      </div>

      {permissionDeniedBanner && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          You do not have permission to open that section. Showing your permitted dashboard instead.
        </div>
      )}

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#e7dfd1] bg-white p-4 sm:grid-cols-4">
        <div>
          <label className="mb-1 block text-xs font-medium text-stone-600">From Date</label>
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-stone-600">To Date</label>
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-stone-600">Receipt Category</label>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-end gap-2">
          <button
            type="button"
            onClick={() => {
              setFrom("");
              setTo("");
              setCategoryId("");
            }}
            className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-50"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={loadData}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 px-3 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </div>
      )}

      {loading && !data ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-28 animate-pulse rounded-xl border border-[#e7dfd1] bg-white p-5" />
          ))}
        </div>
      ) : data ? (
        <>
          {/* Summary cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {data.canSeeFinancials && data.summary.totalCollections !== null && (
              <div className="rounded-xl border border-[#e7dfd1] bg-white p-5 shadow-xs">
                <p className="text-xs font-semibold tracking-wide text-stone-500 uppercase">
                  Total Collections (Issued)
                </p>
                <p className="mt-2 text-2xl font-bold text-stone-900">
                  {formatMoney(data.summary.totalCollections, currencyCode)}
                </p>
                <p className="mt-1 text-xs text-stone-500">
                  Paid: {formatMoney(data.summary.paidAmount ?? "0", currencyCode)} · Pending:{" "}
                  {formatMoney(data.summary.pendingAmount ?? "0", currencyCode)}
                </p>
              </div>
            )}

            {data.canSeeReceipts && (
              <div className="rounded-xl border border-[#e7dfd1] bg-white p-5 shadow-xs">
                <p className="text-xs font-semibold tracking-wide text-stone-500 uppercase">
                  Receipts Issued
                </p>
                <p className="mt-2 text-2xl font-bold text-stone-900">
                  {data.summary.receiptsIssuedCount ?? 0}
                </p>
                <p className="mt-1 text-xs text-stone-500">Official numbered temple receipts</p>
              </div>
            )}

            {data.canSeeStock && (
              <div className="rounded-xl border border-[#e7dfd1] bg-white p-5 shadow-xs">
                <p className="text-xs font-semibold tracking-wide text-stone-500 uppercase">
                  Low-Stock Items
                </p>
                <p className="mt-2 text-2xl font-bold text-amber-800">
                  {data.summary.lowStockCount ?? 0}
                </p>
                <p className="mt-1 text-xs text-stone-500">At or below minimum threshold</p>
              </div>
            )}

            {data.canSeeAlerts && (
              <div className="rounded-xl border border-[#e7dfd1] bg-white p-5 shadow-xs">
                <p className="text-xs font-semibold tracking-wide text-stone-500 uppercase">
                  Outstanding Alerts
                </p>
                <p className="mt-2 text-2xl font-bold text-red-700">
                  {data.summary.activeAlertCount ?? 0}
                </p>
                <Link
                  href="/stock/alerts"
                  className="mt-1 inline-block text-xs font-medium text-amber-800 hover:underline"
                >
                  Review alerts →
                </Link>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Recent receipts */}
            {data.canSeeReceipts && (
              <div className="rounded-xl border border-[#e7dfd1] bg-white p-5 shadow-xs">
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ReceiptText className="h-4 w-4 text-amber-700" />
                    <h2 className="text-base font-bold text-stone-900">Recent Receipts</h2>
                  </div>
                  <Link href="/receipts" className="text-xs font-semibold text-amber-800 hover:underline">
                    View all
                  </Link>
                </div>

                {data.recentReceipts.length === 0 ? (
                  <p className="py-6 text-center text-sm text-stone-500">No receipts recorded yet.</p>
                ) : (
                  <div className="divide-y divide-stone-100">
                    {data.recentReceipts.map((r) => (
                      <Link
                        key={r.id}
                        href={`/receipts/${r.id}`}
                        className="flex items-center justify-between gap-3 py-2.5 hover:bg-stone-50/70"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-stone-900">
                            {r.receiptNumber || "Draft Receipt"} — {r.donorName}
                          </p>
                          <p className="truncate text-xs text-stone-500">
                            {r.categoryName} · {formatTempleDate(r.paymentDate)}
                          </p>
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-1">
                          {data.canSeeFinancials && r.amount && (
                            <span className="text-sm font-bold text-stone-900">
                              {formatMoney(r.amount, r.currencyCode)}
                            </span>
                          )}
                          <div className="flex gap-1">
                            <StatusChip status={r.documentStatus} />
                            <StatusChip status={r.paymentStatus} />
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Recent stock movements & alerts */}
            <div className="space-y-6">
              {data.canSeeAlerts && (
                <div className="rounded-xl border border-[#e7dfd1] bg-white p-5 shadow-xs">
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <BellRing className="h-4 w-4 text-red-700" />
                      <h2 className="text-base font-bold text-stone-900">Active Low-Stock Alerts</h2>
                    </div>
                    <Link href="/stock/alerts" className="text-xs font-semibold text-amber-800 hover:underline">
                      Manage
                    </Link>
                  </div>
                  {data.activeAlerts.length === 0 ? (
                    <p className="py-4 text-sm text-stone-500">All Pujai stock items are above minimum thresholds.</p>
                  ) : (
                    <div className="divide-y divide-stone-100">
                      {data.activeAlerts.map((a) => (
                        <div key={a.id} className="flex items-center justify-between py-2.5">
                          <div>
                            <p className="text-sm font-semibold text-stone-900">{a.stockItemName}</p>
                            <p className="text-xs text-stone-500">
                              Current: {formatQuantity(a.currentQuantity)} {a.unit} (Min:{" "}
                              {formatQuantity(a.minimumQuantity)} {a.unit})
                            </p>
                          </div>
                          <StatusChip status={a.status} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {data.canSeeStock && (
                <div className="rounded-xl border border-[#e7dfd1] bg-white p-5 shadow-xs">
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Package className="h-4 w-4 text-amber-700" />
                      <h2 className="text-base font-bold text-stone-900">Recent Stock Movements</h2>
                    </div>
                    <Link href="/stock/movements" className="text-xs font-semibold text-amber-800 hover:underline">
                      View history
                    </Link>
                  </div>
                  {data.recentMovements.length === 0 ? (
                    <p className="py-4 text-sm text-stone-500">No stock movements recorded yet.</p>
                  ) : (
                    <div className="divide-y divide-stone-100">
                      {data.recentMovements.map((m) => (
                        <div key={m.id} className="flex items-center justify-between gap-2 py-2.5">
                          <div>
                            <p className="text-sm font-semibold text-stone-900">{m.stockItemName}</p>
                            <p className="text-xs text-stone-500">
                              {m.actorName} · {formatTempleDateTime(m.movementDate)}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-stone-800">
                              {formatQuantity(m.quantity)} {m.unit}
                            </span>
                            <StatusChip status={m.movementType} />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
