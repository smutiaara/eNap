/// <reference types="node" />
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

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

  const rooms = await prisma.room.findMany({
    where: { propertyId: property.id },
    select: { id: true, name: true, quantity: true },
  });

  console.log("✅ Seed selesai");
  console.table({ tenantId: tenant.id, rinaId: rina.id, budiId: budi.id, propertyId: property.id });
  console.table(rooms);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
