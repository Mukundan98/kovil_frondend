"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus, Shield } from "lucide-react";
import { ROLE_LABELS, type TempleRole } from "@/lib/permissions";

interface UserRow {
  id: string;
  name: string;
  email: string;
  isActive: boolean;
  roles: TempleRole[];
}

const ALL_ROLES: TempleRole[] = ["SUPER_ADMIN", "TREASURER", "SECRETARY", "PRESIDENT", "VIEWER"];

export function UsersClient({ currentUserId }: { currentUserId: string }) {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    roles: ["VIEWER"] as TempleRole[],
  });
  const [saving, setSaving] = useState(false);

  const [roleEditTarget, setRoleEditTarget] = useState<UserRow | null>(null);
  const [editingRoles, setEditingRoles] = useState<TempleRole[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/users");
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || "Unable to load users.");
      setUsers(json.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load users.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || "Could not create user.");
      setShowCreate(false);
      setForm({ name: "", email: "", password: "", roles: ["VIEWER"] });
      setMessage("Staff user created and assigned to this Kovil.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not create user.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (u: UserRow) => {
    setError(null);
    setMessage(null);
    try {
      const res = await fetch(`/api/users/${u.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !u.isActive }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || "Could not update user.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to update user.");
    }
  };

  const handleSaveRoles = async () => {
    if (!roleEditTarget) return;
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch(`/api/users/${roleEditTarget.id}/roles`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roles: editingRoles }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || "Could not update roles.");
      setRoleEditTarget(null);
      setMessage("User roles updated and logged in the audit trail.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to update roles.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Users & Roles</h1>
          <p className="text-sm text-stone-600">
            Manage temple office bearers, staff accounts, activation status, and assigned roles.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-amber-700 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-800"
        >
          <Plus className="h-4 w-4" />
          <span>Add Staff User</span>
        </button>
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

      <div className="overflow-hidden rounded-xl border border-[#e7dfd1] bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-stone-200 text-sm">
            <thead className="bg-[#faf7f2] text-left text-xs font-semibold text-stone-600 uppercase">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Roles</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-stone-500">
                    Loading users...
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-3 font-semibold text-stone-900">{u.name}</td>
                    <td className="px-4 py-3 text-stone-600">{u.email}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {u.roles.map((r) => (
                          <span
                            key={r}
                            className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-900"
                          >
                            {ROLE_LABELS[r]}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          u.isActive
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-stone-200 text-stone-600"
                        }`}
                      >
                        {u.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setRoleEditTarget(u);
                            setEditingRoles(u.roles);
                          }}
                          className="inline-flex items-center gap-1 rounded border border-stone-300 px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-50"
                        >
                          <Shield className="h-3.5 w-3.5" />
                          <span>Roles</span>
                        </button>
                        {u.id !== currentUserId && (
                          <button
                            type="button"
                            onClick={() => handleToggleActive(u)}
                            className="rounded border border-stone-300 px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-50"
                          >
                            {u.isActive ? "Deactivate" : "Activate"}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create User Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/50 p-4">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-md space-y-4 rounded-2xl border border-[#e7dfd1] bg-white p-6 shadow-xl"
          >
            <h3 className="text-lg font-bold text-stone-900">Add Staff Account</h3>
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-700">Full Name *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-700">Email *</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-700">
                Initial Password (min 8 chars) *
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-stone-700">Roles *</label>
              <div className="space-y-1.5">
                {ALL_ROLES.map((r) => (
                  <label key={r} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={form.roles.includes(r)}
                      onChange={(e) => {
                        setForm((prev) => ({
                          ...prev,
                          roles: e.target.checked
                            ? [...prev.roles, r]
                            : prev.roles.filter((x) => x !== r),
                        }));
                      }}
                      className="h-4 w-4 accent-amber-700"
                    />
                    <span>{ROLE_LABELS[r]}</span>
                  </label>
                ))}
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
                disabled={saving || form.roles.length === 0}
                className="rounded-lg bg-amber-700 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-800 disabled:opacity-50"
              >
                {saving ? "Creating..." : "Create User"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Roles Modal */}
      {roleEditTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/50 p-4">
          <div className="w-full max-w-md space-y-4 rounded-2xl border border-[#e7dfd1] bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-stone-900">
              Assign Roles — {roleEditTarget.name}
            </h3>
            <div className="space-y-2">
              {ALL_ROLES.map((r) => (
                <label key={r} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={editingRoles.includes(r)}
                    onChange={(e) => {
                      setEditingRoles((prev) =>
                        e.target.checked ? [...prev, r] : prev.filter((x) => x !== r)
                      );
                    }}
                    className="h-4 w-4 accent-amber-700"
                  />
                  <span>{ROLE_LABELS[r]}</span>
                </label>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRoleEditTarget(null)}
                className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving || editingRoles.length === 0}
                onClick={handleSaveRoles}
                className="rounded-lg bg-amber-700 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-800 disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Roles"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
