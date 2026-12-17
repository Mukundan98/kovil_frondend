"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, AlertTriangle, Languages, ShieldAlert } from "lucide-react";
import type { VoiceLanguage } from "@/lib/speech/types";
import { VoiceFieldButton } from "./VoiceFieldButton";
import { formatMoney } from "@/lib/money";

export interface CategoryOption {
  id: string;
  name: string;
  tamilName: string | null;
}

export interface EligibleSignatoryOption {
  id: string;
  officerName: string;
  role: "PRESIDENT" | "SECRETARY" | "TREASURER";
  previewUrl: string | null;
  versionNumber: number | null;
}

export interface ReceiptDraftInitial {
  id?: string;
  donorName: string;
  donorContact: string;
  amount: string;
  paymentDate: string;
  purpose: string;
  categoryId: string;
  paymentMethod: "CASH" | "BANK_TRANSFER" | "CHEQUE" | "OTHER";
  paymentReference: string;
  notes: string;
  paymentStatus: "PENDING" | "PAID" | "REFUNDED";
  selectedPresidentSignatoryId: string;
  selectedSecretarySignatoryId: string;
  selectedTreasurerSignatoryId: string;
}

export function ReceiptFormClient({
  categories,
  signatories,
  policy,
  currencyCode,
  canIssue,
  canUpdatePayment,
  initial,
}: {
  categories: CategoryOption[];
  signatories: EligibleSignatoryOption[];
  policy: {
    requirePresidentSignature: boolean;
    requireSecretarySignature: boolean;
    requireTreasurerSignature: boolean;
  };
  currencyCode: string;
  canIssue: boolean;
  canUpdatePayment: boolean;
  initial: ReceiptDraftInitial;
}) {
  const router = useRouter();
  const [voiceLang, setVoiceLang] = useState<VoiceLanguage>("en-LK");
  const [form, setForm] = useState<ReceiptDraftInitial>(initial);
  const [showReview, setShowReview] = useState(false);
  const [confirmChecked, setConfirmChecked] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const presidents = signatories.filter((s) => s.role === "PRESIDENT");
  const secretaries = signatories.filter((s) => s.role === "SECRETARY");
  const treasurers = signatories.filter((s) => s.role === "TREASURER");

  const selectedPresident = presidents.find((s) => s.id === form.selectedPresidentSignatoryId);
  const selectedSecretary = secretaries.find((s) => s.id === form.selectedSecretarySignatoryId);
  const selectedTreasurer = treasurers.find((s) => s.id === form.selectedTreasurerSignatoryId);

  const selectedCategory = categories.find((c) => c.id === form.categoryId);

  const validateBeforeReview = (): string | null => {
    if (!form.donorName.trim()) return "Donor / payer name is required.";
    if (!/^\d+(\.\d{1,2})?$/.test(form.amount.trim()) || Number(form.amount) <= 0) {
      return "Enter a valid positive LKR amount (up to 2 decimal places).";
    }
    if (!form.paymentDate) return "Payment date is required.";
    if (!form.categoryId) return "Please select a receipt category.";
    if (!form.purpose.trim()) return "Purpose / reason is required.";
    return null;
  };

  const validateForIssue = (): string | null => {
    const baseErr = validateBeforeReview();
    if (baseErr) return baseErr;
    if (policy.requirePresidentSignature && !form.selectedPresidentSignatoryId) {
      return "Please select an active President signatory.";
    }
    if (policy.requireSecretarySignature && !form.selectedSecretarySignatoryId) {
      return "Please select an active Secretary signatory.";
    }
    if (policy.requireTreasurerSignature && !form.selectedTreasurerSignatoryId) {
      return "Please select an active Treasurer signatory.";
    }
    return null;
  };

  const saveDraft = async (): Promise<string> => {
    const payload = {
      donorName: form.donorName.trim(),
      donorContact: form.donorContact.trim() || null,
      amount: form.amount.trim(),
      paymentDate: form.paymentDate,
      purpose: form.purpose.trim(),
      categoryId: form.categoryId,
      paymentMethod: form.paymentMethod,
      paymentReference: form.paymentReference.trim() || null,
      notes: form.notes.trim() || null,
      paymentStatus: canUpdatePayment ? form.paymentStatus : "PENDING",
      selectedPresidentSignatoryId: form.selectedPresidentSignatoryId || null,
      selectedSecretarySignatoryId: form.selectedSecretarySignatoryId || null,
      selectedTreasurerSignatoryId: form.selectedTreasurerSignatoryId || null,
    };

    const res = await fetch(form.id ? `/api/receipts/${form.id}` : "/api/receipts", {
      method: form.id ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok || !json.ok) {
      throw new Error(json.error || "Could not save draft receipt.");
    }
    setForm((prev) => ({ ...prev, id: json.data.id }));
    return json.data.id as string;
  };

  const handleSaveDraft = async () => {
    setError(null);
    const err = validateBeforeReview();
    if (err) {
      setError(err);
      return;
    }

    setSubmitting(true);
    try {
      const id = await saveDraft();
      router.push(`/receipts/${id}`);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to save draft.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenReview = () => {
    setError(null);
    const err = validateForIssue();
    if (err) {
      setError(err);
      return;
    }
    setConfirmChecked(false);
    setShowReview(true);
  };

  const handleIssueReceipt = async () => {
    if (!confirmChecked) {
      setError("Please confirm the receipt details checkbox before issuing.");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const draftId = await saveDraft();
      const res = await fetch(`/api/receipts/${draftId}/issue`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          selectedPresidentSignatoryId: form.selectedPresidentSignatoryId || null,
          selectedSecretarySignatoryId: form.selectedSecretarySignatoryId || null,
          selectedTreasurerSignatoryId: form.selectedTreasurerSignatoryId || null,
          confirmIssue: true,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Failed to issue receipt.");
      }

      const query = json.data.pdfError ? "?pdfWarning=1" : "?issued=1";
      router.push(`/receipts/${draftId}${query}`);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to issue receipt.");
    } finally {
      setSubmitting(false);
    }
  };

  const renderSignatorySelector = (
    label: string,
    roleName: string,
    required: boolean,
    options: EligibleSignatoryOption[],
    selectedId: string,
    selectedItem: EligibleSignatoryOption | undefined,
    onChange: (val: string) => void
  ) => (
    <div className="rounded-xl border border-[#e7dfd1] bg-[#faf7f2]/60 p-4">
      <label className="mb-1.5 block text-sm font-semibold text-stone-800">
        {label} {required && <span className="text-red-600">*</span>}
      </label>
      <select
        value={selectedId}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
      >
        <option value="">-- Select {roleName} --</option>
        {options.map((opt) => (
          <option key={opt.id} value={opt.id}>
            {opt.officerName}
          </option>
        ))}
      </select>

      {options.length === 0 && (
        <p className="mt-2 text-xs text-red-700">
          No active {roleName.toLowerCase()} with an approved signature is currently effective.
        </p>
      )}

      {selectedItem && (
        <div className="mt-3 rounded-lg border border-stone-200 bg-white p-3">
          <div className="flex items-center justify-between text-xs text-stone-500">
            <span>{selectedItem.role}</span>
            {selectedItem.versionNumber && <span>Sig v{selectedItem.versionNumber}</span>}
          </div>
          <p className="mt-0.5 text-sm font-semibold text-stone-900">{selectedItem.officerName}</p>
          {selectedItem.previewUrl ? (
            <div className="mt-2 flex h-16 items-center justify-center rounded border border-dashed border-stone-200 bg-stone-50 p-1.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={selectedItem.previewUrl}
                alt={`${selectedItem.officerName} signature preview`}
                className="max-h-12 object-contain"
              />
            </div>
          ) : (
            <p className="mt-2 text-xs text-stone-400">No preview available</p>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Voice language selector bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          <Languages className="mt-0.5 h-5 w-5 shrink-0 text-amber-800" />
          <div>
            <p className="text-sm font-semibold text-amber-950">
              Voice-Assisted Field Entry (Optional)
            </p>
            <p className="text-xs text-amber-900/80">
              Use the microphone buttons next to Donor Name, Amount, or Purpose. Review all recognised text before saving or issuing.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor="voice-lang" className="text-xs font-semibold text-amber-950">
            Speech language:
          </label>
          <select
            id="voice-lang"
            value={voiceLang}
            onChange={(e) => setVoiceLang(e.target.value as VoiceLanguage)}
            className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-sm font-medium text-stone-800"
          >
            <option value="en-LK">English</option>
            <option value="ta-IN">தமிழ் (Tamil)</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Section 1: Payer Details */}
      <section className="rounded-xl border border-[#e7dfd1] bg-white p-6 shadow-xs">
        <h2 className="mb-4 text-base font-bold text-stone-900">1. Donor / Payer Details</h2>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div>
            <label htmlFor="donorName" className="mb-1 block text-sm font-medium text-stone-700">
              Donor / Payer Name <span className="text-red-600">*</span>
            </label>
            <input
              id="donorName"
              type="text"
              value={form.donorName}
              onChange={(e) => setForm({ ...form, donorName: e.target.value })}
              placeholder="e.g., S. Murugesan or குடும்பத்தினர்"
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
            <VoiceFieldButton
              fieldLabel="Donor Name"
              mode="text"
              language={voiceLang}
              onTextRecognised={(text) => setForm((prev) => ({ ...prev, donorName: text }))}
            />
          </div>

          <div>
            <label htmlFor="donorContact" className="mb-1 block text-sm font-medium text-stone-700">
              Contact Number (Optional)
            </label>
            <input
              id="donorContact"
              type="tel"
              value={form.donorContact}
              onChange={(e) => setForm({ ...form, donorContact: e.target.value })}
              placeholder="e.g., +94 77 123 4567"
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
        </div>
      </section>

      {/* Section 2: Collection Details */}
      <section className="rounded-xl border border-[#e7dfd1] bg-white p-6 shadow-xs">
        <h2 className="mb-4 text-base font-bold text-stone-900">2. Collection Details</h2>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          <div>
            <label htmlFor="amount" className="mb-1 block text-sm font-medium text-stone-700">
              Amount ({currencyCode}) <span className="text-red-600">*</span>
            </label>
            <input
              id="amount"
              type="text"
              inputMode="decimal"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
              placeholder="0.00"
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-semibold"
            />
            <VoiceFieldButton
              fieldLabel="Amount"
              mode="amount"
              language={voiceLang}
              onTextRecognised={() => {}}
              onAmountParsed={(parsedAmt) => setForm((prev) => ({ ...prev, amount: parsedAmt }))}
            />
          </div>

          <div>
            <label htmlFor="paymentDate" className="mb-1 block text-sm font-medium text-stone-700">
              Payment Date <span className="text-red-600">*</span>
            </label>
            <input
              id="paymentDate"
              type="date"
              value={form.paymentDate}
              onChange={(e) => setForm({ ...form, paymentDate: e.target.value })}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="categoryId" className="mb-1 block text-sm font-medium text-stone-700">
              Receipt Category <span className="text-red-600">*</span>
            </label>
            <select
              id="categoryId"
              value={form.categoryId}
              onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            >
              <option value="">-- Select category --</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.tamilName ? `${c.name} (${c.tamilName})` : c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-5">
          <label htmlFor="purpose" className="mb-1 block text-sm font-medium text-stone-700">
            Purpose / Reason <span className="text-red-600">*</span>
          </label>
          <textarea
            id="purpose"
            rows={2}
            value={form.purpose}
            onChange={(e) => setForm({ ...form, purpose: e.target.value })}
            placeholder="e.g., Thaipusam Annadhanam contribution or Abishegam Pujai"
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
          <VoiceFieldButton
            fieldLabel="Purpose"
            mode="text"
            language={voiceLang}
            onTextRecognised={(text) => setForm((prev) => ({ ...prev, purpose: text }))}
          />
        </div>
      </section>

      {/* Section 3: Payment Details */}
      <section className="rounded-xl border border-[#e7dfd1] bg-white p-6 shadow-xs">
        <h2 className="mb-4 text-base font-bold text-stone-900">3. Payment Details</h2>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          <div>
            <label htmlFor="paymentMethod" className="mb-1 block text-sm font-medium text-stone-700">
              Payment Method <span className="text-red-600">*</span>
            </label>
            <select
              id="paymentMethod"
              value={form.paymentMethod}
              onChange={(e) =>
                setForm({ ...form, paymentMethod: e.target.value as ReceiptDraftInitial["paymentMethod"] })
              }
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            >
              <option value="CASH">Cash</option>
              <option value="BANK_TRANSFER">Bank Transfer</option>
              <option value="CHEQUE">Cheque</option>
              <option value="OTHER">Other</option>
            </select>
          </div>

          <div>
            <label htmlFor="paymentReference" className="mb-1 block text-sm font-medium text-stone-700">
              Payment Reference / Cheque No (Optional)
            </label>
            <input
              id="paymentReference"
              type="text"
              value={form.paymentReference}
              onChange={(e) => setForm({ ...form, paymentReference: e.target.value })}
              placeholder="e.g., Bank ref or Cheque #"
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="paymentStatus" className="mb-1 block text-sm font-medium text-stone-700">
              Payment Status
            </label>
            <select
              id="paymentStatus"
              disabled={!canUpdatePayment}
              value={canUpdatePayment ? form.paymentStatus : "PENDING"}
              onChange={(e) =>
                setForm({ ...form, paymentStatus: e.target.value as ReceiptDraftInitial["paymentStatus"] })
              }
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm disabled:bg-stone-100"
            >
              <option value="PENDING">Pending</option>
              <option value="PAID">Paid</option>
              <option value="REFUNDED">Refunded</option>
            </select>
            {!canUpdatePayment && (
              <p className="mt-1 text-xs text-stone-500">
                Only authorised users (e.g. Treasurer) can mark payments as Paid.
              </p>
            )}
          </div>
        </div>

        <div className="mt-4">
          <label htmlFor="notes" className="mb-1 block text-sm font-medium text-stone-700">
            Additional Notes (Optional)
          </label>
          <input
            id="notes"
            type="text"
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            placeholder="Internal temple note or Star/Nakshatram details"
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
        </div>
      </section>

      {/* Section 4: Signatory Selection */}
      <section className="rounded-xl border border-[#e7dfd1] bg-white p-6 shadow-xs">
        <div className="mb-4">
          <h2 className="text-base font-bold text-stone-900">4. Signatory Selection</h2>
          <p className="text-xs text-stone-600">
            Only currently active, approved temple officers with uploaded signatures appear below. An immutable snapshot is saved when issuing.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {renderSignatorySelector(
            "President",
            "President",
            policy.requirePresidentSignature,
            presidents,
            form.selectedPresidentSignatoryId,
            selectedPresident,
            (val) => setForm({ ...form, selectedPresidentSignatoryId: val })
          )}
          {renderSignatorySelector(
            "Secretary",
            "Secretary",
            policy.requireSecretarySignature,
            secretaries,
            form.selectedSecretarySignatoryId,
            selectedSecretary,
            (val) => setForm({ ...form, selectedSecretarySignatoryId: val })
          )}
          {renderSignatorySelector(
            "Treasurer",
            "Treasurer",
            policy.requireTreasurerSignature,
            treasurers,
            form.selectedTreasurerSignatoryId,
            selectedTreasurer,
            (val) => setForm({ ...form, selectedTreasurerSignatoryId: val })
          )}
        </div>
      </section>

      {/* Section 5: Actions & Review */}
      <section className="flex flex-wrap items-center justify-end gap-3 rounded-xl border border-[#e7dfd1] bg-white p-5 shadow-xs">
        <button
          type="button"
          disabled={submitting}
          onClick={handleSaveDraft}
          className="rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-50"
        >
          {submitting ? "Saving..." : "Save as Draft"}
        </button>

        {canIssue && (
          <button
            type="button"
            disabled={submitting}
            onClick={handleOpenReview}
            className="inline-flex items-center gap-2 rounded-lg bg-amber-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-amber-800 disabled:opacity-50"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>Review & Issue Receipt</span>
          </button>
        )}
      </section>

      {/* Review & Confirm Modal */}
      {showReview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#e7dfd1] bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-stone-900">5. Review & Confirm Official Issuance</h3>
            <p className="mt-1 text-xs text-stone-600">
              Once issued, a unique server receipt number will be allocated and financial details cannot be edited.
            </p>

            <dl className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-stone-200 bg-[#faf7f2] p-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-stone-500">Donor / Payer</dt>
                <dd className="font-semibold text-stone-900">{form.donorName}</dd>
              </div>
              <div>
                <dt className="text-xs text-stone-500">Amount</dt>
                <dd className="font-bold text-amber-900">
                  {formatMoney(form.amount || "0", currencyCode)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-stone-500">Category</dt>
                <dd className="font-medium text-stone-800">{selectedCategory?.name ?? "-"}</dd>
              </div>
              <div>
                <dt className="text-xs text-stone-500">Payment Method & Status</dt>
                <dd className="font-medium text-stone-800">
                  {form.paymentMethod} · {canUpdatePayment ? form.paymentStatus : "PENDING"}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-stone-500">Purpose / Reason</dt>
                <dd className="text-stone-800">{form.purpose}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-stone-500">Selected Signatories</dt>
                <dd className="mt-1 flex flex-wrap gap-3 text-xs font-medium text-stone-800">
                  <span>President: {selectedPresident?.officerName || "Not selected"}</span>
                  <span>· Secretary: {selectedSecretary?.officerName || "Not selected"}</span>
                  <span>· Treasurer: {selectedTreasurer?.officerName || "Not selected"}</span>
                </dd>
              </div>
            </dl>

            <label className="mt-4 flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
              <input
                type="checkbox"
                checked={confirmChecked}
                onChange={(e) => setConfirmChecked(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-amber-700"
              />
              <span>
                I confirm that the donor name, amount, purpose, payment status, and selected temple signatories are accurate.
              </span>
            </label>

            {error && (
              <div className="mt-3 flex items-center gap-2 rounded-lg bg-red-50 p-2.5 text-xs text-red-800">
                <ShieldAlert className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setShowReview(false)}
                className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50"
              >
                Back to edit
              </button>
              <button
                type="button"
                disabled={submitting || !confirmChecked}
                onClick={handleIssueReceipt}
                className="rounded-lg bg-amber-700 px-5 py-2 text-sm font-semibold text-white hover:bg-amber-800 disabled:opacity-50"
              >
                {submitting ? "Issuing..." : "Confirm & Issue Official Receipt"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
