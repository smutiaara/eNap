import type { ReactNode } from "react";
import type { BookingQuote } from "@/types/transaction";
import { formatRupiah, formatShortDate, plural } from "@/lib/format";

type Props = {
  quote: BookingQuote;
  children?: ReactNode;
};

export default function PriceSummary({ quote, children }: Props) {
  return (
    <aside className="h-fit space-y-5 rounded-2xl border border-outline bg-white p-6 lg:sticky lg:top-6">
      <div className="flex gap-4">
        <div className="h-16 w-16 shrink-0 rounded-xl bg-surface-100" />
        <div>
          <p className="text-xs font-medium text-primary-600">Villa</p>
          <h2 className="font-semibold text-ink-900">{quote.property.name}</h2>
          <p className="text-sm text-ink-600">
            {quote.room.name} · {quote.property.city}
          </p>
        </div>
      </div>

      <div className="space-y-2 border-t border-outline pt-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">
          Price breakdown per night
        </p>
        {quote.breakdown.map((night) => (
          <div key={night.date} className="flex items-center justify-between text-sm">
            <span className="text-ink-600">
              {formatShortDate(night.date)}
              {night.isPeak && (
                <span className="ml-2 rounded-full bg-accent-100 px-2 py-0.5 text-xs text-accent-800">
                  Peak
                </span>
              )}
            </span>
            <span className="text-ink-900">{formatRupiah(night.price)}</span>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between border-t border-outline pt-4">
        <span className="font-semibold text-ink-900">
          Total ({plural(quote.nights, "night")})
        </span>
        <span className="text-lg font-bold text-primary-600">
          {formatRupiah(quote.totalPrice)}
        </span>
      </div>

      {children}
    </aside>
  );
}
