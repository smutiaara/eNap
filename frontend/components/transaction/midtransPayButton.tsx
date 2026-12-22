"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch, ApiError } from "@/lib/api";
import type { TransactionStatus } from "@/types/transaction";

type SnapCallbacks = {
  onSuccess?: () => void;
  onPending?: () => void;
  onError?: () => void;
  onClose?: () => void;
};

declare global {
  interface Window {
    snap?: { pay: (token: string, callbacks?: SnapCallbacks) => void };
  }
}

const IS_PRODUCTION = process.env.NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION === "true";
const CLIENT_KEY = process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY ?? "";
const SNAP_SRC = IS_PRODUCTION
  ? "https://app.midtrans.com/snap/snap.js"
  : "https://app.sandbox.midtrans.com/snap/snap.js";

// Script Snap dimuat sekali saja, baru saat tombol diklik pertama kali
let snapLoader: Promise<void> | null = null;

function loadSnap() {
  if (window.snap) return Promise.resolve();
  if (!snapLoader) {
    snapLoader = new Promise<void>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = SNAP_SRC;
      script.setAttribute("data-client-key", CLIENT_KEY);
      script.onload = () => resolve();
      script.onerror = () => {
        snapLoader = null;
        script.remove();
        reject(new Error("Gagal memuat Midtrans"));
      };
      document.body.appendChild(script);
    });
  }
  return snapLoader;
}

type Notice = { tone: "info" | "error"; message: string } | null;

export default function MidtransPayButton({ transactionId }: { transactionId: number }) {
  const router = useRouter();
  const [isBusy, setIsBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

  async function checkStatus() {
    setIsBusy(true);
    try {
      const { data } = await apiFetch<{ data: { status: TransactionStatus } }>(
        `/transactions/${transactionId}/payment-status`,
        { method: "POST" },
      );
      if (data.status === "PROCESSED") {
        router.replace(`/transactions/${transactionId}?paid=1`);
        router.refresh();
        return;
      }
      if (data.status === "CANCELLED") {
        router.refresh();
        return;
      }
      setNotice({
        tone: "info",
        message:
          "Payment not received yet. If you chose a virtual account or store payment, finish it before the deadline, then check again.",
      });
    } catch (err) {
      setNotice({
        tone: "error",
        message: err instanceof ApiError ? err.message : "Gagal mengecek status pembayaran",
      });
    } finally {
      setIsBusy(false);
    }
  }

  async function handlePay() {
    setIsBusy(true);
    setNotice(null);
    try {
      const [{ data }] = await Promise.all([
        apiFetch<{ data: { token: string; redirectUrl: string } }>(
          `/transactions/${transactionId}/payment-token`,
          { method: "POST" },
        ),
        loadSnap(),
      ]);

      if (!window.snap) throw new Error("Midtrans belum siap");

      // Semua callback diakhiri cek status ke backend; backend yang menentukan lunas atau belum
      window.snap.pay(data.token, {
        onSuccess: () => void checkStatus(),
        onPending: () => void checkStatus(),
        onError: () => void checkStatus(),
        onClose: () => void checkStatus(),
      });
    } catch (err) {
      setNotice({
        tone: "error",
        message:
          err instanceof ApiError
            ? err.message
            : "Gagal membuka halaman pembayaran Midtrans, coba lagi",
      });
      setIsBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={handlePay}
        disabled={isBusy}
        className="w-full rounded-xl bg-primary-600 py-3 font-semibold text-white transition hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isBusy ? "Please wait..." : "Pay Now"}
      </button>

      <button
        type="button"
        onClick={checkStatus}
        disabled={isBusy}
        className="w-full text-sm font-medium text-primary-600 hover:underline disabled:cursor-not-allowed disabled:opacity-60"
      >
        Already paid? Check payment status
      </button>

      {notice && (
        <p
          className={`rounded-lg p-3 text-sm ${
            notice.tone === "error" ? "bg-danger-50 text-danger-600" : "bg-surface-50 text-ink-700"
          }`}
        >
          {notice.message}
        </p>
      )}
    </div>
  );
}
