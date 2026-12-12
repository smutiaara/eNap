"use client";

import { useEffect, type ReactNode } from "react";

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  description?: ReactNode;
  confirmLabel: string;
  submittingLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "primary";
  isSubmitting?: boolean;
  error?: string | null;
  onConfirm: () => void;
  onClose: () => void;
  children?: ReactNode;
};

// Pop-up konfirmasi yang dipakai ulang (cancel oleh user, cancel/terima/tolak oleh tenant).
export default function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  submittingLabel = "Processing...",
  cancelLabel = "Back",
  tone = "danger",
  isSubmitting = false,
  error,
  onConfirm,
  onClose,
  children,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSubmitting) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, isSubmitting, onClose]);

  if (!open) return null;

  const confirmClass =
    tone === "danger" ? "bg-danger-600 hover:opacity-90" : "bg-primary-600 hover:bg-primary-700";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={() => !isSubmitting && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-6 shadow-xl"
      >
        <div className="space-y-1">
          <h2 id="confirm-dialog-title" className="text-lg font-semibold text-ink-900">
            {title}
          </h2>
          {description && <div className="text-sm text-ink-600">{description}</div>}
        </div>

        {children}

        {error && <p className="rounded-lg bg-danger-50 p-3 text-sm text-danger-600">{error}</p>}

        <div className="flex gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="flex-1 rounded-lg border border-outline bg-white py-2.5 text-sm font-medium text-ink-900 hover:bg-surface-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isSubmitting}
            className={`flex-1 rounded-lg py-2.5 text-sm font-semibold text-white disabled:opacity-60 ${confirmClass}`}
          >
            {isSubmitting ? submittingLabel : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
