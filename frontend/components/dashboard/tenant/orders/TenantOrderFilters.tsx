"use client";

import { useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";

type Props = { properties: { id: number; name: string }[] };

export default function TenantOrderFilters({ properties }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [search, setSearch] = useState(searchParams.get("search") ?? "");
  const [propertyId, setPropertyId] = useState(searchParams.get("propertyId") ?? "");
  const [from, setFrom] = useState(searchParams.get("from") ?? "");
  const [to, setTo] = useState(searchParams.get("to") ?? "");
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (from && to && from > to) {
      setError("'From date' tidak boleh setelah 'To date'");
      return;
    }
    setError(null);

    const params = new URLSearchParams(searchParams.toString());
    const values = { search: search.trim(), propertyId, from, to };
    for (const [key, value] of Object.entries(values)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    params.delete("page");
    router.push(`/tenant/orders?${params.toString()}`);
  }

  function handleReset() {
    setSearch("");
    setPropertyId("");
    setFrom("");
    setTo("");
    setError(null);
    const status = searchParams.get("status");
    router.push(status ? `/tenant/orders?status=${status}` : "/tenant/orders");
  }

  const inputClass =
    "w-full rounded-lg border border-outline bg-white px-3 py-2 text-sm text-ink-900 focus:border-primary-600 focus:outline-none";

  return (
    <form
      onSubmit={handleSubmit}
      className="grid gap-3 rounded-2xl border border-outline bg-white p-4 md:grid-cols-[2fr_1.5fr_1fr_1fr_auto]"
    >
      <label className="space-y-1">
        <span className="text-xs text-ink-500">Search booking no. or guest name</span>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="e.g. ENP-261224-0042 or Rina"
          className={inputClass}
        />
      </label>
      <label className="space-y-1">
        <span className="text-xs text-ink-500">Property</span>
        <select
          value={propertyId}
          onChange={(e) => setPropertyId(e.target.value)}
          className={inputClass}
        >
          <option value="">All properties</option>
          {properties.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </label>
      <label className="space-y-1">
        <span className="text-xs text-ink-500">From date</span>
        <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={inputClass} />
      </label>
      <label className="space-y-1">
        <span className="text-xs text-ink-500">To date</span>
        <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={inputClass} />
      </label>
      <div className="flex items-end gap-2">
        <button
          type="submit"
          className="rounded-lg bg-primary-600 px-5 py-2 text-sm font-semibold text-white hover:bg-primary-700"
        >
          Apply
        </button>
        <button
          type="button"
          onClick={handleReset}
          className="rounded-lg px-3 py-2 text-sm text-ink-600 hover:text-primary-600"
        >
          Reset
        </button>
      </div>
      {error && <p className="text-sm text-danger-600 md:col-span-5">{error}</p>}
    </form>
  );
}
