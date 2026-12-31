"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { apiFetch, ApiError } from "@/lib/api";

const RATINGS = [1, 2, 3, 4, 5];

export default function ReviewForm({ transactionId }: { transactionId: number }) {
  const router = useRouter();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (rating === 0) return setError("Pilih rating dulu");
    if (comment.trim().length < 5) return setError("Komentar minimal 5 karakter");

    setIsSubmitting(true);
    setError(null);
    try {
      await apiFetch("/reviews", {
        method: "POST",
        body: JSON.stringify({ transactionId, rating, comment }),
      });
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Gagal mengirim review");
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <fieldset>
        <legend className="text-sm text-ink-600">How was your stay?</legend>
        <div className="mt-1 flex gap-1">
          {RATINGS.map((value) => (
            <label key={value} className="cursor-pointer">
              <input
                type="radio"
                name="rating"
                value={value}
                checked={rating === value}
                onChange={() => setRating(value)}
                aria-label={`${value} out of 5 stars`}
                className="peer sr-only"
              />
              <span
                aria-hidden="true"
                className={`block rounded px-1 text-3xl leading-none peer-focus-visible:outline-2 peer-focus-visible:outline-primary-600 ${
                  value <= rating ? "text-primary-600" : "text-outline"
                }`}
              >
                ★
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <label className="block space-y-1">
        <span className="text-sm text-ink-600">Your comment</span>
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={4}
          maxLength={1000}
          placeholder="Share what you liked about your stay"
          className="w-full rounded-lg border border-outline bg-white px-3 py-2 text-sm text-ink-900 focus:border-primary-600 focus:outline-none"
        />
      </label>

      {error && <p className="rounded-lg bg-danger-50 p-3 text-sm text-danger-600">{error}</p>}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-ink-500">You can only review once per booking.</p>
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-60"
        >
          {isSubmitting ? "Sending..." : "Submit Review"}
        </button>
      </div>
    </form>
  );
}
