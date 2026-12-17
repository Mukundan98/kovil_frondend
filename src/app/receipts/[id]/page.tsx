import React from "react";
import { notFound } from "next/navigation";
import { getProtectedPageContext } from "@/lib/page-auth";
import { fetchFromBackend } from "@/lib/backend-client";
import { formatDateInputValue } from "@/lib/datetime";
import { AppShell } from "@/components/AppShell";
import { ReceiptDetailClient, type ReceiptDetailData } from "@/components/ReceiptDetailClient";
import { ReceiptFormClient, type CategoryOption, type EligibleSignatoryOption } from "@/components/ReceiptFormClient";

interface BackendReceiptFull extends ReceiptDetailData {
  categoryId: string;
  selectedPresidentSignatoryId: string | null;
  selectedSecretarySignatoryId: string | null;
  selectedTreasurerSignatoryId: string | null;
}

interface BackendSignatory {
  id: string;
  officerName: string;
  role: "PRESIDENT" | "SECRETARY" | "TREASURER";
  signatureVersions: Array<{ versionNumber: number; previewUrl: string }>;
}

export default async function ReceiptDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ issued?: string; pdfWarning?: string }>;
}) {
  const { ctx, shellUser } = await getProtectedPageContext("RECEIPT_VIEW");
  const { id } = await params;
  const sp = await searchParams;

  const receiptRes = await fetchFromBackend<BackendReceiptFull>(`/api/receipts/${id}`);
  if (!receiptRes.ok || !receiptRes.data) {
    notFound();
  }

  const receipt = receiptRes.data;

  if (receipt.documentStatus === "DRAFT" && ctx.permissions.has("RECEIPT_CREATE")) {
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

    return (
      <AppShell user={shellUser}>
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-stone-900">Edit Draft Receipt</h1>
          <p className="text-sm text-stone-600">
            Update draft details or confirm signatories to issue this official receipt.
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
            id: receipt.id,
            donorName: receipt.donorName,
            donorContact: receipt.donorContact ?? "",
            amount: receipt.amount,
            paymentDate: formatDateInputValue(receipt.paymentDate, ctx.temple.timeZone),
            purpose: receipt.purpose,
            categoryId: receipt.categoryId,
            paymentMethod: receipt.paymentMethod as "CASH" | "BANK_TRANSFER" | "CHEQUE" | "OTHER",
            paymentReference: receipt.paymentReference ?? "",
            notes: receipt.notes ?? "",
            paymentStatus: receipt.paymentStatus,
            selectedPresidentSignatoryId: receipt.selectedPresidentSignatoryId ?? "",
            selectedSecretarySignatoryId: receipt.selectedSecretarySignatoryId ?? "",
            selectedTreasurerSignatoryId: receipt.selectedTreasurerSignatoryId ?? "",
          }}
        />
      </AppShell>
    );
  }

  return (
    <AppShell user={shellUser}>
      <ReceiptDetailClient
        receipt={receipt}
        timeZone={ctx.temple.timeZone}
        canViewPdf={ctx.permissions.has("RECEIPT_PDF_VIEW")}
        canUpdatePayment={ctx.permissions.has("RECEIPT_PAYMENT_UPDATE")}
        canVoid={ctx.permissions.has("RECEIPT_VOID")}
        issuedBanner={sp.issued === "1"}
        pdfWarningBanner={sp.pdfWarning === "1"}
      />
    </AppShell>
  );
}
