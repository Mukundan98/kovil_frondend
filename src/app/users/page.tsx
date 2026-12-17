import React from "react";
import { getProtectedPageContext } from "@/lib/page-auth";
import { AppShell } from "@/components/AppShell";
import { UsersClient } from "@/components/UsersClient";

export default async function UsersPage() {
  const { ctx, shellUser } = await getProtectedPageContext("USER_MANAGE");

  return (
    <AppShell user={shellUser}>
      <UsersClient currentUserId={ctx.user.id} />
    </AppShell>
  );
}
