"use client";

import React from "react";

const STYLES: Record<string, string> = {
  DRAFT: "bg-stone-100 text-stone-700 border-stone-300",
  ISSUED: "bg-amber-50 text-amber-800 border-amber-300",
  VOID: "bg-red-50 text-red-800 border-red-300",
  PENDING: "bg-yellow-50 text-yellow-800 border-yellow-300",
  PAID: "bg-emerald-50 text-emerald-800 border-emerald-300",
  REFUNDED: "bg-purple-50 text-purple-800 border-purple-300",
  ACTIVE: "bg-red-50 text-red-800 border-red-300",
  ACKNOWLEDGED: "bg-amber-50 text-amber-800 border-amber-300",
  RESOLVED: "bg-emerald-50 text-emerald-800 border-emerald-300",
  RECEIVED: "bg-emerald-50 text-emerald-800 border-emerald-300",
  USED: "bg-orange-50 text-orange-800 border-orange-300",
  ADJUSTMENT_IN: "bg-sky-50 text-sky-800 border-sky-300",
  ADJUSTMENT_OUT: "bg-rose-50 text-rose-800 border-rose-300",
  LOW: "bg-red-50 text-red-800 border-red-300",
  OK: "bg-emerald-50 text-emerald-800 border-emerald-300",
};

const LABELS: Record<string, string> = {
  DRAFT: "Draft",
  ISSUED: "Issued",
  VOID: "Void",
  PENDING: "Pending",
  PAID: "Paid",
  REFUNDED: "Refunded",
  ACTIVE: "Active",
  ACKNOWLEDGED: "Acknowledged",
  RESOLVED: "Resolved",
  RECEIVED: "Stock Received",
  USED: "Used for Pujai",
  ADJUSTMENT_IN: "Adjustment (+)",
  ADJUSTMENT_OUT: "Adjustment (-)",
  LOW: "Low Stock",
  OK: "Sufficient",
};

export function StatusChip({ status }: { status: string }) {
  const cls = STYLES[status] ?? "bg-stone-100 text-stone-700 border-stone-300";
  const label = LABELS[status] ?? status;
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-tight ${cls}`}
    >
      {label}
    </span>
  );
}
