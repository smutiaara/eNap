"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { BookingQuote, PaymentMethod, Transaction } from "@/types/transaction";
import { apiFetch, ApiError } from "@/lib/api";
import { formatStayDate, plural } from "@/lib/format";
import PriceSummary from "./priceSummary";

type Props = {
  quote: BookingQuote;
  guest: { name: string; email: string };
};

const PAYMENT_OPTIONS: { value: PaymentMethod; title: string; description: string }[] = [
  {
    value: "MANUAL_TRANSFER",
    title: "Manual bank transfer",
    description: "Transfer to the tenant's account, then upload your payment proof.",
  },
  {
    value: "PAYMENT_GATEWAY",
    title: "Payment gateway",
    description: "Pay automatically via e-wallet, VA, or card (Midtrans).",
  },
];

export default function BookingForm({ quote, guest }: Props) {
  const router = useRouter();
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("MANUAL_TRANSFER");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit() {
    setIsSubmitting(true);
    setError(null);

    try {
      const { data } = await apiFetch<{ data: Transaction }>("/transactions", {
        method: "POST",
        body: JSON.stringify({
          roomId: quote.room.id,
          checkIn: quote.checkIn,
          checkOut: quote.checkOut,
          guests: quote.guests,
          paymentMethod,
        }),
      });
      router.push(`/transactions/${data.id}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Gagal membuat pesanan, coba lagi");
      setIsSubmitting(false);
    }
  }

  const stayRows = [
    { label: "Check-in", value: formatStayDate(quote.checkIn) },
    { label: "Check-out", value: formatStayDate(quote.checkOut) },
    { label: "Duration", value: plural(quote.nights, "night") },
    { label: "Guests", value: plural(quote.guests, "guest") },
  ];

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
      <div className="space-y-6">
        <section className="rounded-2xl border border-outline bg-white p-6">
          <h2 className="mb-4 font-semibold text-ink-900">Stay details</h2>
          <dl className="grid grid-cols-2 gap-4">
            {stayRows.map((row) => (
              <div key={row.label}>
                <dt className="text-xs text-ink-500">{row.label}</dt>
                <dd className="font-medium text-ink-900">{row.value}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-4 rounded-xl bg-surface-50 p-4">
            <p className="font-medium text-ink-900">{quote.room.name}</p>
            <p className="text-sm text-ink-600">Up to {plural(quote.room.maxGuests, "guest")}</p>
          </div>
        </section>

        <section className="rounded-2xl border border-outline bg-white p-6">
          <h2 className="mb-4 font-semibold text-ink-900">Guest details</h2>
          <dl className="grid grid-cols-2 gap-4">
            <div>
              <dt className="text-xs text-ink-500">Full name</dt>
              <dd className="font-medium text-ink-900">{guest.name}</dd>
            </div>
            <div>
              <dt className="text-xs text-ink-500">Email</dt>
              <dd className="font-medium text-ink-900">{guest.email}</dd>
            </div>
          </dl>
          <p className="mt-3 text-xs text-ink-500">
            Taken from your account profile. Booking confirmation will be sent to this email.
          </p>
        </section>

        <section className="rounded-2xl border border-outline bg-white p-6">
          <h2 className="mb-4 font-semibold text-ink-900">Payment method</h2>
          <div className="space-y-3">
            {PAYMENT_OPTIONS.map((option) => {
              const isSelected = paymentMethod === option.value;
              return (
                <label
                  key={option.value}
                  className={`flex cursor-pointer gap-3 rounded-xl border p-4 transition ${
                    isSelected
                      ? "border-primary-600 bg-primary-50"
                      : "border-outline hover:bg-surface-50"
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value={option.value}
                    checked={isSelected}
                    onChange={() => setPaymentMethod(option.value)}
                    className="mt-1 accent-primary-600"
                  />
                  <span>
                    <span className="block font-medium text-ink-900">{option.title}</span>
                    <span className="block text-sm text-ink-600">{option.description}</span>
                  </span>
                </label>
              );
            })}
          </div>
        </section>

        <div className="rounded-xl bg-accent-100 p-4 text-sm text-accent-800">
          <p className="font-semibold">Complete payment within 1 hour</p>
          <p>
            After the booking is created, you have 1 hour to complete the payment. After that,
            the booking is automatically canceled.
          </p>
        </div>
      </div>

      <PriceSummary quote={quote}>
        {error && (
          <p className="rounded-lg bg-danger-50 p-3 text-sm text-danger-600">{error}</p>
        )}
        <button
          type="button"
          onClick={handleSubmit}
          disabled={isSubmitting}
          className="w-full rounded-xl bg-primary-600 py-3 font-semibold text-white transition hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? "Creating booking..." : "Create Booking"}
        </button>
      </PriceSummary>
    </div>
  );
}
