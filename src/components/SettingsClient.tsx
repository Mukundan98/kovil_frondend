"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Upload, Plus } from "lucide-react";
import { PERMISSION_LABELS, ROLE_LABELS, type Permission, type TempleRole } from "@/lib/permissions";

interface CategoryItem {
  id: string;
  name: string;
  tamilName: string | null;
  isActive: boolean;
  sortOrder: number;
}

interface RolePermEntry {
  role: TempleRole;
  permissions: Array<{ permission: Permission; enabled: boolean }>;
}

export function SettingsClient({
  canManageCategories,
  canManagePermissions,
}: {
  canManageCategories: boolean;
  canManagePermissions: boolean;
}) {
  const [temple, setTemple] = useState({
    name: "",
    tamilName: "",
    address: "",
    phone: "",
    email: "",
    receiptPrefix: "KVL",
    receiptSequenceMode: "YEARLY" as "YEARLY" | "CONTINUOUS",
    requirePresidentSignature: true,
    requireSecretarySignature: true,
    requireTreasurerSignature: true,
    footerMessage: "",
    logoPreviewUrl: null as string | null,
  });

  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [newCategory, setNewCategory] = useState({ name: "", tamilName: "", sortOrder: 10 });
  const [permMatrix, setPermMatrix] = useState<RolePermEntry[]>([]);
  const [selectedPermRole, setSelectedPermRole] = useState<TempleRole>("SECRETARY");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [settingsRes, catRes] = await Promise.all([
        fetch("/api/temple-settings"),
        fetch("/api/receipt-categories"),
      ]);
      const [settingsJson, catJson] = await Promise.all([settingsRes.json(), catRes.json()]);
      if (settingsRes.ok && settingsJson.ok) {
        const t = settingsJson.data.temple;
        setTemple({
          name: t.name ?? "",
          tamilName: t.tamilName ?? "",
          address: t.address ?? "",
          phone: t.phone ?? "",
          email: t.email ?? "",
          receiptPrefix: t.receiptPrefix ?? "KVL",
          receiptSequenceMode: t.receiptSequenceMode ?? "YEARLY",
          requirePresidentSignature: Boolean(t.requirePresidentSignature),
          requireSecretarySignature: Boolean(t.requireSecretarySignature),
          requireTreasurerSignature: Boolean(t.requireTreasurerSignature),
          footerMessage: t.footerMessage ?? "",
          logoPreviewUrl: t.logoPreviewUrl ?? null,
        });
        setPermMatrix(settingsJson.data.permissionMatrix);
      }
      if (catRes.ok && catJson.ok) {
        setCategories(catJson.data);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleSaveTemple = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/temple-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: temple.name,
          tamilName: temple.tamilName || null,
          address: temple.address,
          phone: temple.phone || null,
          email: temple.email || null,
          receiptPrefix: temple.receiptPrefix,
          receiptSequenceMode: temple.receiptSequenceMode,
          requirePresidentSignature: temple.requirePresidentSignature,
          requireSecretarySignature: temple.requireSecretarySignature,
          requireTreasurerSignature: temple.requireTreasurerSignature,
          footerMessage: temple.footerMessage || null,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || "Could not update temple settings.");
      setMessage("Temple settings saved.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to save temple settings.");
    } finally {
      setSaving(false);
    }
  };

  const handleLogoUpload = async (file: File) => {
    setError(null);
    setMessage(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/temple-settings/logo", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || "Could not upload logo.");
      setTemple((prev) => ({ ...prev, logoPreviewUrl: json.data.logoPreviewUrl }));
      setMessage("Temple logo updated.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Logo upload failed.");
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/receipt-categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newCategory),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || "Could not add category.");
      setNewCategory({ name: "", tamilName: "", sortOrder: 10 });
      setMessage("Receipt category added.");
      await loadAll();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not add category.");
    }
  };

  const handleToggleCategory = async (c: CategoryItem) => {
    const res = await fetch(`/api/receipt-categories/${c.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !c.isActive }),
    });
    if (res.ok) await loadAll();
  };

  const activeRoleEntry = permMatrix.find((p) => p.role === selectedPermRole);

  const handleTogglePermission = (perm: Permission, enabled: boolean) => {
    setPermMatrix((prev) =>
      prev.map((entry) =>
        entry.role === selectedPermRole
          ? {
              ...entry,
              permissions: entry.permissions.map((p) =>
                p.permission === perm ? { ...p, enabled } : p
              ),
            }
          : entry
      )
    );
  };

  const handleSavePermissions = async () => {
    if (!activeRoleEntry) return;
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/temple-settings/permissions", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: activeRoleEntry.role,
          permissions: activeRoleEntry.permissions,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || "Could not save permissions.");
      setMessage(`Permissions updated for ${ROLE_LABELS[activeRoleEntry.role]}.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to save permissions.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-xl border border-[#e7dfd1] bg-white p-8 text-center text-sm text-stone-500">
        Loading temple configuration...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">Temple Settings</h1>
        <p className="text-sm text-stone-600">
          Configure Kovil profile, receipt numbering, signature requirements, receipt purposes, and role permissions.
        </p>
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

      {/* Temple Profile & Numbering & Signature Policy */}
      <form
        onSubmit={handleSaveTemple}
        className="space-y-5 rounded-xl border border-[#e7dfd1] bg-white p-6 shadow-xs"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-base font-bold text-stone-900">Kovil Identity & Receipt Policy</h2>
          <div className="flex items-center gap-3">
            {temple.logoPreviewUrl && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={temple.logoPreviewUrl}
                alt="Temple logo"
                className="h-12 w-12 rounded-lg border border-stone-200 object-contain p-1"
              />
            )}
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50">
              <Upload className="h-3.5 w-3.5" />
              <span>Upload Logo</span>
              <input
                type="file"
                accept="image/png,image/jpeg"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleLogoUpload(f);
                  e.target.value = "";
                }}
              />
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-700">
              Temple Name (English) *
            </label>
            <input
              type="text"
              required
              value={temple.name}
              onChange={(e) => setTemple({ ...temple, name: e.target.value })}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-700">
              Temple Name (Tamil)
            </label>
            <input
              type="text"
              value={temple.tamilName}
              onChange={(e) => setTemple({ ...temple, tamilName: e.target.value })}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="md:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-stone-700">Address *</label>
            <input
              type="text"
              required
              value={temple.address}
              onChange={(e) => setTemple({ ...temple, address: e.target.value })}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-700">Phone</label>
            <input
              type="text"
              value={temple.phone}
              onChange={(e) => setTemple({ ...temple, phone: e.target.value })}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-700">Email</label>
            <input
              type="email"
              value={temple.email}
              onChange={(e) => setTemple({ ...temple, email: e.target.value })}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-700">
              Receipt Prefix *
            </label>
            <input
              type="text"
              required
              value={temple.receiptPrefix}
              onChange={(e) => setTemple({ ...temple, receiptPrefix: e.target.value })}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm uppercase"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-700">
              Receipt Numbering Mode *
            </label>
            <select
              value={temple.receiptSequenceMode}
              onChange={(e) =>
                setTemple({
                  ...temple,
                  receiptSequenceMode: e.target.value as "YEARLY" | "CONTINUOUS",
                })
              }
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            >
              <option value="YEARLY">Yearly Sequence (e.g. SMK-2026-0001)</option>
              <option value="CONTINUOUS">Continuous Sequence (e.g. SMK-0001)</option>
            </select>
          </div>
        </div>

        <div className="rounded-xl border border-stone-200 bg-[#faf7f2] p-4">
          <p className="mb-2 text-xs font-bold text-stone-800 uppercase">
            Required Signatures to Issue Receipts
          </p>
          <div className="flex flex-wrap gap-5 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={temple.requirePresidentSignature}
                onChange={(e) =>
                  setTemple({ ...temple, requirePresidentSignature: e.target.checked })
                }
                className="h-4 w-4 accent-amber-700"
              />
              <span>Require President</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={temple.requireSecretarySignature}
                onChange={(e) =>
                  setTemple({ ...temple, requireSecretarySignature: e.target.checked })
                }
                className="h-4 w-4 accent-amber-700"
              />
              <span>Require Secretary</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={temple.requireTreasurerSignature}
                onChange={(e) =>
                  setTemple({ ...temple, requireTreasurerSignature: e.target.checked })
                }
                className="h-4 w-4 accent-amber-700"
              />
              <span>Require Treasurer</span>
            </label>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-stone-700">
            Receipt PDF Footer Thank-You Message
          </label>
          <input
            type="text"
            value={temple.footerMessage}
            onChange={(e) => setTemple({ ...temple, footerMessage: e.target.value })}
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-amber-700 px-5 py-2 text-sm font-semibold text-white hover:bg-amber-800 disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Temple Settings"}
          </button>
        </div>
      </form>

      {/* Receipt Purposes / Categories */}
      {canManageCategories && (
        <section className="rounded-xl border border-[#e7dfd1] bg-white p-6 shadow-xs">
          <h2 className="mb-4 text-base font-bold text-stone-900">
            Receipt Purposes & Categories
          </h2>
          <form onSubmit={handleAddCategory} className="mb-4 flex flex-wrap gap-2">
            <input
              type="text"
              required
              value={newCategory.name}
              onChange={(e) => setNewCategory({ ...newCategory, name: e.target.value })}
              placeholder="Category name (English)"
              className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
            />
            <input
              type="text"
              value={newCategory.tamilName}
              onChange={(e) => setNewCategory({ ...newCategory, tamilName: e.target.value })}
              placeholder="Tamil label (optional)"
              className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-lg bg-stone-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-stone-800"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Category</span>
            </button>
          </form>

          <div className="divide-y divide-stone-100 text-sm">
            {categories.map((c) => (
              <div key={c.id} className="flex items-center justify-between py-2">
                <div>
                  <span className="font-medium text-stone-900">{c.name}</span>
                  {c.tamilName && <span className="ml-2 text-xs text-stone-500">({c.tamilName})</span>}
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleCategory(c)}
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    c.isActive
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-stone-200 text-stone-600"
                  }`}
                >
                  {c.isActive ? "Active" : "Inactive"}
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Role Permissions Matrix */}
      {canManagePermissions && (
        <section className="rounded-xl border border-[#e7dfd1] bg-white p-6 shadow-xs">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-bold text-stone-900">Role Permissions</h2>
              <p className="text-xs text-stone-500">
                Customize permissions per role (enforced server-side). Super Admin always retains all permissions.
              </p>
            </div>
            <select
              value={selectedPermRole}
              onChange={(e) => setSelectedPermRole(e.target.value as TempleRole)}
              className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm font-medium"
            >
              <option value="TREASURER">Treasurer</option>
              <option value="SECRETARY">Secretary</option>
              <option value="PRESIDENT">President</option>
              <option value="VIEWER">Viewer</option>
            </select>
          </div>

          {activeRoleEntry && (
            <>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {activeRoleEntry.permissions.map((p) => (
                  <label
                    key={p.permission}
                    className="flex items-center gap-2 rounded-lg border border-stone-200 px-3 py-2 text-xs"
                  >
                    <input
                      type="checkbox"
                      checked={p.enabled}
                      onChange={(e) => handleTogglePermission(p.permission, e.target.checked)}
                      className="h-4 w-4 accent-amber-700"
                    />
                    <span className="text-stone-800">{PERMISSION_LABELS[p.permission]}</span>
                  </label>
                ))}
              </div>
              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSavePermissions}
                  className="rounded-lg bg-amber-700 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-800 disabled:opacity-50"
                >
                  Save {ROLE_LABELS[selectedPermRole]} Permissions
                </button>
              </div>
            </>
          )}
        </section>
      )}
    </div>
  );
}
