import Link from "next/link";
import type { TransactionDetail } from "@/types/transaction";
import { formatDateTime } from "@/lib/format";
import { detailToSummary } from "@/lib/transaction";
import PriceSummary from "./priceSummary";
import BookingStepper from "./bookingStepper";
import StatusBadge from "./statusBadge";
import Countdown from "./countdown";
import CopyButton from "./copyButton";
import UploadProofForm from "./uploadProofForm";
import CancelOrderButton from "./cancelOrderButton";
import MidtransPayButton from "./midtransPayButton";

export default function PaymentView({ trx }: { trx: TransactionDetail }) {
  const tenant = trx.room.property.tenant;
  const isManual = trx.paymentMethod === "MANUAL_TRANSFER";
  const wasRejected = Boolean(trx.rejectionReason);
  const canCancel = !trx.paymentProofUrl;

  return (
    <div className="space-y-6">
      <Link href="/transactions" className="text-sm text-ink-600 hover:text-primary-600">
        &lt; Back
      </Link>

      <div>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-bold text-ink-900">Complete Your Payment</h1>
          <StatusBadge status={trx.status} />
        </div>
        <p className="mt-1 text-sm text-ink-600">
          Booking no. {trx.orderNumber} · created {formatDateTime(trx.createdAt)}
        </p>
      </div>

      <BookingStepper current={2} />

      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <section className="flex flex-col gap-4 rounded-2xl bg-accent-100 p-6 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="font-semibold text-accent-800">Payment time left</p>
              <p className="text-sm text-accent-800">
                {isManual ? "Proof upload deadline" : "Payment deadline"}:{" "}
                {formatDateTime(trx.paymentDeadline)} WIB. After that, the booking is
                automatically canceled.
              </p>
            </div>
            <Countdown deadline={trx.paymentDeadline} />
          </section>

          {wasRejected && (
            <div className="space-y-1 rounded-xl bg-danger-50 p-4 text-sm text-danger-600">
              <p className="font-semibold">Your previous payment proof was rejected</p>
              <p>
                Reason from the tenant: <span className="italic">&ldquo;{trx.rejectionReason}&rdquo;</span>
              </p>
              <p>Please upload the correct proof before the deadline.</p>
            </div>
          )}

          {isManual ? (
            <>
              <section className="space-y-4 rounded-2xl border border-outline bg-white p-6">
                <h2 className="font-semibold text-ink-900">1. Transfer to the tenant&apos;s account</h2>
                {tenant.bankAccountNumber ? (
                  <div className="flex items-center justify-between rounded-xl bg-surface-50 p-4">
                    <div>
                      <p className="text-sm text-ink-600">
                        {tenant.bankName} · acc. name {tenant.bankAccountName}
                      </p>
                      <p className="font-mono text-lg font-semibold text-ink-900">
                        {tenant.bankAccountNumber}
                      </p>
                    </div>
                    <CopyButton text={tenant.bankAccountNumber} />
                  </div>
                ) : (
                  <p className="rounded-xl bg-surface-50 p-4 text-sm text-ink-600">
                    The tenant hasn&apos;t added bank details yet. Please contact the tenant.
                  </p>
                )}
              </section>

              <section className="space-y-4 rounded-2xl border border-outline bg-white p-6">
                <h2 className="font-semibold text-ink-900">2. Upload payment proof</h2>
                <UploadProofForm transactionId={trx.id} />
              </section>
            </>
          ) : (
            <section className="space-y-4 rounded-2xl border border-outline bg-white p-6">
              <div>
                <h2 className="font-semibold text-ink-900">Pay with Midtrans</h2>
                <p className="mt-1 text-sm text-ink-600">
                  Choose e-wallet, virtual account, or card in the Midtrans window. Your booking is
                  confirmed automatically once the payment succeeds.
                </p>
              </div>
              <MidtransPayButton transactionId={trx.id} />
            </section>
          )}

          {canCancel && (
            <div className="space-y-2">
              <CancelOrderButton transactionId={trx.id} />
              <p className="text-center text-xs text-ink-500">
                {isManual
                  ? "Bookings can only be canceled before the payment proof is sent."
                  : "Bookings can only be canceled before the payment is completed."}
              </p>
            </div>
          )}
        </div>

        <PriceSummary quote={detailToSummary(trx)}>
          <div className="flex justify-between border-t border-outline pt-4 text-sm">
            <span className="text-ink-600">Booking no.</span>
            <span className="font-mono font-medium text-ink-900">{trx.orderNumber}</span>
          </div>
        </PriceSummary>
      </div>
    </div>
  );
}
