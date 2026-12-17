"use client";

import React, { useCallback, useEffect, useState } from "react";
import { formatTempleDateTime } from "@/lib/datetime";

interface AuditRow {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  beforeData: unknown;
  afterData: unknown;
  ipAddress: string | null;
  createdAt: string;
  actor: { id: string; name: string; email: string } | null;
}

export function AuditLogsClient() {
  const [entityType, setEntityType] = useState("");
  const [action, setAction] = useState("");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<AuditRow[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ page: String(page), pageSize: "25" });
      if (entityType) qs.set("entityType", entityType);
      if (action.trim()) qs.set("action", action.trim());
      const res = await fetch(`/api/audit-logs?${qs.toString()}`);
      const json = await res.json();
      if (res.ok && json.ok) {
        setItems(json.data.items);
        setTotalPages(json.data.totalPages);
      }
    } finally {
      setLoading(false);
    }
  }, [page, entityType, action]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">Audit Log</h1>
        <p className="text-sm text-stone-600">
          Immutable chronological record of sensitive temple actions, approvals, stock movements, and setting changes.
        </p>
      </div>

      <div className="flex flex-wrap gap-3 rounded-xl border border-[#e7dfd1] bg-white p-4">
        <select
          value={entityType}
          onChange={(e) => {
            setPage(1);
            setEntityType(e.target.value);
          }}
          className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
        >
          <option value="">All Entity Types</option>
          <option value="Receipt">Receipt</option>
          <option value="Signatory">Signatory</option>
          <option value="StockItem">StockItem</option>
          <option value="StockMovement">StockMovement</option>
          <option value="LowStockAlert">LowStockAlert</option>
          <option value="User">User</option>
          <option value="Temple">Temple</option>
          <option value="TempleRolePermission">Role Permissions</option>
          <option value="ReceiptCategory">Receipt Category</option>
        </select>

        <input
          type="text"
          value={action}
          onChange={(e) => {
            setPage(1);
            setAction(e.target.value);
          }}
          placeholder="Filter by action (e.g., RECEIPT_ISSUED)"
          className="min-w-64 rounded-lg border border-stone-300 px-3 py-2 text-sm"
        />
      </div>

      <div className="overflow-hidden rounded-xl border border-[#e7dfd1] bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-stone-200 text-sm">
            <thead className="bg-[#faf7f2] text-left text-xs font-semibold text-stone-600 uppercase">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Entity</th>
                <th className="px-4 py-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-stone-500">
                    Loading audit records...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-stone-500">
                    No audit records found.
                  </td>
                </tr>
              ) : (
                items.map((ev) => (
                  <tr key={ev.id} className="align-top">
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-stone-600">
                      {formatTempleDateTime(ev.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p className="font-semibold text-stone-900">{ev.actor?.name ?? "System"}</p>
                      {ev.actor?.email && <p className="text-stone-500">{ev.actor.email}</p>}
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-900">
                        {ev.action}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-stone-700">
                      <p className="font-medium">{ev.entityType}</p>
                      <p className="font-mono text-[11px] text-stone-400">{ev.entityId}</p>
                    </td>
                    <td className="max-w-md px-4 py-3 text-xs text-stone-600">
                      {ev.afterData ? (
                        <pre className="max-h-24 overflow-auto rounded bg-stone-50 p-2 font-mono text-[11px]">
                          {JSON.stringify(ev.afterData, null, 2)}
                        </pre>
                      ) : (
                        "-"
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-stone-200 px-4 py-3 text-xs text-stone-600">
          <span>
            Page {page} of {totalPages}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded border border-stone-300 px-3 py-1 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded border border-stone-300 px-3 py-1 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
