import { Suspense } from "react";
import Link from "next/link";
import { apiServer } from "@/lib/api-server";
import type { TenantOrderListResponse, TransactionStatus } from "@/types/transaction";
import OrderTable from "@/components/dashboard/tenant/orders/OrderTable";
import TenantOrderFilters from "@/components/dashboard/tenant/orders/TenantOrderFilters";

const TABS: { key: TransactionStatus | "ALL"; label: string }[] = [
  { key: "ALL", label: "All" },
  { key: "WAITING_CONFIRMATION", label: "Needs Review" },
  { key: "WAITING_PAYMENT", label: "Awaiting Payment" },
  { key: "PROCESSED", label: "Confirmed" },
  { key: "CANCELLED", label: "Canceled" },
];

const FILTER_KEYS = ["status", "search", "propertyId", "from", "to", "page"] as const;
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
  return qs ? `/tenant/orders?${qs}` : "/tenant/orders";
}

export default function TenantOrdersPage(props: PageProps<"/tenant/orders">) {
  return (
    <main className="min-h-screen bg-surface-50">
      <div className="mx-auto max-w-6xl space-y-6 px-6 py-10">
        <div>
          <nav className="flex gap-4">
            <Link href="/tenant/properties" className="font-semibold text-ink-900">My Properties</Link>
            <Link href="/tenant/reviews" className="font-semibold text-ink-900">Guest Reviews</Link>
          </nav>
          <h1 className="text-3xl font-bold text-ink-900">Orders</h1>
          <p className="mt-1 text-ink-600">
            Review payment proofs and manage bookings for your properties.
          </p>
        </div>
        <Suspense fallback={<p className="text-ink-600">Loading orders...</p>}>
          <OrdersContent searchParams={props.searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function OrdersContent({
  searchParams,
}: {
  searchParams: PageProps<"/tenant/orders">["searchParams"];
}) {
  const query = await searchParams;
  const filters: Filters = {};
  for (const key of FILTER_KEYS) {
    const value = first(query[key]);
    if (value) filters[key] = value;
  }

  const qs = new URLSearchParams(filters as Record<string, string>).toString();
  const result = await apiServer<TenantOrderListResponse>(`/tenant/transactions?${qs}`);

  if (!result.ok) {
    return <p className="rounded-xl bg-danger-50 p-4 text-sm text-danger-600">{result.message}</p>;
  }

  const { data: orders, meta, counts, properties } = result.data;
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

      <TenantOrderFilters properties={properties} />

      {orders.length === 0 ? (
        <div className="rounded-2xl border border-outline bg-white p-10 text-center">
          <p className="font-semibold text-ink-900">No orders found</p>
          <p className="mt-1 text-sm text-ink-600">
            Try another status, property, booking number, guest name, or date.
          </p>
        </div>
      ) : (
        <OrderTable orders={orders} />
      )}

      <div className="flex items-center justify-between text-sm">
        <p className="text-ink-600">
          Showing {start}–{end} of {meta.total} orders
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
