import { cookies } from "next/headers";

const BACKEND_URL = process.env.BACKEND_URL || "http://127.0.0.1:4000";

export async function fetchFromBackend<T>(path: string): Promise<{
  ok: boolean;
  status: number;
  data: T | null;
}> {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");

  const res = await fetch(`${BACKEND_URL}${path}`, {
    method: "GET",
    headers: cookieHeader ? { Cookie: cookieHeader } : {},
    cache: "no-store",
  });

  if (!res.ok) {
    return { ok: false, status: res.status, data: null };
  }

  const json = (await res.json()) as { ok: boolean; data: T };
  return { ok: json.ok, status: res.status, data: json.data ?? null };
}
