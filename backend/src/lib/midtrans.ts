import { createHash } from "node:crypto";

/**
 * Client Midtrans kecil pakai fetch (tanpa package tambahan).
 * Sandbox  : https://app.sandbox.midtrans.com (Snap) & https://api.sandbox.midtrans.com (Core API)
 * Production: https://app.midtrans.com & https://api.midtrans.com
 */

const isProduction = process.env.MIDTRANS_IS_PRODUCTION === "true";
const SNAP_URL = isProduction ? "https://app.midtrans.com" : "https://app.sandbox.midtrans.com";
const API_URL = isProduction ? "https://api.midtrans.com" : "https://api.sandbox.midtrans.com";

function serverKey() {
  const key = process.env.MIDTRANS_SERVER_KEY;
  if (!key) throw new Error("MIDTRANS_SERVER_KEY belum diisi di .env");
  return key;
}

// Midtrans pakai Basic Auth: base64("SERVER_KEY:") (password kosong)
function authHeader() {
  return "Basic " + Buffer.from(`${serverKey()}:`).toString("base64");
}

async function midtransFetch<T>(url: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: authHeader(),
    },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = body.error_messages?.join(", ") ?? body.status_message ?? res.statusText;
    throw new MidtransError(res.status, message, body);
  }
  return body as T;
}

export class MidtransError extends Error {
  constructor(public status: number, message: string, public body: unknown) {
    super(`Midtrans ${status}: ${message}`);
  }
}

// ── Snap ────────────────────────────────────────────────────────────────

export type SnapRequest = {
  transaction_details: { order_id: string; gross_amount: number };
  item_details?: { id: string; name: string; price: number; quantity: number }[];
  customer_details?: { first_name: string; email: string };
  expiry?: { start_time?: string; unit: "minute" | "hour" | "day"; duration: number };
  callbacks?: { finish: string };
};

export type SnapResponse = { token: string; redirect_url: string };

export function createSnapTransaction(payload: SnapRequest) {
  return midtransFetch<SnapResponse>(`${SNAP_URL}/snap/v1/transactions`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

// ── Core API: status & expire ──────────────────────────────────────────

export type MidtransStatus = {
  status_code: string;
  status_message?: string;
  order_id: string;
  transaction_status?:
    | "capture"
    | "settlement"
    | "pending"
    | "deny"
    | "cancel"
    | "expire"
    | "failure"
    | "refund"
    | "partial_refund"
    | "authorize";
  fraud_status?: "accept" | "deny" | "challenge";
  gross_amount?: string;
  payment_type?: string;
  signature_key?: string;
};

/** Cek status transaksi di Midtrans. Return null kalau user belum memilih metode bayar di Snap. */
export async function getTransactionStatus(orderId: string): Promise<MidtransStatus | null> {
  try {
    const status = await midtransFetch<MidtransStatus>(
      `${API_URL}/v2/${encodeURIComponent(orderId)}/status`,
    );
    // Midtrans kadang membalas HTTP 200 tapi status_code "404" di body
    if (status.status_code === "404") return null;
    return status;
  } catch (err) {
    if (err instanceof MidtransError && err.status === 404) return null;
    throw err;
  }
}

/** Paksa transaksi pending jadi expire (dipakai saat pesanan dibatalkan di eNap). */
export function expireTransaction(orderId: string) {
  return midtransFetch<MidtransStatus>(`${API_URL}/v2/${encodeURIComponent(orderId)}/expire`, {
    method: "POST",
  });
}

// ── Notifikasi (webhook) ───────────────────────────────────────────────

/** signature_key = SHA512(order_id + status_code + gross_amount + server_key) */
export function isValidSignature(body: {
  order_id?: string;
  status_code?: string;
  gross_amount?: string;
  signature_key?: string;
}) {
  if (!body.order_id || !body.status_code || !body.gross_amount || !body.signature_key) {
    return false;
  }
  const expected = createHash("sha512")
    .update(body.order_id + body.status_code + body.gross_amount + serverKey())
    .digest("hex");
  return expected === body.signature_key;
}

/** Format waktu yang diminta Midtrans untuk expiry.start_time, di WIB: "2026-12-12 22:30:00 +0700" */
export function formatMidtransTime(date: Date) {
  const wib = new Date(date.getTime() + 7 * 60 * 60 * 1000);
  return wib.toISOString().slice(0, 19).replace("T", " ") + " +0700";
}
