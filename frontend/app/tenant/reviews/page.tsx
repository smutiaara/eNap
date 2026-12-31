import { Suspense } from "react";
import Link from "next/link";
import { apiServer } from "@/lib/api-server";
import type { TenantReview, TenantReviewListResponse } from "@/types/review";
import { formatStayRange } from "@/lib/format";
import ReviewContent from "@/components/reviews/reviewContent";
import ReplyForm from "@/components/dashboard/tenant/reviews/ReplyForm";

export default function TenantReviewsPage(props: PageProps<"/tenant/reviews">) {
  return (
    <main className="min-h-screen bg-surface-50">
      <div className="mx-auto max-w-4xl space-y-6 px-6 py-10">
        <div>
          <Link href="/tenant/orders" className="text-sm text-ink-600 hover:text-primary-600">
            &lt; Back to Orders
          </Link>
          <h1 className="mt-2 text-3xl font-bold text-ink-900">Guest Reviews</h1>
          <p className="mt-1 text-ink-600">Read and reply to reviews for your properties.</p>
        </div>
        <Suspense fallback={<p className="text-ink-600">Loading reviews...</p>}>
          <ReviewsContent searchParams={props.searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function ReviewsContent({
  searchParams,
}: {
  searchParams: PageProps<"/tenant/reviews">["searchParams"];
}) {
  const { page } = await searchParams;
  const currentPage = typeof page === "string" ? page : "1";
  const result = await apiServer<TenantReviewListResponse>(
    `/tenant/reviews?page=${encodeURIComponent(currentPage)}`,
  );

  if (!result.ok) {
    return <p className="rounded-xl bg-danger-50 p-4 text-sm text-danger-600">{result.message}</p>;
  }

  const { data: reviews, meta } = result.data;
  if (reviews.length === 0) {
    return (
      <div className="rounded-2xl border border-outline bg-white p-10 text-center">
        <p className="font-semibold text-ink-900">No reviews yet</p>
        <p className="mt-1 text-sm text-ink-600">Guest reviews will appear here after check-out.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {reviews.map((review) => (
        <ReviewItem key={review.id} review={review} />
      ))}
      <Pagination page={meta.page} totalPages={meta.totalPages} />
    </div>
  );
}

function ReviewItem({ review }: { review: TenantReview }) {
  const { transaction } = review;
  return (
    <article className="space-y-4 rounded-2xl border border-outline bg-white p-6">
      <div>
        <h2 className="font-semibold text-ink-900">{review.user.name}</h2>
        <p className="text-sm text-ink-600">
          {review.property.name} · {formatStayRange(transaction.checkIn, transaction.checkOut)}
        </p>
        <p className="font-mono text-xs text-ink-500">{transaction.orderNumber}</p>
      </div>
      <ReviewContent review={review} />
      {!review.tenantReply && <ReplyForm reviewId={review.id} />}
    </article>
  );
}

function Pagination({ page, totalPages }: { page: number; totalPages: number }) {
  if (totalPages <= 1) return null;
  const linkClass =
    "rounded-lg border border-outline bg-white px-3 py-1.5 text-ink-900 hover:bg-surface-100";
  return (
    <nav aria-label="Reviews pages" className="flex items-center justify-end gap-2 text-sm">
      {page > 1 && (
        <Link href={`/tenant/reviews?page=${page - 1}`} className={linkClass}>
          Previous
        </Link>
      )}
      <span className="text-ink-700">
        {page} / {totalPages}
      </span>
      {page < totalPages && (
        <Link href={`/tenant/reviews?page=${page + 1}`} className={linkClass}>
          Next
        </Link>
      )}
    </nav>
  );
}
