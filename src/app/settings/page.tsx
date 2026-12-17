import React from "react";
import { getProtectedPageContext } from "@/lib/page-auth";
import { AppShell } from "@/components/AppShell";
import { SettingsClient } from "@/components/SettingsClient";

export default async function SettingsPage() {
  const { ctx, shellUser } = await getProtectedPageContext("TEMPLE_SETTINGS_MANAGE");

  return (
    <AppShell user={shellUser}>
      <SettingsClient
        canManageCategories={ctx.permissions.has("CATEGORY_MANAGE")}
        canManagePermissions={ctx.permissions.has("USER_MANAGE")}
      />
    </AppShell>
  );
}
