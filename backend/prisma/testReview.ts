/// <reference types="node" />
// Khusus tes: membuat 1 pesanan yang sudah check-out supaya bisa direview.
// Jalankan dari folder backend:
//   npx tsx prisma/testReview.ts emailuser@gmail.com
//   npx tsx prisma/testReview.ts emailuser@gmail.com emailtenant@gmail.com
import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { formatDateOnly, getNights, toDateOnly, todayInJakarta } from "../src/utils/date.js";

const prisma = new PrismaClient();

function daysAgo(days: number) {
  const date = toDateOnly(todayInJakarta());
  date.setUTCDate(date.getUTCDate() - days);
  return date;
}

async function findRoom(tenantEmail?: string) {
  const tenant = tenantEmail ? { email: tenantEmail.toLowerCase() } : undefined;
  const room = await prisma.room.findFirst({
    where: { deletedAt: null, property: { deletedAt: null, tenant } },
    include: { property: { include: { tenant: { select: { email: true } } } } },
    orderBy: { id: "asc" },
  });
  if (!room) throw new Error("Kamar tidak ditemukan. Cek email tenant, atau buat properti + kamar dulu.");
  return room;
}

async function main() {
  const [userEmail, tenantEmail] = process.argv.slice(2);
  if (!userEmail) throw new Error("Tulis email user, contoh: npx tsx prisma/testReview.ts nama@gmail.com");

  const user = await prisma.user.findUnique({ where: { email: userEmail.toLowerCase() } });
  if (!user) throw new Error(`Akun ${userEmail} tidak ditemukan`);
  if (user.role !== "USER") throw new Error(`${userEmail} adalah akun tenant, pakai akun user`);

  const room = await findRoom(tenantEmail);
  const checkIn = daysAgo(3);
  const checkOut = daysAgo(1);
  const nights = getNights(checkIn, checkOut);

  const transaction = await prisma.transaction.create({
    data: {
      orderNumber: `ENP-TEST-${Date.now()}`,
      userId: user.id,
      roomId: room.id,
      checkIn,
      checkOut,
      guests: 1,
      totalPrice: room.basePrice * nights.length,
      priceBreakdown: nights.map((night) => ({
        date: formatDateOnly(night),
        price: room.basePrice,
        isPeak: false,
      })),
      status: "PROCESSED",
      paymentMethod: "MANUAL_TRANSFER",
      paymentDeadline: checkIn,
      confirmedAt: checkIn,
    },
  });

  console.log(`Pesanan tes dibuat: ${transaction.orderNumber}`);
  console.log(`Properti: ${room.property.name} (tenant: ${room.property.tenant.email})`);
  console.log(`Tulis review : http://localhost:3000/transactions/${transaction.id}`);
  console.log("Balas review : http://localhost:3000/tenant/reviews");
}

main()
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
