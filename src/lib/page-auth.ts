import { redirect } from "next/navigation";
import { fetchFromBackend } from "./backend-client";
import type { Permission, TempleRole } from "./permissions";
import type { AppShellUser } from "@/components/AppShell";

export interface BackendSessionData {
  user: {
    id: string;
    name: string;
    email: string;
  };
  roles: TempleRole[];
  permissions: Permission[];
  temple: {
    id: string;
    name: string;
    tamilName: string | null;
    currencyCode: string;
    timeZone: string;
    requirePresidentSignature: boolean;
    requireSecretarySignature: boolean;
    requireTreasurerSignature: boolean;
  };
  activeAlertCount: number;
}

export async function getProtectedPageContext(
  requiredPermission?: Permission | Permission[]
) {
  const res = await fetchFromBackend<BackendSessionData>("/api/auth/me");
  if (!res.ok || !res.data) {
    redirect("/login");
  }

  const session = res.data;
  const permSet = new Set<Permission>(session.permissions);

  if (requiredPermission) {
    const allowed = Array.isArray(requiredPermission)
      ? requiredPermission.some((p) => permSet.has(p))
      : permSet.has(requiredPermission);
    if (!allowed) {
      redirect("/dashboard?denied=1");
    }
  }

  const shellUser: AppShellUser = {
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
    roles: session.roles,
    permissions: session.permissions,
    templeName: session.temple.name,
    templeTamilName: session.temple.tamilName,
    activeAlertCount: session.activeAlertCount,
  };

  return {
    ctx: {
      user: session.user,
      temple: session.temple,
      roles: session.roles,
      permissions: permSet,
    },
    shellUser,
  };
}
