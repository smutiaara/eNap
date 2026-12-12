/// <reference types="node" />
import { PrismaClient, type AdjustmentType } from "@prisma/client";

const prisma = new PrismaClient();

const toDate = (value: string) => new Date(`${value}T00:00:00.000Z`);

async function ensurePeakSeason(
  roomId: number,
  start: string,
  end: string,
  adjustmentType: AdjustmentType,
  adjustmentValue: number,
) {
  const startDate = toDate(start);
  const endDate = toDate(end);
  const exists = await prisma.peakSeasonRate.findFirst({ where: { roomId, startDate, endDate } });
  if (!exists) {
    await prisma.peakSeasonRate.create({
      data: { roomId, startDate, endDate, adjustmentType, adjustmentValue },
    });
  }
}

async function main() {
  const tenantBank = {
    bankName: "BCA",
    bankAccountNumber: "8410223355",
    bankAccountName: "PT Sawah Ubud Lestari",
  };
  const tenant = await prisma.user.upsert({
    where: { email: "tenant.sawahubud@enap.test" },
    update: tenantBank,
    create: {
      name: "Tenant Sawah Ubud",
      email: "tenant.sawahubud@enap.test",
      role: "TENANT",
      isVerified: true,
      businessName: "PT Sawah Ubud Lestari",
      ...tenantBank,
    },
  });

  const rina = await prisma.user.upsert({
    where: { email: "rina@enap.test" },
    update: {},
    create: { name: "Rina", email: "rina@enap.test", role: "USER", isVerified: true },
  });

  const budi = await prisma.user.upsert({
    where: { email: "budi.unverified@enap.test" },
    update: {},
    create: {
      name: "Budi (belum verifikasi)",
      email: "budi.unverified@enap.test",
      role: "USER",
      isVerified: false,
    },
  });

  let property = await prisma.property.findFirst({
    where: { name: "Villa Sawah Ubud", tenantId: tenant.id },
  });

  if (!property) {
    const category = await prisma.propertyCategory.create({
      data: { tenantId: tenant.id, name: "Villa" },
    });

    property = await prisma.property.create({
      data: {
        tenantId: tenant.id,
        categoryId: category.id,
        name: "Villa Sawah Ubud",
        description: "Villa di tengah sawah Ubud dengan arsitektur Bali tradisional.",
        images: [],
        province: "Bali",
        city: "Gianyar",
        address: "Jl. Raya Tegallalang No. 8",
        latitude: -8.4312,
        longitude: 115.2793,
        rooms: {
          create: [
            {
              name: "Garden Room",
              description: "1 queen bed, view sawah, 38 m²",
              basePrice: 850000,
              maxGuests: 2,
              quantity: 1,
              images: [],
            },
            {
              name: "Pool Villa",
              description: "2 kamar tidur, private pool, 72 m²",
              basePrice: 1400000,
              maxGuests: 4,
              quantity: 2,
              images: [],
            },
          ],
        },
      },
    });

    const garden = await prisma.room.findFirstOrThrow({
      where: { propertyId: property.id, name: "Garden Room" },
    });
    await prisma.peakSeasonRate.create({
      data: {
        roomId: garden.id,
        startDate: new Date("2026-12-24T00:00:00.000Z"),
        endDate: new Date("2026-12-25T00:00:00.000Z"),
        adjustmentType: "PRECENTAGE",
        adjustmentValue: 20,
      },
    });
  }

  const garden = await prisma.room.findFirstOrThrow({
    where: { propertyId: property.id, name: "Garden Room" },
  });
  const poolVilla = await prisma.room.findFirstOrThrow({
    where: { propertyId: property.id, name: "Pool Villa" },
  });
  await ensurePeakSeason(garden.id, "2026-12-31", "2026-12-31", "NOMINAL", 300000);
  await ensurePeakSeason(poolVilla.id, "2026-12-24", "2027-01-01", "PRECENTAGE", 25);

  const kutaTenantBank = {
    bankName: "Mandiri",
    bankAccountNumber: "1370012345678",
    bankAccountName: "PT Kuta Pesisir Abadi",
  };
  const kutaTenant = await prisma.user.upsert({
    where: { email: "tenant.kutabeach@enap.test" },
    update: kutaTenantBank,
    create: {
      name: "Tenant Kuta Beach",
      email: "tenant.kutabeach@enap.test",
      role: "TENANT",
      isVerified: true,
      businessName: "PT Kuta Pesisir Abadi",
      ...kutaTenantBank,
    },
  });

  let kutaHotel = await prisma.property.findFirst({
    where: { name: "Kuta Beach Hotel", tenantId: kutaTenant.id },
  });

  if (!kutaHotel) {
    const hotelCategory =
      (await prisma.propertyCategory.findFirst({
        where: { tenantId: kutaTenant.id, name: "Hotel" },
      })) ??
      (await prisma.propertyCategory.create({
        data: { tenantId: kutaTenant.id, name: "Hotel" },
      }));

    kutaHotel = await prisma.property.create({
      data: {
        tenantId: kutaTenant.id,
        categoryId: hotelCategory.id,
        name: "Kuta Beach Hotel",
        description: "Hotel tepi pantai Kuta, 5 menit jalan kaki ke pantai dan pusat kuliner.",
        images: [],
        province: "Bali",
        city: "Badung",
        address: "Jl. Pantai Kuta No. 21",
        latitude: -8.7186,
        longitude: 115.1686,
        rooms: {
          create: [
            {
              name: "Deluxe Room",
              description: "1 king bed, balkon, 28 m²",
              basePrice: 630000,
              maxGuests: 2,
              quantity: 3,
              images: [],
            },
            {
              name: "Ocean Suite",
              description: "1 king bed + sofa bed, view laut, 45 m²",
              basePrice: 1200000,
              maxGuests: 3,
              quantity: 1,
              images: [],
            },
          ],
        },
      },
    });
  }

  const deluxe = await prisma.room.findFirstOrThrow({
    where: { propertyId: kutaHotel.id, name: "Deluxe Room" },
  });
  const oceanSuite = await prisma.room.findFirstOrThrow({
    where: { propertyId: kutaHotel.id, name: "Ocean Suite" },
  });
  await ensurePeakSeason(deluxe.id, "2026-12-20", "2027-01-05", "PRECENTAGE", 15);
  await ensurePeakSeason(oceanSuite.id, "2026-12-30", "2027-01-01", "NOMINAL", 400000);

  // Tata cara check-in & aturan properti (dipakai di email konfirmasi dan pengingat H-1)
  await prisma.property.update({
    where: { id: property.id },
    data: {
      checkInInstructions:
        "Check-in mulai pukul 14.00, check-out paling lambat pukul 12.00.\nTunjukkan email konfirmasi dan KTP/paspor di resepsionis.\nTiba setelah pukul 22.00? Kabari pengelola lewat WhatsApp di nomor yang tertera di resepsionis.",
      houseRules:
        "Dilarang merokok di dalam kamar.\nJam tenang pukul 22.00–07.00.\nTidak membawa hewan peliharaan.\nJumlah tamu tidak boleh melebihi kapasitas kamar.",
    },
  });
  await prisma.property.update({
    where: { id: kutaHotel.id },
    data: {
      checkInInstructions:
        "Check-in mulai pukul 15.00, check-out paling lambat pukul 11.00.\nTunjukkan email konfirmasi dan KTP/paspor di lobby.\nDeposit kunci Rp200.000, dikembalikan saat check-out.",
      houseRules:
        "Dilarang merokok di area dalam hotel.\nKolam renang buka pukul 07.00–21.00.\nTamu yang tidak menginap wajib lapor ke resepsionis.",
    },
  });

  const rooms = await prisma.room.findMany({
    where: { propertyId: { in: [property.id, kutaHotel.id] } },
    orderBy: { id: "asc" },
    select: {
      id: true,
      name: true,
      basePrice: true,
      quantity: true,
      property: { select: { name: true } },
      peakSeasonRates: { select: { startDate: true, endDate: true, adjustmentType: true, adjustmentValue: true } },
    },
  });

  console.log("✅ Seed selesai");
  console.table({
    tenantSawahUbudId: tenant.id,
    tenantKutaBeachId: kutaTenant.id,
    rinaId: rina.id,
    budiId: budi.id,
  });
  console.table(
    rooms.map((room) => ({
      roomId: room.id,
      property: room.property.name,
      room: room.name,
      basePrice: room.basePrice,
      stock: room.quantity,
      peakSeason: room.peakSeasonRates
        .map(
          (rate) =>
            `${rate.startDate.toISOString().slice(0, 10)}..${rate.endDate.toISOString().slice(0, 10)} ` +
            (rate.adjustmentType === "NOMINAL" ? `+Rp${rate.adjustmentValue}` : `+${rate.adjustmentValue}%`),
        )
        .join(", "),
    })),
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
