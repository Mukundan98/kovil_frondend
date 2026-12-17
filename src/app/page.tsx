import { redirect } from "next/navigation";
import { fetchFromBackend } from "@/lib/backend-client";

export default async function HomePage() {
  const res = await fetchFromBackend("/api/auth/me");
  if (res.ok) {
    redirect("/dashboard");
  }
  redirect("/login");
}
