import type { Review } from "@/types/review";
import { formatDateTime } from "@/lib/format";

// Isi review + balasan tenant, dipakai di detail pesanan user dan halaman review tenant
export default function ReviewContent({ review }: { review: Review }) {
  return (
    <div className="space-y-3 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <span
          role="img"
          aria-label={`${review.rating} out of 5 stars`}
          className="text-lg leading-none text-primary-600"
        >
          {"★".repeat(review.rating)}
          <span className="text-outline">{"★".repeat(5 - review.rating)}</span>
        </span>
        <span className="text-xs text-ink-500">{formatDateTime(review.createdAt)}</span>
      </div>

      <p className="whitespace-pre-line break-words text-ink-900">{review.comment}</p>

      {review.tenantReply && (
        <div className="rounded-xl bg-surface-50 p-4">
          <p className="text-xs text-ink-500">
            Reply from tenant
            {review.repliedAt && ` · ${formatDateTime(review.repliedAt)}`}
          </p>
          <p className="mt-1 whitespace-pre-line break-words text-ink-900">{review.tenantReply}</p>
        </div>
      )}
    </div>
  );
}
