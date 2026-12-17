import React from "react";
import { getProtectedPageContext } from "@/lib/page-auth";
import { AppShell } from "@/components/AppShell";
import { SignatoriesClient } from "@/components/SignatoriesClient";

export default async function SignatoriesPage() {
  const { ctx, shellUser } = await getProtectedPageContext("SIGNATORY_VIEW");

  return (
    <AppShell user={shellUser}>
      <SignatoriesClient canManage={ctx.permissions.has("SIGNATORY_MANAGE")} />
    </AppShell>
  );
}
