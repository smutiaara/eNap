import Link from "next/link";
import type { TransactionDetail } from "@/types/transaction";
import { countNights, formatDateTime, formatStayRange, plural } from "@/lib/format";
import StatusBadge from "./statusBadge";

export default function CanceledView({ trx }: { trx: TransactionDetail }) {
  const isExpired = trx.cancelledBy === "SYSTEM";
  const nights = countNights(trx.checkIn, trx.checkOut);

  const rows = isExpired
    ? [
        { label: "Booking no.", value: trx.orderNumber },
        { label: "Payment deadline", value: formatDateTime(trx.paymentDeadline) },
        { label: "Status", value: "Automatically canceled by the system" },
      ]
    : [
        { label: "Booking no.", value: trx.orderNumber },
        { label: "Canceled on", value: trx.cancelledAt ? formatDateTime(trx.cancelledAt) : "-" },
        { label: "Canceled by", value: trx.cancelledBy === "TENANT" ? "Tenant" : "You (guest)" },
      ];

  return (
    <div className="mx-auto max-w-xl space-y-6 rounded-2xl border border-outline bg-white p-8 text-center">
      <div className="space-y-2">
        <StatusBadge status={trx.status} />
        <h1 className="text-2xl font-bold text-ink-900">
          {isExpired ? "Payment time expired" : "Booking canceled"}
        </h1>
        <p className="text-sm text-ink-600">
          {isExpired
            ? "Payment was not completed within 1 hour, so the booking was automatically canceled and the room is available again for other guests."
            : "Your booking was canceled before payment was sent. No charges were made and the room is available again for other guests."}
        </p>
      </div>

      <div className="space-y-3 rounded-xl border border-outline bg-surface-50 p-4 text-left text-sm">
        <div>
          <p className="font-medium text-ink-900">
            {trx.room.property.name} · {trx.room.name}
          </p>
          <p className="text-ink-600">
            {formatStayRange(trx.checkIn, trx.checkOut)} · {plural(nights, "night")} ·{" "}
            {plural(trx.guests, "guest")}
          </p>
        </div>
        <div className="space-y-2 border-t border-outline pt-3">
          {rows.map((row) => (
            <div key={row.label} className="flex justify-between gap-4">
              <span className="text-ink-600">{row.label}</span>
              <span className="text-right font-medium text-ink-900">{row.value}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex gap-3">
        <Link
          href="/transactions"
          className="flex-1 rounded-xl border border-outline py-3 font-semibold text-ink-900 hover:bg-surface-50"
        >
          View My Bookings
        </Link>
        <Link
          href={isExpired ? `/properties/${trx.room.property.id}` : "/properties"}
          className="flex-1 rounded-xl bg-primary-600 py-3 font-semibold text-white hover:bg-primary-700"
        >
          {isExpired ? "Book Again" : "Find Other Stays"}
        </Link>
      </div>
    </div>
  );
}
