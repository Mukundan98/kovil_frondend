import React from "react";
import { getProtectedPageContext } from "@/lib/page-auth";
import { AppShell } from "@/components/AppShell";
import { LowStockAlertsClient } from "@/components/LowStockAlertsClient";

export default async function LowStockAlertsPage() {
  const { ctx, shellUser } = await getProtectedPageContext("ALERT_VIEW");

  return (
    <AppShell user={shellUser}>
      <LowStockAlertsClient canAcknowledge={ctx.permissions.has("ALERT_ACKNOWLEDGE")} />
    </AppShell>
  );
}
