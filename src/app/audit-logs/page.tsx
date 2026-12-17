import React from "react";
import { getProtectedPageContext } from "@/lib/page-auth";
import { AppShell } from "@/components/AppShell";
import { AuditLogsClient } from "@/components/AuditLogsClient";

export default async function AuditLogsPage() {
  const { shellUser } = await getProtectedPageContext("AUDIT_VIEW");

  return (
    <AppShell user={shellUser}>
      <AuditLogsClient />
    </AppShell>
  );
}
