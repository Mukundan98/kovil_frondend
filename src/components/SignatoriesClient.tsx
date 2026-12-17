"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus, Upload, History, CheckCircle2, XCircle } from "lucide-react";
import { formatTempleDate, formatDateInputValue } from "@/lib/datetime";

interface SignatureVersionItem {
  id: string;
  versionNumber: number;
  mimeType: string;
  effectiveFrom: string;
  effectiveTo: string | null;
  createdAt: string;
  previewUrl: string;
}

interface SignatoryItem {
  id: string;
  officerName: string;
  role: "PRESIDENT" | "SECRETARY" | "TREASURER";
  isActive: boolean;
  effectiveFrom: string;
  effectiveTo: string | null;
  signatureVersions: SignatureVersionItem[];
}

export function SignatoriesClient({ canManage }: { canManage: boolean }) {
  const [items, setItems] = useState<SignatoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const [showCreate, setShowCreate] = useState(false);
  const [officerName, setOfficerName] = useState("");
  const [role, setRole] = useState<"PRESIDENT" | "SECRETARY" | "TREASURER">("PRESIDENT");
  const [effectiveFrom, setEffectiveFrom] = useState(formatDateInputValue(new Date()));
  const [effectiveTo, setEffectiveTo] = useState("");
  const [saving, setSaving] = useState(false);

  const [historyTarget, setHistoryTarget] = useState<SignatoryItem | null>(null);
  const [uploadingForId, setUploadingForId] = useState<string | null>(null);

  const loadSignatories = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/signatories");
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Unable to load signatories.");
      }
      setItems(json.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load signatories.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSignatories();
  }, [loadSignatories]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/signatories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          officerName,
          role,
          effectiveFrom,
          effectiveTo: effectiveTo || null,
          isActive: true,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Could not create signatory.");
      }
      setShowCreate(false);
      setOfficerName("");
      setEffectiveTo("");
      setMessage("Signatory created. Upload an approved PNG/JPEG signature image to activate them for receipts.");
      await loadSignatories();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to create signatory.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (item: SignatoryItem) => {
    setError(null);
    setMessage(null);
    try {
      const res = await fetch(`/api/signatories/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !item.isActive }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || "Update failed.");
      await loadSignatories();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not update signatory status.");
    }
  };

  const handleUploadSignature = async (signatoryId: string, file: File) => {
    setUploadingForId(signatoryId);
    setError(null);
    setMessage(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch(`/api/signatories/${signatoryId}/signature-versions`, {
        method: "POST",
        body: formData,
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Failed to upload signature.");
      }
      setMessage(`New signature version (v${json.data.versionNumber}) uploaded. Previous receipts remain unchanged.`);
      await loadSignatories();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Signature upload failed.");
    } finally {
      setUploadingForId(null);
    }
  };

  const roles: Array<"PRESIDENT" | "SECRETARY" | "TREASURER"> = [
    "PRESIDENT",
    "SECRETARY",
    "TREASURER",
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Signatories & Signatures</h1>
          <p className="text-sm text-stone-600">
            Register approved Temple Presidents, Secretaries, and Treasurers with versioned electronic signatures.
          </p>
        </div>
        {canManage && (
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-amber-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-amber-800"
          >
            <Plus className="h-4 w-4" />
            <span>Add Signatory</span>
          </button>
        )}
      </div>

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

      {loading ? (
        <div className="rounded-xl border border-[#e7dfd1] bg-white p-8 text-center text-sm text-stone-500">
          Loading signatories...
        </div>
      ) : (
        <div className="space-y-6">
          {roles.map((r) => {
            const roleItems = items.filter((i) => i.role === r);
            return (
              <section key={r} className="rounded-xl border border-[#e7dfd1] bg-white p-5 shadow-xs">
                <h2 className="mb-4 text-base font-bold text-stone-900">
                  {r.charAt(0) + r.slice(1).toLowerCase()} Signatories
                </h2>
                {roleItems.length === 0 ? (
                  <p className="text-sm text-stone-500">No {r.toLowerCase()} signatories registered yet.</p>
                ) : (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {roleItems.map((item) => {
                      const latest = item.signatureVersions[0];
                      return (
                        <div
                          key={item.id}
                          className="flex flex-col justify-between rounded-xl border border-stone-200 bg-[#faf7f2]/50 p-4"
                        >
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <p className="font-bold text-stone-900">{item.officerName}</p>
                                <p className="text-xs text-stone-500">
                                  Effective: {formatTempleDate(item.effectiveFrom)}
                                  {item.effectiveTo ? ` → ${formatTempleDate(item.effectiveTo)}` : " (Ongoing)"}
                                </p>
                              </div>
                              <span
                                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${
                                  item.isActive
                                    ? "bg-emerald-100 text-emerald-800"
                                    : "bg-stone-200 text-stone-600"
                                }`}
                              >
                                {item.isActive ? (
                                  <CheckCircle2 className="h-3 w-3" />
                                ) : (
                                  <XCircle className="h-3 w-3" />
                                )}
                                {item.isActive ? "Active" : "Inactive"}
                              </span>
                            </div>

                            <div className="mt-3 flex h-20 items-center justify-center rounded-lg border border-dashed border-stone-300 bg-white p-2">
                              {latest ? (
                                /* eslint-disable-next-line @next/next/no-img-element */
                                <img
                                  src={latest.previewUrl}
                                  alt={`${item.officerName} signature`}
                                  className="max-h-14 object-contain"
                                />
                              ) : (
                                <span className="text-xs text-amber-800">No signature uploaded</span>
                              )}
                            </div>
                          </div>

                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-stone-200 pt-3 text-xs">
                            <button
                              type="button"
                              onClick={() => setHistoryTarget(item)}
                              className="inline-flex items-center gap-1 font-medium text-stone-700 hover:underline"
                            >
                              <History className="h-3.5 w-3.5" />
                              <span>Versions ({item.signatureVersions.length})</span>
                            </button>

                            {canManage && (
                              <div className="flex items-center gap-2">
                                <label className="inline-flex cursor-pointer items-center gap-1 rounded border border-amber-300 bg-amber-50 px-2.5 py-1 font-medium text-amber-900 hover:bg-amber-100">
                                  <Upload className="h-3.5 w-3.5" />
                                  <span>
                                    {uploadingForId === item.id ? "Uploading..." : "New Sig"}
                                  </span>
                                  <input
                                    type="file"
                                    accept="image/png,image/jpeg"
                                    className="hidden"
                                    disabled={uploadingForId === item.id}
                                    onChange={(e) => {
                                      const f = e.target.files?.[0];
                                      if (f) handleUploadSignature(item.id, f);
                                      e.target.value = "";
                                    }}
                                  />
                                </label>
                                <button
                                  type="button"
                                  onClick={() => handleToggleActive(item)}
                                  className="rounded border border-stone-300 bg-white px-2.5 py-1 font-medium text-stone-700 hover:bg-stone-50"
                                >
                                  {item.isActive ? "Deactivate" : "Activate"}
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* Create Signatory Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/50 p-4">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-md space-y-4 rounded-2xl border border-[#e7dfd1] bg-white p-6 shadow-xl"
          >
            <h3 className="text-lg font-bold text-stone-900">Register New Signatory</h3>
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-700">Officer Name</label>
              <input
                type="text"
                required
                value={officerName}
                onChange={(e) => setOfficerName(e.target.value)}
                placeholder="e.g., R. Selvarajah"
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-700">Office Role</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as SignatoryItem["role"])}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
              >
                <option value="PRESIDENT">President</option>
                <option value="SECRETARY">Secretary</option>
                <option value="TREASURER">Treasurer</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-700">Effective From</label>
                <input
                  type="date"
                  required
                  value={effectiveFrom}
                  onChange={(e) => setEffectiveFrom(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-700">
                  Effective To (Optional)
                </label>
                <input
                  type="date"
                  value={effectiveTo}
                  onChange={(e) => setEffectiveTo(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-amber-700 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-800 disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Signatory"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Signature Version History Modal */}
      {historyTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/50 p-4">
          <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#e7dfd1] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-stone-900">
                  Signature History — {historyTarget.officerName}
                </h3>
                <p className="text-xs text-stone-500">
                  Older versions are preserved so historical receipts remain verifiable.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryTarget(null)}
                className="rounded-lg border border-stone-300 px-3 py-1 text-xs font-semibold"
              >
                Close
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {historyTarget.signatureVersions.length === 0 ? (
                <p className="text-sm text-stone-500">No signature versions uploaded yet.</p>
              ) : (
                historyTarget.signatureVersions.map((v) => (
                  <div
                    key={v.id}
                    className="rounded-xl border border-stone-200 bg-[#faf7f2]/60 p-3"
                  >
                    <div className="flex items-center justify-between text-xs text-stone-600">
                      <span className="font-bold text-stone-900">Version {v.versionNumber}</span>
                      <span>
                        {formatTempleDate(v.effectiveFrom)}
                        {v.effectiveTo ? ` → ${formatTempleDate(v.effectiveTo)}` : " (Current)"}
                      </span>
                    </div>
                    <div className="mt-2 flex h-16 items-center justify-center rounded border border-stone-200 bg-white p-1.5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={v.previewUrl}
                        alt={`Version ${v.versionNumber}`}
                        className="max-h-12 object-contain"
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
