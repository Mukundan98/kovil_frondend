"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, Mail } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || "Invalid email or password, or your account is inactive.");
      } else {
        router.push("/dashboard");
        router.refresh();
      }
    } catch {
      setError("Could not sign in right now. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#faf7f2] px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-[#e7dfd1] bg-white p-8 shadow-sm">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-amber-700 text-xl font-bold text-amber-50">
            ॐ
          </div>
          <h1 className="text-xl font-bold text-stone-900">Kovil Administration Portal</h1>
          <p className="mt-1 text-sm text-stone-600">
            கோவில் ரசீது மற்றும் பூஜை பொருள் இருப்பு மேலாண்மை
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="mb-1 block text-sm font-medium text-stone-700">
              Email address
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-stone-400" />
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="treasurer@kovil.lk"
                className="w-full rounded-lg border border-stone-300 py-2 pr-3 pl-9 text-sm focus:border-amber-600 focus:ring-1 focus:ring-amber-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="password" className="mb-1 block text-sm font-medium text-stone-700">
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-stone-400" />
              <input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-lg border border-stone-300 py-2 pr-3 pl-9 text-sm focus:border-amber-600 focus:ring-1 focus:ring-amber-600 focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-amber-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-800 disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Sign in to Kovil Office"}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-stone-500">
          Authorised temple office bearers and staff only. All actions are recorded in the audit log.
        </p>
      </div>
    </div>
  );
}
