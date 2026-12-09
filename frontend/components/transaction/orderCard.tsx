import Link from "next/link";
import type { TransactionListItem } from "@/types/transaction";
import { countNights, formatRupiah, formatStayRange, plural } from "@/lib/format";
import StatusBadge from "./statusBadge";

function OrderAction({ order }: { order: TransactionListItem }) {
  const detailHref = `/transactions/${order.id}`;
  const linkClass =
    "rounded-lg border border-outline px-4 py-2 text-sm font-medium text-ink-900 hover:bg-surface-50";

  if (order.status === "WAITING_PAYMENT") {
    return (
      <Link
        href={detailHref}
        className="rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700"
      >
        Pay Now
      </Link>
    );
  }

  if (order.canReview) {
    // TODO: arahkan ke form review setelah fitur review dibuat
    return (
      <Link href={detailHref} className={linkClass}>
        Write a Review
      </Link>
    );
  }

  return (
    <Link href={detailHref} className={linkClass}>
      View Details
    </Link>
  );
}

export default function OrderCard({ order }: { order: TransactionListItem }) {
  const nights = countNights(order.checkIn, order.checkOut);
  const image = order.room.property.images[0];

  return (
    <article className="flex flex-col gap-4 rounded-2xl border border-outline bg-white p-5 md:flex-row md:items-center">
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt="" className="h-20 w-28 shrink-0 rounded-xl object-cover" />
      ) : (
        <div className="h-20 w-28 shrink-0 rounded-xl bg-surface-100" />
      )}

      <div className="flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-mono text-xs text-ink-500">{order.orderNumber}</p>
          <StatusBadge status={order.status} />
        </div>
        <h3 className="font-semibold text-ink-900">{order.room.property.name}</h3>
        <p className="text-sm text-ink-600">
          {order.room.name} · {formatStayRange(order.checkIn, order.checkOut)} ·{" "}
          {plural(nights, "night")} · {plural(order.guests, "guest")}
        </p>
      </div>

      <div className="flex flex-col items-start gap-2 md:items-end">
        <p className="text-xs text-ink-500">Total</p>
        <p className="font-bold text-primary-600">{formatRupiah(order.totalPrice)}</p>
        <OrderAction order={order} />
      </div>
    </article>
  );
}
