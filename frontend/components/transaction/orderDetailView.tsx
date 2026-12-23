import Link from "next/link";
import type { TransactionDetail } from "@/types/transaction";
import { formatDateTime, formatStayDate, plural } from "@/lib/format";
import { detailToSummary } from "@/lib/transaction";
import PriceSummary from "./priceSummary";
import BookingStepper from "./bookingStepper";
import StatusBadge from "./statusBadge";
import ReviewContent from "@/components/reviews/reviewContent";
import ReviewForm from "@/components/reviews/reviewForm";

const METHOD_LABEL = {
  MANUAL_TRANSFER: "Manual bank transfer",
  PAYMENT_GATEWAY: "Payment gateway (Midtrans)",
} as const;

export default function OrderDetailView({
  trx,
  justSent,
  justPaid = false,
}: {
  trx: TransactionDetail;
  justSent: boolean;
  justPaid?: boolean;
}) {
  const property = trx.room.property;

  return (
    <div className="space-y-6">
      {justPaid && trx.status === "PROCESSED" && (
        <div className="rounded-2xl border border-success-600 bg-success-50 p-5">
          <p className="font-semibold text-success-600">Payment successful!</p>
          <p className="text-sm text-ink-700">
            Your booking is confirmed. We&apos;ve emailed you the booking details and check-in
            instructions.
          </p>
        </div>
      )}

      {justSent && trx.status === "WAITING_CONFIRMATION" && (
        <div className="rounded-2xl border border-success-600 bg-success-50 p-5">
          <p className="font-semibold text-success-600">Payment proof sent!</p>
          <p className="text-sm text-ink-700">
            The tenant will review your payment. We&apos;ll email you a confirmation with check-in
            details once the payment is accepted. Verification usually takes up to 24 hours.
          </p>
        </div>
      )}

      <Link href="/transactions" className="text-sm text-ink-600 hover:text-primary-600">
        &lt; Back
      </Link>

      <div>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-mono text-2xl font-bold text-ink-900">{trx.orderNumber}</h1>
          <StatusBadge status={trx.status} />
        </div>
        <p className="mt-1 text-sm text-ink-600">
          Booked {formatDateTime(trx.createdAt)} · {METHOD_LABEL[trx.paymentMethod]}
        </p>
      </div>

      <BookingStepper current={3} allDone={trx.status === "PROCESSED"} />

      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          {(trx.canReview || trx.review) && (
            <section id="review" className="rounded-2xl border border-outline bg-white p-6">
              <h2 className="mb-4 font-semibold text-ink-900">
                {trx.review ? "Your review" : "Write a review"}
              </h2>
              {trx.review ? (
                <ReviewContent review={trx.review} />
              ) : (
                <ReviewForm transactionId={trx.id} />
              )}
            </section>
          )}

          <section className="rounded-2xl border border-outline bg-white p-6">
            <h2 className="mb-4 font-semibold text-ink-900">Stay details</h2>
            <dl className="grid grid-cols-2 gap-4 text-sm">
              <div className="col-span-2">
                <dt className="text-xs text-ink-500">Villa</dt>
                <dd className="font-medium text-ink-900">{property.name}</dd>
                <dd className="text-ink-600">
                  {property.address}, {property.city}, {property.province}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-500">Room</dt>
                <dd className="font-medium text-ink-900">{trx.room.name}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink-500">Guests</dt>
                <dd className="font-medium text-ink-900">{plural(trx.guests, "guest")}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink-500">Check-in</dt>
                <dd className="font-medium text-ink-900">{formatStayDate(trx.checkIn)} · 14:00</dd>
              </div>
              <div>
                <dt className="text-xs text-ink-500">Check-out</dt>
                <dd className="font-medium text-ink-900">{formatStayDate(trx.checkOut)} · 12:00</dd>
              </div>
            </dl>
          </section>

          {trx.paymentProofUrl && (
            <section className="space-y-3 rounded-2xl border border-outline bg-white p-6">
              <h2 className="font-semibold text-ink-900">Payment proof</h2>
              <div className="flex items-center justify-between rounded-xl bg-surface-50 p-4 text-sm">
                <p className="text-ink-600">
                  {trx.proofUploadedAt ? `Sent ${formatDateTime(trx.proofUploadedAt)}` : "Sent"}
                </p>
                <a
                  href={trx.paymentProofUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-primary-600 hover:underline"
                >
                  View
                </a>
              </div>
              <p className="text-xs text-ink-500">
                Proof has been sent, so the booking can no longer be canceled. Contact the tenant
                if you have any issues.
              </p>
            </section>
          )}
        </div>

        <PriceSummary quote={detailToSummary(trx)} />
      </div>
    </div>
  );
}
