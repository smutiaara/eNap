"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import type { CancelledBy, TenantOrderItem } from "@/types/transaction";
import { apiFetch, ApiError } from "@/lib/api";
import { countNights, formatDateTime, formatRupiah, formatStayRange, plural } from "@/lib/format";
import StatusBadge from "@/components/transaction/statusBadge";
import ConfirmDialog from "@/components/ui/confirmDialog";
import PaymentProofModal from "./PaymentProofModal";

const CANCELLED_BY_LABEL: Record<CancelledBy, string> = {
  USER: "by guest",
  TENANT: "by you",
  SYSTEM: "payment expired",
};

type Notice = { message: string; tone: "success" | "warning" } | null;

export default function OrderTable({ orders }: { orders: TenantOrderItem[] }) {
  const router = useRouter();
  const [reviewing, setReviewing] = useState<TenantOrderItem | null>(null);
  const [canceling, setCanceling] = useState<TenantOrderItem | null>(null);
  const [isCanceling, setIsCanceling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice>(null);

  const closeReview = useCallback(() => setReviewing(null), []);
  const closeCancel = useCallback(() => {
    setCanceling(null);
    setCancelError(null);
  }, []);

  function handleDone(message: string, tone: "success" | "warning") {
    setReviewing(null);
    setNotice({ message, tone });
    router.refresh();
  }

  async function handleCancel() {
    if (!canceling) return;
    setIsCanceling(true);
    setCancelError(null);
    try {
      const res = await apiFetch<{ message: string }>(
        `/tenant/transactions/${canceling.id}/cancel`,
        { method: "PATCH" },
      );
      setCanceling(null);
      setNotice({ message: res.message, tone: "success" });
      router.refresh();
    } catch (err) {
      setCancelError(err instanceof ApiError ? err.message : "Gagal membatalkan pesanan");
    } finally {
      setIsCanceling(false);
    }
  }

  return (
    <>
      {notice && (
        <div
          className={`flex items-start justify-between gap-4 rounded-xl p-4 text-sm ${
            notice.tone === "success"
              ? "bg-success-50 text-success-600"
              : "bg-accent-100 text-accent-800"
          }`}
        >
          <p>{notice.message}</p>
          <button type="button" onClick={() => setNotice(null)} aria-label="Close" className="font-semibold">
            ×
          </button>
        </div>
      )}

      <div className="overflow-x-auto rounded-2xl border border-outline bg-white">
        <table className="w-full min-w-[880px] text-left text-sm">
          <thead className="border-b border-outline bg-surface-50 text-xs uppercase tracking-wide text-ink-500">
            <tr>
              <th className="px-4 py-3 font-medium">Booking</th>
              <th className="px-4 py-3 font-medium">Guest</th>
              <th className="px-4 py-3 font-medium">Property / Room</th>
              <th className="px-4 py-3 font-medium">Stay</th>
              <th className="px-4 py-3 text-right font-medium">Total</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 text-right font-medium">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline">
            {orders.map((order) => {
              const nights = countNights(order.checkIn, order.checkOut);
              return (
                <tr key={order.id} className="align-top">
                  <td className="px-4 py-4">
                    <p className="font-mono text-xs text-ink-900">{order.orderNumber}</p>
                    <p className="mt-1 text-xs text-ink-500">{formatDateTime(order.createdAt)}</p>
                  </td>
                  <td className="px-4 py-4">
                    <p className="font-medium text-ink-900">{order.user.name}</p>
                    <p className="text-xs text-ink-500">{order.user.email}</p>
                  </td>
                  <td className="px-4 py-4">
                    <p className="text-ink-900">{order.room.property.name}</p>
                    <p className="text-xs text-ink-500">{order.room.name}</p>
                  </td>
                  <td className="px-4 py-4">
                    <p className="text-ink-900">{formatStayRange(order.checkIn, order.checkOut)}</p>
                    <p className="text-xs text-ink-500">
                      {plural(nights, "night")} · {plural(order.guests, "guest")}
                    </p>
                  </td>
                  <td className="px-4 py-4 text-right font-semibold text-ink-900">
                    {formatRupiah(order.totalPrice)}
                  </td>
                  <td className="px-4 py-4">
                    <StatusBadge status={order.status} />
                    <StatusNote order={order} />
                  </td>
                  <td className="px-4 py-4 text-right">
                    <OrderAction
                      order={order}
                      onReview={() => setReviewing(order)}
                      onCancel={() => setCanceling(order)}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {reviewing && (
        <PaymentProofModal order={reviewing} onClose={closeReview} onDone={handleDone} />
      )}

      <ConfirmDialog
        open={canceling !== null}
        title="Cancel this booking?"
        description={
          canceling && (
            <>
              Booking <span className="font-mono">{canceling.orderNumber}</span> from{" "}
              {canceling.user.name} will be canceled and the room released. This can&apos;t be
              undone.
            </>
          )
        }
        cancelLabel="Keep Booking"
        confirmLabel="Yes, Cancel"
        submittingLabel="Canceling..."
        isSubmitting={isCanceling}
        error={cancelError}
        onConfirm={handleCancel}
        onClose={closeCancel}
      />
    </>
  );
}

function StatusNote({ order }: { order: TenantOrderItem }) {
  const noteClass = "mt-1 text-xs text-ink-500";

  const isGateway = order.paymentMethod === "PAYMENT_GATEWAY";

  if (order.status === "WAITING_PAYMENT") {
    return (
      <>
        {order.rejectionReason && <p className="mt-1 text-xs text-danger-600">Proof rejected</p>}
        {isGateway && <p className={noteClass}>Via Midtrans</p>}
        <p className={noteClass}>Due {formatDateTime(order.paymentDeadline)}</p>
      </>
    );
  }
  if (order.status === "WAITING_CONFIRMATION" && order.proofUploadedAt) {
    return <p className={noteClass}>Proof sent {formatDateTime(order.proofUploadedAt)}</p>;
  }
  if (order.status === "PROCESSED" && order.confirmedAt) {
    return (
      <p className={noteClass}>
        {isGateway ? "Paid via Midtrans" : "Confirmed"} {formatDateTime(order.confirmedAt)}
      </p>
    );
  }
  if (order.status === "CANCELLED" && order.cancelledBy) {
    return <p className={noteClass}>{CANCELLED_BY_LABEL[order.cancelledBy]}</p>;
  }
  return null;
}

function OrderAction({
  order,
  onReview,
  onCancel,
}: {
  order: TenantOrderItem;
  onReview: () => void;
  onCancel: () => void;
}) {
  if (order.status === "WAITING_CONFIRMATION") {
    return (
      <button
        type="button"
        onClick={onReview}
        className="rounded-lg bg-primary-600 px-3 py-2 text-xs font-semibold text-white hover:bg-primary-700"
      >
        Review Payment
      </button>
    );
  }

  // Tenant hanya boleh membatalkan sebelum bukti pembayaran diupload
  if (order.status === "WAITING_PAYMENT" && !order.paymentProofUrl) {
    return (
      <button
        type="button"
        onClick={onCancel}
        className="rounded-lg border border-outline px-3 py-2 text-xs font-medium text-ink-900 hover:border-danger-600 hover:text-danger-600"
      >
        Cancel
      </button>
    );
  }

  return <span className="text-xs text-ink-500">—</span>;
}
