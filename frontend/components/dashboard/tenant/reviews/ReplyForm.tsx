"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { apiFetch, ApiError } from "@/lib/api";

export default function ReplyForm({ reviewId }: { reviewId: number }) {
  const router = useRouter();
  const [reply, setReply] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (reply.trim().length < 2) return setError("Balasan minimal 2 karakter");

    setIsSubmitting(true);
    setError(null);
    try {
      await apiFetch(`/tenant/reviews/${reviewId}/reply`, {
        method: "PATCH",
        body: JSON.stringify({ reply }),
      });
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Gagal mengirim balasan");
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <label className="block space-y-1">
        <span className="text-sm text-ink-600">Your reply</span>
        <textarea
          value={reply}
          onChange={(e) => setReply(e.target.value)}
          rows={2}
          maxLength={1000}
          placeholder="Write a reply to your guest"
          className="w-full rounded-lg border border-outline bg-white px-3 py-2 text-sm text-ink-900 focus:border-primary-600 focus:outline-none"
        />
      </label>

      {error && <p className="rounded-lg bg-danger-50 p-3 text-sm text-danger-600">{error}</p>}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-ink-500">You can only reply once per review.</p>
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-60"
        >
          {isSubmitting ? "Sending..." : "Send Reply"}
        </button>
      </div>
    </form>
  );
}
