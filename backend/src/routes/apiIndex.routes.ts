/**
 * ================================================================
 *  DAFTAR API eNap  (semua diawali /api)
 * ================================================================
 *  Login sementara: header `x-dev-user-id` (devAuth)
 *    - tenant = 1, Rina (user) = 2, Budi (belum verifikasi) = 3
 *  Kalau menambah endpoint baru, perbarui juga daftar ini.
 *
 *  ── Sistem ─────────────────────────── health.routes.ts
 *  GET    /api/health              cek API jalan
 *  GET    /api/db-check            cek koneksi database (Neon)
 *  GET    /api/cloudinary-check    cek koneksi Cloudinary
 *
 *  ── User ───────────────────────────── user.routes.ts
 *  GET    /api/users/me            data user yang sedang login     [login]
 *
 *  ── Properti ──────────────────────── property.routes.ts (Fitri)
 *  GET    /api/properties                        cari penginapan (tanpa login)
 *         ?destination&checkIn&nights&guests&rooms
 *
 *  ── Transaksi User ─────────────────── transaction.routes.ts
 *  GET    /api/transactions/quote                hitung harga + cek ketersediaan
 *         ?roomId&checkIn&checkOut&guests        (tanpa login)
 *  POST   /api/transactions                      buat pesanan               [USER]
 *         body: roomId, checkIn, checkOut, guests, paymentMethod
 *  GET    /api/transactions                      daftar pesanan user        [login]
 *         ?status&orderNumber&from&to&page&limit
 *  GET    /api/transactions/:id                  detail pesanan             [login]
 *  PATCH  /api/transactions/:id/payment-proof    upload bukti bayar         [login]
 *         form-data: paymentProof (.jpg/.png)
 *  PATCH  /api/transactions/:id/cancel           user batalkan pesanan      [login]
 *         (hanya sebelum bukti diupload; untuk Midtrans: transaksi di Midtrans ikut di-expire)
 *  POST   /api/transactions/:id/payment-token    buat/ambil Snap token Midtrans  [login]
 *         → { token, redirectUrl }  (hanya paymentMethod PAYMENT_GATEWAY)
 *  POST   /api/transactions/:id/payment-status   cek status bayar ke Midtrans    [login]
 *         lunas → PROCESSED + email konfirmasi; gagal/expire → CANCELLED
 *
 *  ── Pembayaran (Midtrans) ──────────── payment.routes.ts
 *  POST   /api/payments/midtrans/notification    webhook dari Midtrans   [signature_key]
 *         (URL ini didaftarkan di dashboard Midtrans → Payment Notification URL)
 *
 *  ── Transaksi Tenant ───────────────── tenant-transaction.routes.ts
 *  GET    /api/tenant/transactions               daftar pesanan di properti milik tenant  [TENANT]
 *         ?status&search&propertyId&from&to&page&limit
 *         (search = no. booking atau nama tamu)
 *  PATCH  /api/tenant/transactions/:id/accept    terima pembayaran → PROCESSED + email konfirmasi  [TENANT]
 *         (email berisi detail pesanan + tata cara check-in + aturan properti)
 *  PATCH  /api/tenant/transactions/:id/reject    tolak pembayaran → WAITING_PAYMENT             [TENANT]
 *         body: { reason }
 *  PATCH  /api/tenant/transactions/:id/cancel    tenant batalkan pesanan                         [TENANT]
 *         (hanya sebelum bukti diupload)
 *
 *  ── Review ─────────────────────────── review.routes.ts
 *  POST   /api/reviews                           user kirim review            [USER]
 *         body: { transactionId, rating (1-5), comment }
 *         (setelah tanggal check-out, 1x per pesanan)
 *  GET    /api/reviews/property/:propertyId      review di halaman properti   (tanpa login)
 *         ?page&limit
 *
 *  ── Review Tenant ──────────────────── tenant-review.routes.ts
 *  GET    /api/tenant/reviews                    review di properti milik tenant  [TENANT]
 *         ?page&limit
 *  PATCH  /api/tenant/reviews/:id/reply          tenant balas review (1x)         [TENANT]
 *         body: { reply }
 *
 *  ── Cron (sistem, dipanggil Vercel Cron) ── cron.routes.ts
 *  GET    /api/cron/checkin-reminders   kirim email pengingat check-in H-1        [CRON_SECRET]
 *         header: Authorization: Bearer <CRON_SECRET>; tiap hari 12.00 WIB (backend/vercel.json)
 *
 *  ── Belum dipasang ─────────────────── auth.routes.ts
 *  POST   /auth/register   (file ada, tapi belum di-router.use di bawah)
 * ================================================================
 */
import { Router } from "express";
import authRoutes from "./auth.routes.js";
import cronRoutes from "./cron.routes.js";
import healthRoutes from "./health.routes.js";
import paymentRoutes from "./payment.routes.js";
import propertyRoutes from "./property.routes.js";
import regionRoutes from "./region.routes.js";
import reviewRoutes from "./review.routes.js";
import tenantPropertyRoutes from "./tenant-property.routes.js";
import tenantReviewRoutes from "./tenant-review.routes.js";
import tenantTransactionRoutes from "./tenant-transaction.routes.js";
import transactionRoutes from "./transaction.routes.js";
import userRoutes from "./user.routes.js";

const router = Router();

router.use("/", healthRoutes);
router.use("/transactions", transactionRoutes);
router.use("/users", userRoutes);
router.use("/auth", authRoutes);
router.use("/properties", propertyRoutes);
router.use("/regions", regionRoutes);
router.use("/tenant/properties", tenantPropertyRoutes);
router.use("/tenant/transactions", tenantTransactionRoutes);
router.use("/reviews", reviewRoutes);
router.use("/tenant/reviews", tenantReviewRoutes);
router.use("/cron", cronRoutes);
router.use("/payments", paymentRoutes);

export default router;
