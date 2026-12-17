import React from "react";
import { getProtectedPageContext } from "@/lib/page-auth";
import { fetchFromBackend } from "@/lib/backend-client";
import { AppShell } from "@/components/AppShell";
import { DashboardClient } from "@/components/DashboardClient";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ denied?: string }>;
}) {
  const { ctx, shellUser } = await getProtectedPageContext("DASHBOARD_VIEW");
  const sp = await searchParams;

  const catRes = await fetchFromBackend<Array<{ id: string; name: string }>>(
    "/api/receipt-categories?activeOnly=1"
  );

  return (
    <AppShell user={shellUser}>
      <DashboardClient
        categories={catRes.data ?? []}
        currencyCode={ctx.temple.currencyCode}
        canCreateReceipt={ctx.permissions.has("RECEIPT_CREATE")}
        permissionDeniedBanner={sp.denied === "1"}
      />
    </AppShell>
  );
}
