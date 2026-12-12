"use client";

import { useEffect, useState } from "react";
import type { TenantOrderItem } from "@/types/transaction";
import { apiFetch, ApiError } from "@/lib/api";
import { formatDateTime, formatRupiah } from "@/lib/format";

type Props = {
  order: TenantOrderItem;
  onClose: () => void;
  onDone: (message: string, tone: "success" | "warning") => void;
};

type Mode = "review" | "reject";

export default function PaymentProofModal({ order, onClose, onDone }: Props) {
  const [mode, setMode] = useState<Mode>("review");
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSubmitting) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isSubmitting, onClose]);

  async function handleAccept() {
    setIsSubmitting(true);
    setError(null);
    try {
      const res = await apiFetch<{ message: string; emailSent: boolean }>(
        `/tenant/transactions/${order.id}/accept`,
        { method: "PATCH" },
      );
      onDone(res.message, res.emailSent ? "success" : "warning");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Gagal menerima pembayaran");
      setIsSubmitting(false);
    }
  }

  async function handleReject() {
    if (reason.trim().length < 5) {
      setError("Alasan minimal 5 karakter");
      return;
    }
    setIsSubmitting(true);
    setError(null);
    try {
      const res = await apiFetch<{ message: string }>(`/tenant/transactions/${order.id}/reject`, {
        method: "PATCH",
        body: JSON.stringify({ reason: reason.trim() }),
      });
      onDone(res.message, "success");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Gagal menolak pembayaran");
      setIsSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={() => !isSubmitting && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="proof-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="grid max-h-[90vh] w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-xl md:grid-cols-[1fr_320px]"
      >
        <div className="flex items-center justify-center bg-surface-100 p-4">
          {order.paymentProofUrl ? (
            <a href={order.paymentProofUrl} target="_blank" rel="noreferrer" title="Open full size">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={order.paymentProofUrl}
                alt={`Payment proof ${order.orderNumber}`}
                className="max-h-[70vh] w-auto rounded-lg object-contain"
              />
            </a>
          ) : (
            <p className="text-sm text-ink-600">No payment proof uploaded.</p>
          )}
        </div>

        <div className="flex flex-col gap-4 overflow-y-auto p-6">
          <div>
            <h2 id="proof-modal-title" className="text-lg font-semibold text-ink-900">
              Review Payment
            </h2>
            <p className="font-mono text-xs text-ink-500">{order.orderNumber}</p>
          </div>

          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-ink-600">Guest</dt>
              <dd className="text-right font-medium text-ink-900">{order.user.name}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-600">Room</dt>
              <dd className="text-right text-ink-900">
                {order.room.property.name} · {order.room.name}
              </dd>
            </div>
            {order.proofUploadedAt && (
              <div className="flex justify-between gap-4">
                <dt className="text-ink-600">Uploaded</dt>
                <dd className="text-right text-ink-900">{formatDateTime(order.proofUploadedAt)} WIB</dd>
              </div>
            )}
            <div className="flex justify-between gap-4 border-t border-outline pt-2">
              <dt className="font-semibold text-ink-900">Amount due</dt>
              <dd className="font-bold text-primary-600">{formatRupiah(order.totalPrice)}</dd>
            </div>
          </dl>

          <p className="rounded-lg bg-surface-50 p-3 text-xs text-ink-600">
            Make sure the transferred amount matches and the funds have arrived in your account
            before accepting.
          </p>

          {mode === "reject" && (
            <label className="space-y-1">
              <span className="text-sm font-medium text-ink-900">Reason for rejection</span>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={3}
                maxLength={300}
                autoFocus
                placeholder="e.g. Transfer amount is less than the total"
                className="w-full rounded-lg border border-outline px-3 py-2 text-sm text-ink-900 focus:border-primary-600 focus:outline-none"
              />
              <span className="block text-xs text-ink-500">
                The guest will see this reason and the booking returns to Awaiting Payment with a
                new 1-hour deadline.
              </span>
            </label>
          )}

          {error && <p className="rounded-lg bg-danger-50 p-3 text-sm text-danger-600">{error}</p>}

          <div className="mt-auto flex gap-2">
            {mode === "review" ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setMode("reject");
                    setError(null);
                  }}
                  disabled={isSubmitting}
                  className="flex-1 rounded-lg border border-outline bg-white py-2.5 text-sm font-medium text-danger-600 hover:border-danger-600"
                >
                  Reject
                </button>
                <button
                  type="button"
                  onClick={handleAccept}
                  disabled={isSubmitting}
                  className="flex-1 rounded-lg bg-primary-600 py-2.5 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-60"
                >
                  {isSubmitting ? "Accepting..." : "Accept Payment"}
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setMode("review");
                    setError(null);
                  }}
                  disabled={isSubmitting}
                  className="flex-1 rounded-lg border border-outline bg-white py-2.5 text-sm font-medium text-ink-900 hover:bg-surface-50"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleReject}
                  disabled={isSubmitting}
                  className="flex-1 rounded-lg bg-danger-600 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {isSubmitting ? "Rejecting..." : "Confirm Reject"}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
