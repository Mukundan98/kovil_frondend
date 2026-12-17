import React from "react";
import { getProtectedPageContext } from "@/lib/page-auth";
import { fetchFromBackend } from "@/lib/backend-client";
import { AppShell } from "@/components/AppShell";
import { StockMovementsClient } from "@/components/StockMovementsClient";

export default async function StockMovementsPage() {
  const { shellUser } = await getProtectedPageContext("STOCK_VIEW");
  const stockRes = await fetchFromBackend<Array<{ id: string; name: string }>>("/api/stock-items");

  return (
    <AppShell user={shellUser}>
      <StockMovementsClient stockItems={stockRes.data ?? []} />
    </AppShell>
  );
}
