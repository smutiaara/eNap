import { Suspense } from "react";
import Link from "next/link";
import { apiServer } from "@/lib/api-server";
import type { TransactionListResponse, TransactionStatus } from "@/types/transaction";
import OrderCard from "@/components/transaction/orderCard";
import OrderFilters from "@/components/transaction/orderFilters";

const TABS: { key: TransactionStatus | "ALL"; label: string }[] = [
  { key: "ALL", label: "All" },
  { key: "WAITING_PAYMENT", label: "Awaiting Payment" },
  { key: "WAITING_CONFIRMATION", label: "Awaiting Confirmation" },
  { key: "PROCESSED", label: "Confirmed" },
  { key: "CANCELLED", label: "Canceled" },
];

const FILTER_KEYS = ["status", "orderNumber", "from", "to", "page"] as const;
type Filters = Partial<Record<(typeof FILTER_KEYS)[number], string>>;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function buildHref(current: Filters, changes: Filters) {
  const merged = { ...current, ...changes };
  const params = new URLSearchParams();
  for (const key of FILTER_KEYS) {
    const value = merged[key];
    if (value) params.set(key, value);
  }
  const qs = params.toString();
  return qs ? `/transactions?${qs}` : "/transactions";
}

export default function TransactionsPage(props: PageProps<"/transactions">) {
  return (
    <main className="min-h-screen bg-surface-50">
      <div className="mx-auto max-w-5xl space-y-6 px-6 py-10">
        <div>
          <h1 className="text-3xl font-bold text-ink-900">My Bookings</h1>
          <p className="mt-1 text-ink-600">Track your payment status and stay history.</p>
        </div>
        <Suspense fallback={<p className="text-ink-600">Loading bookings...</p>}>
          <OrdersContent searchParams={props.searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function OrdersContent({
  searchParams,
}: {
  searchParams: PageProps<"/transactions">["searchParams"];
}) {
  const query = await searchParams;
  const filters: Filters = {};
  for (const key of FILTER_KEYS) {
    const value = first(query[key]);
    if (value) filters[key] = value;
  }

  const qs = new URLSearchParams(filters as Record<string, string>).toString();
  const result = await apiServer<TransactionListResponse>(`/transactions?${qs}`);

  if (!result.ok) {
    return <p className="rounded-xl bg-danger-50 p-4 text-sm text-danger-600">{result.message}</p>;
  }

  const { data: orders, meta, counts } = result.data;
  const activeTab = filters.status ?? "ALL";
  const start = meta.total === 0 ? 0 : (meta.page - 1) * meta.limit + 1;
  const end = Math.min(meta.page * meta.limit, meta.total);

  return (
    <div className="space-y-6">
      <nav className="flex flex-wrap gap-2">
        {TABS.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <Link
              key={tab.key}
              href={buildHref(filters, {
                status: tab.key === "ALL" ? undefined : tab.key,
                page: undefined,
              })}
              className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition ${
                isActive
                  ? "bg-primary-600 text-white"
                  : "border border-outline bg-white text-ink-700 hover:bg-surface-100"
              }`}
            >
              {tab.label}
              <span
                className={`rounded-full px-2 text-xs ${
                  isActive ? "bg-white/20" : "bg-surface-100 text-ink-600"
                }`}
              >
                {counts[tab.key]}
              </span>
            </Link>
          );
        })}
      </nav>

      <OrderFilters />

      {orders.length === 0 ? (
        <div className="rounded-2xl border border-outline bg-white p-10 text-center">
          <p className="font-semibold text-ink-900">No bookings found</p>
          <p className="mt-1 text-sm text-ink-600">Try another status, booking number, or date.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => (
            <OrderCard key={order.id} order={order} />
          ))}
        </div>
      )}

      <div className="flex items-center justify-between text-sm">
        <p className="text-ink-600">
          Showing {start}–{end} of {meta.total} bookings
        </p>
        <div className="flex items-center gap-2">
          {meta.page > 1 ? (
            <Link
              href={buildHref(filters, { page: String(meta.page - 1) })}
              className="rounded-lg border border-outline bg-white px-3 py-1.5 hover:bg-surface-100"
            >
              Previous
            </Link>
          ) : (
            <span className="rounded-lg border border-outline px-3 py-1.5 text-ink-500 opacity-50">
              Previous
            </span>
          )}
          <span className="text-ink-700">
            {meta.page} / {meta.totalPages}
          </span>
          {meta.page < meta.totalPages ? (
            <Link
              href={buildHref(filters, { page: String(meta.page + 1) })}
              className="rounded-lg border border-outline bg-white px-3 py-1.5 hover:bg-surface-100"
            >
              Next
            </Link>
          ) : (
            <span className="rounded-lg border border-outline px-3 py-1.5 text-ink-500 opacity-50">
              Next
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
