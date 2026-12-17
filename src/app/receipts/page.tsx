import React from "react";
import { getProtectedPageContext } from "@/lib/page-auth";
import { fetchFromBackend } from "@/lib/backend-client";
import { AppShell } from "@/components/AppShell";
import { ReceiptsListClient } from "@/components/ReceiptsListClient";

export default async function ReceiptsPage() {
  const { ctx, shellUser } = await getProtectedPageContext("RECEIPT_VIEW");
  const catRes = await fetchFromBackend<Array<{ id: string; name: string }>>(
    "/api/receipt-categories"
  );

  return (
    <AppShell user={shellUser}>
      <ReceiptsListClient
        categories={catRes.data ?? []}
        canCreate={ctx.permissions.has("RECEIPT_CREATE")}
        canViewPdf={ctx.permissions.has("RECEIPT_PDF_VIEW")}
      />
    </AppShell>
  );
}
