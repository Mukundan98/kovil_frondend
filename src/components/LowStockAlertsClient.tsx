"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Check } from "lucide-react";
import { formatQuantity } from "@/lib/money";
import { formatTempleDateTime } from "@/lib/datetime";
import { StatusChip } from "./StatusChip";

interface AlertRow {
  id: string;
  status: "ACTIVE" | "ACKNOWLEDGED" | "RESOLVED";
  currentQuantityAtAlert: string;
  minimumQuantityAtAlert: string;
  createdAt: string;
  resolvedAt: string | null;
  stockItem: {
    id: string;
    name: string;
    unit: string;
    currentQuantity: string;
    minimumQuantity: string;
  };
  recipients: Array<{
    id: string;
    acknowledgedAt: string | null;
    user: { id: string; name: string };
  }>;
}

export function LowStockAlertsClient({ canAcknowledge }: { canAcknowledge: boolean }) {
  const [alerts, setAlerts] = useState<AlertRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/low-stock-alerts");
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || "Unable to load alerts.");
      setAlerts(json.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load alerts.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleAck = async (alertId: string) => {
    setBusyId(alertId);
    setError(null);
    try {
      const res = await fetch(`/api/low-stock-alerts/${alertId}/acknowledge`, {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || "Could not acknowledge alert.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to acknowledge alert.");
    } finally {
      setBusyId(null);
    }
  };

  const activeAlerts = alerts.filter((a) => a.status !== "RESOLVED");
  const resolvedAlerts = alerts.filter((a) => a.status === "RESOLVED");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">Low-Stock Alerts</h1>
        <p className="text-sm text-stone-600">
          Alerts are raised automatically for President, Secretary, and Treasurer when Pujai stock reaches or falls below threshold, and resolve once replenished.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {error}
        </div>
      )}

      <section className="rounded-xl border border-[#e7dfd1] bg-white p-5 shadow-xs">
        <h2 className="mb-4 text-base font-bold text-stone-900">
          Active & Acknowledged Episodes ({activeAlerts.length})
        </h2>
        {loading ? (
          <p className="text-sm text-stone-500">Loading alerts...</p>
        ) : activeAlerts.length === 0 ? (
          <p className="text-sm text-stone-500">No active low-stock alerts.</p>
        ) : (
          <div className="space-y-3">
            {activeAlerts.map((a) => (
              <div
                key={a.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-stone-200 bg-[#faf7f2]/60 p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-bold text-stone-900">{a.stockItem.name}</p>
                    <StatusChip status={a.status} />
                  </div>
                  <p className="mt-1 text-xs text-stone-600">
                    Current: <strong>{formatQuantity(a.stockItem.currentQuantity)}</strong>{" "}
                    {a.stockItem.unit} · Minimum threshold:{" "}
                    {formatQuantity(a.stockItem.minimumQuantity)} {a.stockItem.unit} · Raised:{" "}
                    {formatTempleDateTime(a.createdAt)}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-stone-600">
                    {a.recipients.map((rec) => (
                      <span
                        key={rec.id}
                        className={`rounded-full px-2 py-0.5 ${
                          rec.acknowledgedAt
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-stone-200 text-stone-700"
                        }`}
                      >
                        {rec.user.name}: {rec.acknowledgedAt ? "Acknowledged" : "Pending"}
                      </span>
                    ))}
                  </div>
                </div>

                {canAcknowledge && (
                  <button
                    type="button"
                    disabled={busyId === a.id}
                    onClick={() => handleAck(a.id)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-amber-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-800 disabled:opacity-50"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>{busyId === a.id ? "Saving..." : "Acknowledge"}</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-xl border border-[#e7dfd1] bg-white p-5 shadow-xs">
        <h2 className="mb-4 text-base font-bold text-stone-900">
          Resolved Alert History ({resolvedAlerts.length})
        </h2>
        {resolvedAlerts.length === 0 ? (
          <p className="text-sm text-stone-500">No resolved alerts recorded yet.</p>
        ) : (
          <div className="divide-y divide-stone-100 text-sm">
            {resolvedAlerts.map((a) => (
              <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div>
                  <p className="font-medium text-stone-900">{a.stockItem.name}</p>
                  <p className="text-xs text-stone-500">
                    Alerted at {formatQuantity(a.currentQuantityAtAlert)} {a.stockItem.unit} on{" "}
                    {formatTempleDateTime(a.createdAt)} · Resolved{" "}
                    {a.resolvedAt ? formatTempleDateTime(a.resolvedAt) : "-"}
                  </p>
                </div>
                <StatusChip status={a.status} />
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
