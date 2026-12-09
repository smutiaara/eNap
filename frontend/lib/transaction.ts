import type {
  BookingQuote,
  TransactionDetail,
  TransactionStatus,
} from "@/types/transaction";
import { countNights } from "./format";

export const STATUS_LABEL: Record<TransactionStatus, string> = {
  WAITING_PAYMENT: "Awaiting Payment",
  WAITING_CONFIRMATION: "Awaiting Confirmation",
  PROCESSED: "Confirmed",
  CANCELLED: "Canceled",
};

export const STATUS_BADGE_CLASS: Record<TransactionStatus, string> = {
  WAITING_PAYMENT: "bg-accent-100 text-accent-800",
  WAITING_CONFIRMATION: "bg-surface-100 text-ink-700",
  PROCESSED: "bg-success-50 text-success-600",
  CANCELLED: "bg-danger-50 text-danger-600",
};

export function detailToSummary(trx: TransactionDetail): BookingQuote {
  const nights = countNights(trx.checkIn, trx.checkOut);
  return {
    room: { id: trx.room.id, name: trx.room.name, maxGuests: trx.room.maxGuests },
    property: {
      id: trx.room.property.id,
      name: trx.room.property.name,
      city: trx.room.property.city,
    },
    checkIn: trx.checkIn,
    checkOut: trx.checkOut,
    nights,
    guests: trx.guests,
    breakdown: trx.priceBreakdown ?? [],
    totalPrice: trx.totalPrice,
  };
}
