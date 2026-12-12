"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch, ApiError } from "@/lib/api";
import ConfirmDialog from "@/components/ui/confirmDialog";

export default function CancelOrderButton({ transactionId }: { transactionId: number }) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function closeDialog() {
    if (isSubmitting) return;
    setIsOpen(false);
    setError(null);
  }

  async function handleCancel() {
    setIsSubmitting(true);
    setError(null);
    try {
      await apiFetch(`/transactions/${transactionId}/cancel`, { method: "PATCH" });
      setIsOpen(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Gagal membatalkan pesanan");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="w-full rounded-xl border border-outline bg-white py-3 font-semibold text-ink-900 transition hover:border-danger-600 hover:text-danger-600"
      >
        Cancel Booking
      </button>

      <ConfirmDialog
        open={isOpen}
        title="Cancel this booking?"
        description="The room will be released and this can't be undone."
        cancelLabel="Keep Booking"
        confirmLabel="Yes, Cancel"
        submittingLabel="Canceling..."
        isSubmitting={isSubmitting}
        error={error}
        onConfirm={handleCancel}
        onClose={closeDialog}
      />
    </>
  );
}
