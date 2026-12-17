"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  ReceiptText,
  FilePlus2,
  PenTool,
  Package,
  ArrowLeftRight,
  BellRing,
  BarChart3,
  Users,
  ShieldCheck,
  Settings,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import type { Permission } from "@/lib/permissions";

export interface AppShellUser {
  id: string;
  name: string;
  email: string;
  roles: string[];
  permissions: Permission[];
  templeName: string;
  templeTamilName?: string | null;
  activeAlertCount: number;
}

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  requiredPermission?: Permission;
  badge?: number;
}

export function AppShell({
  user,
  children,
}: {
  user: AppShellUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSignOut = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  const permSet = new Set(user.permissions);

  const navSections: Array<{ title: string; items: NavItem[] }> = [
    {
      title: "Overview",
      items: [
        {
          label: "Dashboard",
          href: "/dashboard",
          icon: LayoutDashboard,
          requiredPermission: "DASHBOARD_VIEW",
        },
      ],
    },
    {
      title: "Receipts & Collections",
      items: [
        {
          label: "All Receipts",
          href: "/receipts",
          icon: ReceiptText,
          requiredPermission: "RECEIPT_VIEW",
        },
        {
          label: "Create Receipt",
          href: "/receipts/new",
          icon: FilePlus2,
          requiredPermission: "RECEIPT_CREATE",
        },
        {
          label: "Signatories & Signatures",
          href: "/signatories",
          icon: PenTool,
          requiredPermission: "SIGNATORY_VIEW",
        },
      ],
    },
    {
      title: "Pujai & Temple Stock",
      items: [
        {
          label: "Stock Overview",
          href: "/stock",
          icon: Package,
          requiredPermission: "STOCK_VIEW",
        },
        {
          label: "Stock Movements",
          href: "/stock/movements",
          icon: ArrowLeftRight,
          requiredPermission: "STOCK_VIEW",
        },
        {
          label: "Low-stock Alerts",
          href: "/stock/alerts",
          icon: BellRing,
          requiredPermission: "ALERT_VIEW",
          badge: user.activeAlertCount > 0 ? user.activeAlertCount : undefined,
        },
      ],
    },
    {
      title: "Administration",
      items: [
        {
          label: "Reports",
          href: "/reports",
          icon: BarChart3,
          requiredPermission: "REPORT_VIEW",
        },
        {
          label: "Users & Roles",
          href: "/users",
          icon: Users,
          requiredPermission: "USER_MANAGE",
        },
        {
          label: "Audit Log",
          href: "/audit-logs",
          icon: ShieldCheck,
          requiredPermission: "AUDIT_VIEW",
        },
        {
          label: "Temple Settings",
          href: "/settings",
          icon: Settings,
          requiredPermission: "TEMPLE_SETTINGS_MANAGE",
        },
      ],
    },
  ];

  const isActive = (href: string) => {
    if (href === "/dashboard") return pathname === "/dashboard";
    if (href === "/receipts") return pathname === "/receipts" || (pathname.startsWith("/receipts/") && pathname !== "/receipts/new");
    if (href === "/stock") return pathname === "/stock";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const renderNavContent = (onNavigate?: () => void) => (
    <div className="flex h-full flex-col">
      <div className="border-b border-[#e7dfd1] px-5 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-700 text-sm font-bold text-amber-50">
            ॐ
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-stone-900">{user.templeName}</p>
            {user.templeTamilName && (
              <p className="truncate text-xs text-amber-800">{user.templeTamilName}</p>
            )}
          </div>
        </div>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {navSections.map((section) => {
          const visibleItems = section.items.filter(
            (item) => !item.requiredPermission || permSet.has(item.requiredPermission)
          );
          if (visibleItems.length === 0) return null;

          return (
            <div key={section.title}>
              <p className="mb-1.5 px-3 text-[11px] font-semibold tracking-wider text-stone-400 uppercase">
                {section.title}
              </p>
              <div className="space-y-0.5">
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={onNavigate}
                      className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition ${
                        active
                          ? "bg-amber-100/80 text-amber-950"
                          : "text-stone-700 hover:bg-stone-100 hover:text-stone-900"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon
                          className={`h-4 w-4 ${active ? "text-amber-800" : "text-stone-500"}`}
                        />
                        <span>{item.label}</span>
                      </span>
                      {item.badge !== undefined && (
                        <span className="rounded-full bg-red-600 px-2 py-0.5 text-[11px] font-semibold text-white">
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="border-t border-[#e7dfd1] p-4">
        <div className="mb-3">
          <p className="truncate text-sm font-semibold text-stone-900">{user.name}</p>
          <p className="truncate text-xs text-stone-500">{user.roles.join(", ")}</p>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-700 transition hover:bg-stone-50"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#faf7f2] lg:flex">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-[#e7dfd1] bg-white lg:block">
        <div className="sticky top-0 h-screen">{renderNavContent()}</div>
      </aside>

      {/* Mobile header */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-[#e7dfd1] bg-white px-4 py-3 lg:hidden">
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-stone-900">{user.templeName}</p>
          <p className="truncate text-xs text-stone-500">{user.name}</p>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Open navigation menu"
          className="rounded-lg border border-stone-300 p-2 text-stone-700"
        >
          <Menu className="h-5 w-5" />
        </button>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-stone-900/40"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-72 bg-white shadow-xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation menu"
              className="absolute top-3 right-3 rounded-lg p-1.5 text-stone-500 hover:bg-stone-100"
            >
              <X className="h-5 w-5" />
            </button>
            {renderNavContent(() => setMobileOpen(false))}
          </div>
        </div>
      )}

      {/* Main content */}
      <main className="min-w-0 flex-1 pb-20 lg:pb-10">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">{children}</div>
      </main>

      {/* Mobile bottom quick navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-20 flex items-center justify-around border-t border-[#e7dfd1] bg-white py-2 lg:hidden">
        <Link href="/dashboard" className="flex flex-col items-center gap-0.5 text-[11px] font-medium text-stone-700">
          <LayoutDashboard className="h-4 w-4" />
          <span>Home</span>
        </Link>
        {permSet.has("RECEIPT_VIEW") && (
          <Link href="/receipts" className="flex flex-col items-center gap-0.5 text-[11px] font-medium text-stone-700">
            <ReceiptText className="h-4 w-4" />
            <span>Receipts</span>
          </Link>
        )}
        {permSet.has("RECEIPT_CREATE") && (
          <Link href="/receipts/new" className="flex flex-col items-center gap-0.5 text-[11px] font-medium text-amber-800">
            <FilePlus2 className="h-4 w-4" />
            <span>Issue</span>
          </Link>
        )}
        {permSet.has("STOCK_VIEW") && (
          <Link href="/stock" className="flex flex-col items-center gap-0.5 text-[11px] font-medium text-stone-700">
            <Package className="h-4 w-4" />
            <span>Stock</span>
          </Link>
        )}
        {permSet.has("ALERT_VIEW") && (
          <Link href="/stock/alerts" className="relative flex flex-col items-center gap-0.5 text-[11px] font-medium text-stone-700">
            <BellRing className="h-4 w-4" />
            <span>Alerts</span>
            {user.activeAlertCount > 0 && (
              <span className="absolute -top-1 right-0 h-2 w-2 rounded-full bg-red-600" />
            )}
          </Link>
        )}
      </nav>
    </div>
  );
}
