import { Suspense } from "react";
import Link from "next/link";
import { apiServer } from "@/lib/api-server";
import type { TransactionDetail } from "@/types/transaction";
import PaymentView from "@/components/transaction/paymentView";
import CanceledView from "@/components/transaction/canceledView";
import OrderDetailView from "@/components/transaction/orderDetailView";

export default function TransactionDetailPage(props: PageProps<"/transactions/[id]">) {
  return (
    <main className="min-h-screen bg-surface-50">
      <div className="mx-auto max-w-6xl px-6 py-10">
        <Suspense fallback={<p className="text-ink-600">Loading booking...</p>}>
          <DetailContent {...props} />
        </Suspense>
      </div>
    </main>
  );
}

async function DetailContent({ params, searchParams }: PageProps<"/transactions/[id]">) {
  const { id } = await params;
  const { sent, paid } = await searchParams;

  const result = await apiServer<{ data: TransactionDetail }>(
    `/transactions/${encodeURIComponent(id)}`,
  );

  if (!result.ok) {
    return (
      <div className="rounded-2xl border border-outline bg-white p-8 text-center">
        <h1 className="text-lg font-semibold text-ink-900">Booking not found</h1>
        <p className="mt-1 text-sm text-ink-600">{result.message}</p>
        <Link
          href="/transactions"
          className="mt-4 inline-block rounded-xl bg-primary-600 px-5 py-2 text-sm font-semibold text-white"
        >
          View My Bookings
        </Link>
      </div>
    );
  }

  const trx = result.data.data;
  if (trx.status === "WAITING_PAYMENT") return <PaymentView trx={trx} />;
  if (trx.status === "CANCELLED") return <CanceledView trx={trx} />;
  return <OrderDetailView trx={trx} justSent={sent === "1"} justPaid={paid === "1"} />;
}
