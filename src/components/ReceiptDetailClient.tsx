"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  FileDown,
  RefreshCw,
  Ban,
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
} from "lucide-react";
import { amountToWords, formatMoney } from "@/lib/money";
import { formatTempleDate, formatTempleDateTime } from "@/lib/datetime";
import { StatusChip } from "./StatusChip";

export interface ReceiptDetailData {
  id: string;
  receiptNumber: string | null;
  donorName: string;
  donorContact: string | null;
  amount: string;
  currencyCode: string;
  paymentDate: string;
  purpose: string;
  paymentMethod: string;
  paymentReference: string | null;
  notes: string | null;
  paymentStatus: "PENDING" | "PAID" | "REFUNDED";
  documentStatus: "DRAFT" | "ISSUED" | "VOID";
  issuedAt: string | null;
  voidedAt: string | null;
  voidReason: string | null;
  pdfFileKey: string | null;
  pdfVersion: number;
  pdfGeneratedAt: string | null;
  category: { id: string; name: string; tamilName: string | null };
  createdBy: { name: string };
  issuedBy: { name: string } | null;
  voidedBy: { name: string } | null;
  paymentStatusUpdatedBy: { name: string } | null;
  signatorySnapshots: Array<{
    id: string;
    role: string;
    officerNameSnapshot: string;
    snapshotCreatedAt: string;
    previewUrl: string | null;
  }>;
  auditHistory: Array<{
    id: string;
    action: string;
    createdAt: string;
    actor: { name: string } | null;
    beforeData: unknown;
    afterData: unknown;
  }>;
}

export function ReceiptDetailClient({
  receipt: initialReceipt,
  timeZone,
  canViewPdf,
  canUpdatePayment,
  canVoid,
  issuedBanner,
  pdfWarningBanner,
}: {
  receipt: ReceiptDetailData;
  timeZone: string;
  canViewPdf: boolean;
  canUpdatePayment: boolean;
  canVoid: boolean;
  issuedBanner?: boolean;
  pdfWarningBanner?: boolean;
}) {
  const router = useRouter();
  const [receipt, setReceipt] = useState(initialReceipt);
  const [paymentStatus, setPaymentStatus] = useState(initialReceipt.paymentStatus);
  const [paymentRef, setPaymentRef] = useState(initialReceipt.paymentReference ?? "");
  const [voidModalOpen, setVoidModalOpen] = useState(false);
  const [voidReason, setVoidReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reloadDetail = async () => {
    const res = await fetch(`/api/receipts/${receipt.id}`);
    const json = await res.json();
    if (res.ok && json.ok) {
      setReceipt(json.data);
    }
  };

  const handlePaymentUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch(`/api/receipts/${receipt.id}/payment-status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paymentStatus,
          paymentReference: paymentRef.trim() || null,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Failed to update payment status.");
      }
      await reloadDetail();
      setMessage("Payment status updated and PDF refreshed.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update payment status.");
    } finally {
      setBusy(false);
    }
  };

  const handleVoid = async () => {
    if (voidReason.trim().length < 5) {
      setError("Please enter a clear reason (at least 5 characters) to void this receipt.");
      return;
    }
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch(`/api/receipts/${receipt.id}/void`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: voidReason.trim() }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Failed to void receipt.");
      }
      setVoidModalOpen(false);
      await reloadDetail();
      setMessage("Receipt has been marked as VOID and recorded in the audit log.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to void receipt.");
    } finally {
      setBusy(false);
    }
  };

  const words = amountToWords(receipt.amount, receipt.currencyCode);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/receipts"
            className="rounded-lg border border-stone-300 bg-white p-2 text-stone-700 hover:bg-stone-50"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold text-stone-900">
                {receipt.receiptNumber || "Draft Receipt"}
              </h1>
              <StatusChip status={receipt.documentStatus} />
              <StatusChip status={receipt.paymentStatus} />
            </div>
            <p className="text-xs text-stone-500">
              Created by {receipt.createdBy.name}
              {receipt.issuedAt &&
                ` · Issued ${formatTempleDateTime(receipt.issuedAt, timeZone)} by ${
                  receipt.issuedBy?.name ?? "-"
                }`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canViewPdf && receipt.documentStatus !== "DRAFT" && (
            <>
              <a
                href={`/api/receipts/${receipt.id}/pdf`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-700 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-800"
              >
                <FileDown className="h-4 w-4" />
                <span>View PDF</span>
              </a>
              <a
                href={`/api/receipts/${receipt.id}/pdf?download=1`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50"
              >
                <span>Download</span>
              </a>
              <a
                href={`/api/receipts/${receipt.id}/pdf?regenerate=1`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50"
                title="Regenerate PDF from persisted data & historical snapshots"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Regenerate PDF</span>
              </a>
            </>
          )}

          {canVoid && receipt.documentStatus === "ISSUED" && (
            <button
              type="button"
              onClick={() => {
                setVoidReason("");
                setVoidModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-100"
            >
              <Ban className="h-4 w-4" />
              <span>Void Receipt</span>
            </button>
          )}
        </div>
      </div>

      {issuedBanner && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>Official receipt issued with unique number {receipt.receiptNumber}.</span>
        </div>
      )}

      {pdfWarningBanner && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>
            The receipt was issued safely, but initial PDF generation failed. Use &ldquo;View PDF&rdquo; or &ldquo;Regenerate PDF&rdquo; above to retry without creating a duplicate receipt.
          </span>
        </div>
      )}

      {message && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {receipt.documentStatus === "VOID" && (
        <div className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-900">
          <p className="font-bold">This receipt has been VOIDED</p>
          <p className="mt-1">
            Reason: {receipt.voidReason} · Voided by {receipt.voidedBy?.name ?? "-"} on{" "}
            {receipt.voidedAt ? formatTempleDateTime(receipt.voidedAt, timeZone) : "-"}
          </p>
        </div>
      )}

      {/* Main Details */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-xl border border-[#e7dfd1] bg-white p-6 shadow-xs">
            <h2 className="mb-4 text-base font-bold text-stone-900">Receipt Particulars</h2>
            <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-stone-500">Donor / Payer Name</dt>
                <dd className="mt-0.5 font-semibold text-stone-900">{receipt.donorName}</dd>
              </div>
              <div>
                <dt className="text-xs text-stone-500">Contact Number</dt>
                <dd className="mt-0.5 text-stone-800">{receipt.donorContact || "-"}</dd>
              </div>
              <div>
                <dt className="text-xs text-stone-500">Amount</dt>
                <dd className="mt-0.5 text-lg font-bold text-amber-900">
                  {formatMoney(receipt.amount, receipt.currencyCode)}
                </dd>
                {words && <dd className="text-xs text-stone-500">{words}</dd>}
              </div>
              <div>
                <dt className="text-xs text-stone-500">Payment Date</dt>
                <dd className="mt-0.5 font-medium text-stone-800">
                  {formatTempleDate(receipt.paymentDate, timeZone)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-stone-500">Category</dt>
                <dd className="mt-0.5 text-stone-800">
                  {receipt.category.name}
                  {receipt.category.tamilName && ` (${receipt.category.tamilName})`}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-stone-500">Payment Method & Reference</dt>
                <dd className="mt-0.5 text-stone-800">
                  {receipt.paymentMethod}
                  {receipt.paymentReference ? ` · Ref: ${receipt.paymentReference}` : ""}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-stone-500">Purpose / Reason</dt>
                <dd className="mt-0.5 text-stone-800">{receipt.purpose}</dd>
              </div>
              {receipt.notes && (
                <div className="sm:col-span-2">
                  <dt className="text-xs text-stone-500">Notes</dt>
                  <dd className="mt-0.5 text-stone-700">{receipt.notes}</dd>
                </div>
              )}
            </dl>
          </div>

          {/* Signatory Snapshots */}
          <div className="rounded-xl border border-[#e7dfd1] bg-white p-6 shadow-xs">
            <h2 className="mb-1 text-base font-bold text-stone-900">
              Historical Signatory Snapshots
            </h2>
            <p className="mb-4 text-xs text-stone-500">
              Preserved as electronic signature representations captured at the time of issue.
            </p>
            {receipt.signatorySnapshots.length === 0 ? (
              <p className="text-sm text-stone-500">
                Signatory snapshots are captured when the receipt is issued.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {receipt.signatorySnapshots.map((snap) => (
                  <div
                    key={snap.id}
                    className="rounded-xl border border-stone-200 bg-[#faf7f2]/60 p-3 text-center"
                  >
                    <p className="text-[11px] font-semibold tracking-wide text-stone-500 uppercase">
                      {snap.role}
                    </p>
                    <div className="my-2 flex h-16 items-center justify-center rounded border border-dashed border-stone-200 bg-white p-1.5">
                      {snap.previewUrl ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={snap.previewUrl}
                          alt={snap.officerNameSnapshot}
                          className="max-h-12 object-contain"
                        />
                      ) : (
                        <span className="text-xs text-stone-400">No preview</span>
                      )}
                    </div>
                    <p className="text-sm font-semibold text-stone-900">
                      {snap.officerNameSnapshot}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right column: Payment status control + Audit History */}
        <div className="space-y-6">
          {canUpdatePayment && receipt.documentStatus !== "VOID" && (
            <div className="rounded-xl border border-[#e7dfd1] bg-white p-5 shadow-xs">
              <h2 className="mb-3 text-base font-bold text-stone-900">Payment Confirmation</h2>
              <form onSubmit={handlePaymentUpdate} className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-stone-600">
                    Payment Status
                  </label>
                  <select
                    value={paymentStatus}
                    onChange={(e) =>
                      setPaymentStatus(e.target.value as ReceiptDetailData["paymentStatus"])
                    }
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                  >
                    <option value="PENDING">Pending</option>
                    <option value="PAID">Paid</option>
                    <option value="REFUNDED">Refunded</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-stone-600">
                    Payment Reference
                  </label>
                  <input
                    type="text"
                    value={paymentRef}
                    onChange={(e) => setPaymentRef(e.target.value)}
                    placeholder="Bank ref / cheque #"
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full rounded-lg bg-stone-900 px-4 py-2 text-sm font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
                >
                  {busy ? "Updating..." : "Update Payment Status"}
                </button>
              </form>
            </div>
          )}

          <div className="rounded-xl border border-[#e7dfd1] bg-white p-5 shadow-xs">
            <div className="mb-3 flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-amber-700" />
              <h2 className="text-base font-bold text-stone-900">Audit History</h2>
            </div>
            <div className="space-y-3">
              {receipt.auditHistory.map((ev) => (
                <div key={ev.id} className="border-l-2 border-amber-300 pl-3 text-xs">
                  <p className="font-semibold text-stone-800">{ev.action}</p>
                  <p className="text-stone-500">
                    {ev.actor?.name ?? "System"} · {formatTempleDateTime(ev.createdAt, timeZone)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Void Confirmation Modal */}
      {voidModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#e7dfd1] bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-red-800">Void Issued Receipt</h3>
            <p className="mt-1 text-xs text-stone-600">
              Voiding keeps the receipt record permanently for audit integrity and marks the document as VOID.
            </p>
            <div className="mt-4">
              <label className="mb-1 block text-xs font-semibold text-stone-700">
                Mandatory Void Reason <span className="text-red-600">*</span>
              </label>
              <textarea
                rows={3}
                value={voidReason}
                onChange={(e) => setVoidReason(e.target.value)}
                placeholder="Explain why this receipt is being voided..."
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => setVoidModalOpen(false)}
                className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleVoid}
                className="rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-50"
              >
                {busy ? "Voiding..." : "Confirm Void"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
