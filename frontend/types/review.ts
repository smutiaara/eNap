export type Review = {
  id: number;
  rating: number;
  comment: string;
  tenantReply: string | null;
  repliedAt: string | null;
  createdAt: string;
};

export type TenantReview = Review & {
  user: { name: string };
  property: { id: number; name: string };
  transaction: { orderNumber: string; checkIn: string; checkOut: string };
};

export type TenantReviewListResponse = {
  data: TenantReview[];
  meta: { page: number; limit: number; total: number; totalPages: number };
};
