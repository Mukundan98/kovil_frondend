import React from "react";
import { getProtectedPageContext } from "@/lib/page-auth";
import { AppShell } from "@/components/AppShell";
import { ReportsClient } from "@/components/ReportsClient";

export default async function ReportsPage() {
  const { ctx, shellUser } = await getProtectedPageContext("REPORT_VIEW");

  return (
    <AppShell user={shellUser}>
      <ReportsClient
        canExport={ctx.permissions.has("REPORT_EXPORT")}
        currencyCode={ctx.temple.currencyCode}
      />
    </AppShell>
  );
}
