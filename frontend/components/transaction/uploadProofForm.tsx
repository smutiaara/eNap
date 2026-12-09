"use client";

import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { useRouter } from "next/navigation";
import { apiFetch, ApiError } from "@/lib/api";

const MAX_SIZE = 1 * 1024 * 1024;
const ALLOWED_EXTENSIONS = [".jpg", ".jpeg", ".png"];

function validateFile(file: File): string | null {
  const name = file.name.toLowerCase();
  if (!ALLOWED_EXTENSIONS.some((ext) => name.endsWith(ext))) {
    return "Format file harus .jpg atau .png";
  }
  if (file.size > MAX_SIZE) return "Ukuran file maksimal 1MB";
  return null;
}

function formatSize(bytes: number) {
  return bytes < 1024 * 1024
    ? `${Math.round(bytes / 1024)} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export default function UploadProofForm({ transactionId }: { transactionId: number }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function pickFile(selected: File | undefined) {
    if (!selected) return;
    const message = validateFile(selected);
    setError(message);
    setFile(message ? null : selected);
  }

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    pickFile(e.target.files?.[0]);
    e.target.value = "";
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    pickFile(e.dataTransfer.files[0]);
  }

  async function handleSubmit() {
    if (!file) {
      setError("Pilih file bukti pembayaran dulu");
      return;
    }
    setIsSubmitting(true);
    setError(null);

    const formData = new FormData();
    formData.append("paymentProof", file);

    try {
      await apiFetch(`/transactions/${transactionId}/payment-proof`, {
        method: "PATCH",
        body: formData,
      });
      router.replace(`/transactions/${transactionId}?sent=1`);
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Upload gagal, coba lagi");
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-3">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`rounded-xl border-2 border-dashed p-6 text-center transition ${
          isDragging ? "border-primary-600 bg-primary-50" : "border-outline bg-surface-50"
        }`}
      >
        <p className="text-sm text-ink-600">
          Drag a file here or{" "}
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="font-semibold text-primary-600 hover:underline"
          >
            choose a file
          </button>
        </p>
        <p className="mt-1 text-xs text-ink-500">Format .jpg or .png · max 1MB</p>
        <input
          ref={inputRef}
          type="file"
          accept=".jpg,.jpeg,.png,image/jpeg,image/png"
          onChange={handleChange}
          className="hidden"
        />
      </div>

      {file && (
        <div className="flex items-center justify-between rounded-xl border border-outline bg-white p-3 text-sm">
          <div>
            <p className="font-medium text-ink-900">{file.name}</p>
            <p className="text-xs text-success-600">{formatSize(file.size)} · ready to send</p>
          </div>
          <button
            type="button"
            onClick={() => setFile(null)}
            className="text-xs text-ink-500 hover:text-danger-600"
          >
            Remove
          </button>
        </div>
      )}

      {error && <p className="rounded-lg bg-danger-50 p-3 text-sm text-danger-600">{error}</p>}

      <button
        type="button"
        onClick={handleSubmit}
        disabled={isSubmitting || !file}
        className="w-full rounded-xl bg-primary-600 py-3 font-semibold text-white transition hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSubmitting ? "Sending..." : "Send Payment Proof"}
      </button>
    </div>
  );
}
