import React from "react";
import { getProtectedPageContext } from "@/lib/page-auth";
import { AppShell } from "@/components/AppShell";
import { StockOverviewClient } from "@/components/StockOverviewClient";

export default async function StockPage() {
  const { ctx, shellUser } = await getProtectedPageContext("STOCK_VIEW");

  return (
    <AppShell user={shellUser}>
      <StockOverviewClient
        canManage={ctx.permissions.has("STOCK_MANAGE")}
        canRecordMovement={ctx.permissions.has("STOCK_MOVEMENT_RECORD")}
      />
    </AppShell>
  );
}
