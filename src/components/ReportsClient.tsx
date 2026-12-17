"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Download } from "lucide-react";
import { formatMoney, formatQuantity } from "@/lib/money";
import { formatTempleDate } from "@/lib/datetime";
import { StatusChip } from "./StatusChip";

interface CollectionReportData {
  canSeeFinancials: boolean;
  summary: {
    issuedCount: number;
    voidedCount: number;
    totalIssuedAmount: string | null;
    paidAmount: string | null;
    pendingAmount: string | null;
  };
  byCategory: Array<{ category: string; count: number; total: string | null }>;
  byPaymentMethod: Array<{ method: string; count: number; total: string | null }>;
  register: Array<{
    id: string;
    receiptNumber: string | null;
    donorName: string;
    paymentDate: string;
    categoryName: string;
    purpose: string;
    paymentMethod: string;
    paymentStatus: string;
    documentStatus: string;
    amount: string | null;
    currencyCode: string;
    voidReason: string | null;
  }>;
}

interface StockReportData {
  items: Array<{
    id: string;
    name: string;
    category: string;
    unit: string;
    currentQuantity: string;
    minimumQuantity: string;
    isLowStock: boolean;
  }>;
}

export function ReportsClient({
  canExport,
  currencyCode,
}: {
  canExport: boolean;
  currencyCode: string;
}) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [collections, setCollections] = useState<CollectionReportData | null>(null);
  const [stock, setStock] = useState<StockReportData | null>(null);
  const [loading, setLoading] = useState(true);

  const loadReports = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (from) qs.set("from", from);
      if (to) qs.set("to", to);
      const [cRes, sRes] = await Promise.all([
        fetch(`/api/reports/collections?${qs.toString()}`),
        fetch("/api/reports/stock"),
      ]);
      const [cJson, sJson] = await Promise.all([cRes.json(), sRes.json()]);
      if (cRes.ok && cJson.ok) setCollections(cJson.data);
      if (sRes.ok && sJson.ok) setStock(sJson.data);
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const exportQuery = new URLSearchParams({ format: "csv" });
  if (from) exportQuery.set("from", from);
  if (to) exportQuery.set("to", to);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Temple Reports</h1>
          <p className="text-sm text-stone-600">
            Permission-controlled collection summaries, receipt register, voided receipts, and stock reports.
          </p>
        </div>

        {canExport && (
          <div className="flex flex-wrap gap-2">
            <a
              href={`/api/reports/collections?${exportQuery.toString()}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-50"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export Collections CSV</span>
            </a>
            <a
              href="/api/reports/stock?format=csv&type=balance"
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-50"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export Stock Balance CSV</span>
            </a>
            <a
              href="/api/reports/stock?format=csv&type=movements"
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-50"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export Movements CSV</span>
            </a>
          </div>
        )}
      </div>

      {/* Date Filter */}
      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-[#e7dfd1] bg-white p-4">
        <div>
          <label className="mb-1 block text-xs font-medium text-stone-600">From Payment Date</label>
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-stone-600">To Payment Date</label>
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
          />
        </div>
        <button
          type="button"
          onClick={() => {
            setFrom("");
            setTo("");
          }}
          className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-50"
        >
          Reset Dates
        </button>
      </div>

      {loading ? (
        <div className="rounded-xl border border-[#e7dfd1] bg-white p-8 text-center text-sm text-stone-500">
          Generating reports...
        </div>
      ) : (
        <>
          {collections && (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                <div className="rounded-xl border border-[#e7dfd1] bg-white p-4">
                  <p className="text-xs text-stone-500">Issued Receipts</p>
                  <p className="mt-1 text-xl font-bold text-stone-900">
                    {collections.summary.issuedCount}
                  </p>
                </div>
                <div className="rounded-xl border border-[#e7dfd1] bg-white p-4">
                  <p className="text-xs text-stone-500">Voided Receipts</p>
                  <p className="mt-1 text-xl font-bold text-red-700">
                    {collections.summary.voidedCount}
                  </p>
                </div>
                {collections.canSeeFinancials && collections.summary.totalIssuedAmount !== null && (
                  <>
                    <div className="rounded-xl border border-[#e7dfd1] bg-white p-4">
                      <p className="text-xs text-stone-500">Total Issued Collection</p>
                      <p className="mt-1 text-xl font-bold text-amber-900">
                        {formatMoney(collections.summary.totalIssuedAmount, currencyCode)}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#e7dfd1] bg-white p-4">
                      <p className="text-xs text-stone-500">Paid / Pending</p>
                      <p className="mt-1 text-sm font-bold text-emerald-700">
                        Paid: {formatMoney(collections.summary.paidAmount ?? "0", currencyCode)}
                      </p>
                      <p className="text-xs text-stone-600">
                        Pending: {formatMoney(collections.summary.pendingAmount ?? "0", currencyCode)}
                      </p>
                    </div>
                  </>
                )}
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="rounded-xl border border-[#e7dfd1] bg-white p-5">
                  <h2 className="mb-3 text-base font-bold text-stone-900">
                    Collections by Category
                  </h2>
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-stone-200 text-left text-xs text-stone-500 uppercase">
                        <th className="py-2">Category</th>
                        <th className="py-2 text-right">Receipts</th>
                        {collections.canSeeFinancials && <th className="py-2 text-right">Total</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {collections.byCategory.map((c) => (
                        <tr key={c.category}>
                          <td className="py-2 font-medium text-stone-800">{c.category}</td>
                          <td className="py-2 text-right">{c.count}</td>
                          {collections.canSeeFinancials && (
                            <td className="py-2 text-right font-semibold">
                              {formatMoney(c.total ?? "0", currencyCode)}
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="rounded-xl border border-[#e7dfd1] bg-white p-5">
                  <h2 className="mb-3 text-base font-bold text-stone-900">
                    Collections by Payment Method
                  </h2>
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-stone-200 text-left text-xs text-stone-500 uppercase">
                        <th className="py-2">Method</th>
                        <th className="py-2 text-right">Receipts</th>
                        {collections.canSeeFinancials && <th className="py-2 text-right">Total</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {collections.byPaymentMethod.map((m) => (
                        <tr key={m.method}>
                          <td className="py-2 font-medium text-stone-800">{m.method}</td>
                          <td className="py-2 text-right">{m.count}</td>
                          {collections.canSeeFinancials && (
                            <td className="py-2 text-right font-semibold">
                              {formatMoney(m.total ?? "0", currencyCode)}
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="overflow-hidden rounded-xl border border-[#e7dfd1] bg-white">
                <div className="border-b border-stone-200 px-5 py-3">
                  <h2 className="text-base font-bold text-stone-900">Receipt Register</h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-stone-200 text-sm">
                    <thead className="bg-[#faf7f2] text-left text-xs text-stone-500 uppercase">
                      <tr>
                        <th className="px-4 py-2.5">Receipt #</th>
                        <th className="px-4 py-2.5">Date</th>
                        <th className="px-4 py-2.5">Donor</th>
                        <th className="px-4 py-2.5">Category</th>
                        <th className="px-4 py-2.5">Status</th>
                        {collections.canSeeFinancials && (
                          <th className="px-4 py-2.5 text-right">Amount</th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {collections.register.map((r) => (
                        <tr key={r.id}>
                          <td className="px-4 py-2.5 font-semibold">
                            {r.receiptNumber || "DRAFT"}
                          </td>
                          <td className="px-4 py-2.5 text-stone-600">
                            {formatTempleDate(r.paymentDate)}
                          </td>
                          <td className="px-4 py-2.5">{r.donorName}</td>
                          <td className="px-4 py-2.5 text-stone-600">{r.categoryName}</td>
                          <td className="px-4 py-2.5">
                            <div className="flex gap-1">
                              <StatusChip status={r.documentStatus} />
                              <StatusChip status={r.paymentStatus} />
                            </div>
                          </td>
                          {collections.canSeeFinancials && (
                            <td className="px-4 py-2.5 text-right font-semibold">
                              {r.amount ? formatMoney(r.amount, r.currencyCode) : "-"}
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {stock && (
            <div className="overflow-hidden rounded-xl border border-[#e7dfd1] bg-white">
              <div className="border-b border-stone-200 px-5 py-3">
                <h2 className="text-base font-bold text-stone-900">Current Pujai Stock Balance</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-stone-200 text-sm">
                  <thead className="bg-[#faf7f2] text-left text-xs text-stone-500 uppercase">
                    <tr>
                      <th className="px-4 py-2.5">Item</th>
                      <th className="px-4 py-2.5">Category</th>
                      <th className="px-4 py-2.5 text-right">Available</th>
                      <th className="px-4 py-2.5 text-right">Minimum</th>
                      <th className="px-4 py-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {stock.items.map((item) => (
                      <tr key={item.id}>
                        <td className="px-4 py-2.5 font-semibold">{item.name}</td>
                        <td className="px-4 py-2.5 text-stone-600">{item.category}</td>
                        <td className="px-4 py-2.5 text-right font-bold">
                          {formatQuantity(item.currentQuantity)} {item.unit}
                        </td>
                        <td className="px-4 py-2.5 text-right text-stone-600">
                          {formatQuantity(item.minimumQuantity)} {item.unit}
                        </td>
                        <td className="px-4 py-2.5">
                          <StatusChip status={item.isLowStock ? "LOW" : "OK"} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
