"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { FilePlus2, Search, Eye, FileDown } from "lucide-react";
import { formatMoney } from "@/lib/money";
import { formatTempleDate } from "@/lib/datetime";
import { StatusChip } from "./StatusChip";

interface ReceiptRow {
  id: string;
  receiptNumber: string | null;
  donorName: string;
  amount: string;
  currencyCode: string;
  paymentDate: string;
  purpose: string;
  paymentMethod: string;
  paymentStatus: string;
  documentStatus: string;
  category: { id: string; name: string };
}

export function ReceiptsListClient({
  categories,
  canCreate,
  canViewPdf,
}: {
  categories: Array<{ id: string; name: string }>;
  canCreate: boolean;
  canViewPdf: boolean;
}) {
  const [q, setQ] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [documentStatus, setDocumentStatus] = useState("");
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<ReceiptRow[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchReceipts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ page: String(page), pageSize: "20" });
      if (q.trim()) qs.set("q", q.trim());
      if (from) qs.set("from", from);
      if (to) qs.set("to", to);
      if (categoryId) qs.set("categoryId", categoryId);
      if (paymentMethod) qs.set("paymentMethod", paymentMethod);
      if (paymentStatus) qs.set("paymentStatus", paymentStatus);
      if (documentStatus) qs.set("documentStatus", documentStatus);

      const res = await fetch(`/api/receipts?${qs.toString()}`);
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Unable to fetch receipts.");
      }
      setItems(json.data.items);
      setTotal(json.data.total);
      setTotalPages(json.data.totalPages);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load receipts.");
    } finally {
      setLoading(false);
    }
  }, [page, q, from, to, categoryId, paymentMethod, paymentStatus, documentStatus]);

  useEffect(() => {
    fetchReceipts();
  }, [fetchReceipts]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Kovil Receipts</h1>
          <p className="text-sm text-stone-600">
            Search, filter, inspect, and download official temple receipts ({total} records).
          </p>
        </div>
        {canCreate && (
          <Link
            href="/receipts/new"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-amber-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-amber-800"
          >
            <FilePlus2 className="h-4 w-4" />
            <span>Create Receipt</span>
          </Link>
        )}
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#e7dfd1] bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-stone-400" />
          <input
            type="text"
            value={q}
            onChange={(e) => {
              setPage(1);
              setQ(e.target.value);
            }}
            placeholder="Search receipt #, donor name, purpose, or reference..."
            className="w-full rounded-lg border border-stone-300 py-2 pr-3 pl-9 text-sm"
          />
        </div>

        <select
          value={categoryId}
          onChange={(e) => {
            setPage(1);
            setCategoryId(e.target.value);
          }}
          className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          value={documentStatus}
          onChange={(e) => {
            setPage(1);
            setDocumentStatus(e.target.value);
          }}
          className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
        >
          <option value="">All Document Statuses</option>
          <option value="DRAFT">Draft</option>
          <option value="ISSUED">Issued</option>
          <option value="VOID">Void</option>
        </select>

        <select
          value={paymentStatus}
          onChange={(e) => {
            setPage(1);
            setPaymentStatus(e.target.value);
          }}
          className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
        >
          <option value="">All Payment Statuses</option>
          <option value="PENDING">Pending</option>
          <option value="PAID">Paid</option>
          <option value="REFUNDED">Refunded</option>
        </select>

        <select
          value={paymentMethod}
          onChange={(e) => {
            setPage(1);
            setPaymentMethod(e.target.value);
          }}
          className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
        >
          <option value="">All Payment Methods</option>
          <option value="CASH">Cash</option>
          <option value="BANK_TRANSFER">Bank Transfer</option>
          <option value="CHEQUE">Cheque</option>
          <option value="OTHER">Other</option>
        </select>

        <input
          type="date"
          value={from}
          onChange={(e) => {
            setPage(1);
            setFrom(e.target.value);
          }}
          aria-label="From payment date"
          className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
        />
        <input
          type="date"
          value={to}
          onChange={(e) => {
            setPage(1);
            setTo(e.target.value);
          }}
          aria-label="To payment date"
          className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
        />
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-[#e7dfd1] bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-stone-200 text-sm">
            <thead className="bg-[#faf7f2] text-left text-xs font-semibold text-stone-600 uppercase">
              <tr>
                <th className="px-4 py-3">Receipt #</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Donor / Payer</th>
                <th className="px-4 py-3">Purpose</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Document</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-stone-500">
                    Loading receipts...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-stone-500">
                    No receipts match the current filters.
                  </td>
                </tr>
              ) : (
                items.map((r) => (
                  <tr key={r.id} className="hover:bg-stone-50/70">
                    <td className="px-4 py-3 font-semibold text-stone-900">
                      {r.receiptNumber || <span className="text-stone-400">Draft</span>}
                    </td>
                    <td className="px-4 py-3 text-stone-600">{formatTempleDate(r.paymentDate)}</td>
                    <td className="px-4 py-3 font-medium text-stone-900">{r.donorName}</td>
                    <td className="max-w-xs truncate px-4 py-3 text-stone-600">
                      <span className="block truncate">{r.purpose}</span>
                      <span className="text-xs text-stone-400">{r.category.name}</span>
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-stone-900">
                      {formatMoney(r.amount, r.currencyCode)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusChip status={r.paymentStatus} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusChip status={r.documentStatus} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          href={`/receipts/${r.id}`}
                          className="inline-flex items-center gap-1 rounded-md border border-stone-300 px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-50"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>View</span>
                        </Link>
                        {canViewPdf && r.documentStatus !== "DRAFT" && (
                          <a
                            href={`/api/receipts/${r.id}/pdf`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-900 hover:bg-amber-100"
                          >
                            <FileDown className="h-3.5 w-3.5" />
                            <span>PDF</span>
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-stone-200 px-4 py-3 text-xs text-stone-600">
          <span>
            Page {page} of {totalPages}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded border border-stone-300 px-3 py-1 font-medium disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded border border-stone-300 px-3 py-1 font-medium disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
