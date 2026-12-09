"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch, ApiError } from "@/lib/api";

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

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeDialog();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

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

      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={closeDialog}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="cancel-dialog-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-6 shadow-xl"
          >
            <div className="space-y-1">
              <h2 id="cancel-dialog-title" className="text-lg font-semibold text-ink-900">
                Cancel this booking?
              </h2>
              <p className="text-sm text-ink-600">
                The room will be released and this can&apos;t be undone.
              </p>
            </div>

            {error && (
              <p className="rounded-lg bg-danger-50 p-3 text-sm text-danger-600">{error}</p>
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={closeDialog}
                disabled={isSubmitting}
                className="flex-1 rounded-lg border border-outline bg-white py-2.5 text-sm font-medium text-ink-900 hover:bg-surface-50"
              >
                Keep Booking
              </button>
              <button
                type="button"
                onClick={handleCancel}
                disabled={isSubmitting}
                className="flex-1 rounded-lg bg-danger-600 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
              >
                {isSubmitting ? "Canceling..." : "Yes, Cancel"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
