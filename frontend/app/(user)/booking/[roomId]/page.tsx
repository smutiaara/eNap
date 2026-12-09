import { Suspense } from "react";
import Link from "next/link";
import BookingForm from "@/components/transaction/bookingForm";
import BookingStepper from "@/components/transaction/bookingStepper";
import { apiServer } from "@/lib/api-server";
import type { BookingQuote } from "@/types/transaction";
import type { User } from "@/types/user";

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default function BookingPage(props: PageProps<"/booking/[roomId]">) {
  return (
    <main className="min-h-screen bg-surface-50">
      <div className="mx-auto max-w-6xl px-6 py-10">
        <h1 className="text-3xl font-bold text-ink-900">Booking Confirmation</h1>
        <p className="mt-1 text-ink-600">Review your stay details and choose a payment method.</p>

        <BookingStepper current={1} />

        {/* Bagian di atas tampil langsung; bagian yang butuh data backend
            "menyusul" di dalam Suspense (wajib karena cacheComponents aktif) */}
        <Suspense fallback={<p className="text-ink-600">Checking room availability...</p>}>
          <BookingContent {...props} />
        </Suspense>
      </div>
    </main>
  );
}

async function BookingContent({ params, searchParams }: PageProps<"/booking/[roomId]">) {
  const { roomId } = await params;
  const query = await searchParams;
  const checkIn = first(query.checkIn);
  const checkOut = first(query.checkOut);
  const guests = first(query.guests) ?? "1";

  if (!checkIn || !checkOut) {
    return (
      <Notice
        title="Choose your dates first"
        message="Pick check-in and check-out dates on the property page, then click Book Now."
      />
    );
  }

  const qs = new URLSearchParams({ roomId, checkIn, checkOut, guests });

  const [quoteResult, meResult] = await Promise.all([
    apiServer<{ data: BookingQuote }>(`/transactions/quote?${qs.toString()}`),
    apiServer<{ data: User }>("/users/me"),
  ]);

  if (!meResult.ok) {
    return <Notice title="Please log in to book" message={meResult.message} />;
  }
  const me = meResult.data.data;
  if (me.role !== "USER") {
    return <Notice title="Tenant accounts can't book" message="Log in with a guest account to book a stay." />;
  }
  if (!me.isVerified) {
    return (
      <Notice
        title="Verify your email to book"
        message="Your email is not verified yet. Check your inbox for the verification link."
      />
    );
  }
  if (!quoteResult.ok) {
    return <Notice title="This room can't be booked" message={quoteResult.message} />;
  }

  const quote = quoteResult.data.data;
  return (
    <div className="space-y-4">
      <Link
        href={`/properties/${quote.property.id}`}
        className="text-sm text-ink-600 hover:text-primary-600"
      >
        &lt; Back
      </Link>
      <BookingForm quote={quote} guest={{ name: me.name, email: me.email }} />
    </div>
  );
}

function Notice({ title, message }: { title: string; message: string }) {
  return (
    <div className="rounded-2xl border border-outline bg-white p-8 text-center">
      <h2 className="text-lg font-semibold text-ink-900">{title}</h2>
      <p className="mt-1 text-sm text-ink-600">{message}</p>
      <Link
        href="/properties"
        className="mt-4 inline-block rounded-xl bg-primary-600 px-5 py-2 text-sm font-semibold text-white hover:bg-primary-700"
      >
        Find Stays
      </Link>
    </div>
  );
}
