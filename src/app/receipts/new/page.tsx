import React from "react";
import { getProtectedPageContext } from "@/lib/page-auth";
import { fetchFromBackend } from "@/lib/backend-client";
import { formatDateInputValue } from "@/lib/datetime";
import { AppShell } from "@/components/AppShell";
import { ReceiptFormClient, type CategoryOption, type EligibleSignatoryOption } from "@/components/ReceiptFormClient";

interface BackendSignatory {
  id: string;
  officerName: string;
  role: "PRESIDENT" | "SECRETARY" | "TREASURER";
  signatureVersions: Array<{ versionNumber: number; previewUrl: string }>;
}

export default async function NewReceiptPage() {
  const { ctx, shellUser } = await getProtectedPageContext("RECEIPT_CREATE");

  const [catRes, sigRes] = await Promise.all([
    fetchFromBackend<CategoryOption[]>("/api/receipt-categories?activeOnly=1"),
    fetchFromBackend<BackendSignatory[]>("/api/signatories?eligibleOnly=1"),
  ]);

  const categories = catRes.data ?? [];
  const signatoryOptions: EligibleSignatoryOption[] = (sigRes.data ?? []).map((s) => ({
    id: s.id,
    officerName: s.officerName,
    role: s.role,
    versionNumber: s.signatureVersions[0]?.versionNumber ?? null,
    previewUrl: s.signatureVersions[0]?.previewUrl ?? null,
  }));

  const defaultPres = signatoryOptions.find((s) => s.role === "PRESIDENT")?.id ?? "";
  const defaultSec = signatoryOptions.find((s) => s.role === "SECRETARY")?.id ?? "";
  const defaultTreas = signatoryOptions.find((s) => s.role === "TREASURER")?.id ?? "";

  return (
    <AppShell user={shellUser}>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-stone-900">Issue Kovil Receipt</h1>
        <p className="text-sm text-stone-600">
          Record a temple collection, verify payer details, and issue an official numbered receipt.
        </p>
      </div>

      <ReceiptFormClient
        categories={categories}
        signatories={signatoryOptions}
        policy={{
          requirePresidentSignature: ctx.temple.requirePresidentSignature,
          requireSecretarySignature: ctx.temple.requireSecretarySignature,
          requireTreasurerSignature: ctx.temple.requireTreasurerSignature,
        }}
        currencyCode={ctx.temple.currencyCode}
        canIssue={ctx.permissions.has("RECEIPT_ISSUE")}
        canUpdatePayment={ctx.permissions.has("RECEIPT_PAYMENT_UPDATE")}
        initial={{
          donorName: "",
          donorContact: "",
          amount: "",
          paymentDate: formatDateInputValue(new Date(), ctx.temple.timeZone),
          purpose: "",
          categoryId: categories[0]?.id ?? "",
          paymentMethod: "CASH",
          paymentReference: "",
          notes: "",
          paymentStatus: "PENDING",
          selectedPresidentSignatoryId: defaultPres,
          selectedSecretarySignatoryId: defaultSec,
          selectedTreasurerSignatoryId: defaultTreas,
        }}
      />
    </AppShell>
  );
}
