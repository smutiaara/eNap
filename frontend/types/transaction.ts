import type { Review } from "./review";

export type PaymentMethod = "MANUAL_TRANSFER" | "PAYMENT_GATEWAY";

export type TransactionStatus =
  | "WAITING_PAYMENT"
  | "WAITING_CONFIRMATION"
  | "PROCESSED"
  | "CANCELLED";

export type CancelledBy = "USER" | "TENANT" | "SYSTEM";

export type NightPrice = {
  date: string;
  price: number;
  isPeak: boolean;
};

export type BookingQuote = {
  room: { id: number; name: string; maxGuests: number };
  property: { id: number; name: string; city: string };
  checkIn: string;
  checkOut: string;
  nights: number;
  guests: number;
  breakdown: NightPrice[];
  totalPrice: number;
};

export type Transaction = {
  id: number;
  orderNumber: string;
  userId: number;
  roomId: number;
  checkIn: string;
  checkOut: string;
  guests: number;
  totalPrice: number;
  status: TransactionStatus;
  paymentMethod: PaymentMethod;
  paymentProofUrl: string | null;
  paymentDeadline: string;
  priceBreakdown: NightPrice[] | null;
  proofUploadedAt: string | null;
  cancelledAt: string | null;
  cancelledBy: CancelledBy | null;
  rejectionReason: string | null;
  rejectedAt: string | null;
  confirmedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type TransactionListItem = Pick<
  Transaction,
  | "id"
  | "orderNumber"
  | "checkIn"
  | "checkOut"
  | "guests"
  | "totalPrice"
  | "status"
  | "paymentMethod"
  | "paymentDeadline"
  | "paymentProofUrl"
  | "proofUploadedAt"
  | "cancelledBy"
  | "cancelledAt"
  | "createdAt"
> & {
  room: {
    id: number;
    name: string;
    property: { id: number; name: string; city: string; images: string[] };
  };
  review: { id: number } | null;
  canReview: boolean;
};

export type StatusCounts = Record<TransactionStatus | "ALL", number>;

export type TransactionListResponse = {
  data: TransactionListItem[];
  meta: { page: number; limit: number; total: number; totalPages: number };
  counts: StatusCounts;
};

export type TransactionDetail = Transaction & {
  room: {
    id: number;
    name: string;
    maxGuests: number;
    property: {
      id: number;
      name: string;
      address: string;
      city: string;
      province: string;
      images: string[];
      tenant: {
        name: string;
        businessName: string | null;
        bankName: string | null;
        bankAccountNumber: string | null;
        bankAccountName: string | null;
      };
    };
  };
  review: Review | null;
  canReview: boolean;
};

export type TenantOrderItem = Pick<
  Transaction,
  | "id"
  | "orderNumber"
  | "checkIn"
  | "checkOut"
  | "guests"
  | "totalPrice"
  | "status"
  | "paymentMethod"
  | "paymentDeadline"
  | "paymentProofUrl"
  | "proofUploadedAt"
  | "rejectionReason"
  | "rejectedAt"
  | "confirmedAt"
  | "cancelledBy"
  | "cancelledAt"
  | "createdAt"
> & {
  user: { id: number; name: string; email: string };
  room: { id: number; name: string; property: { id: number; name: string } };
};

export type TenantOrderListResponse = {
  data: TenantOrderItem[];
  meta: { page: number; limit: number; total: number; totalPages: number };
  counts: StatusCounts;
  properties: { id: number; name: string }[];
};
