import { Prisma } from "@prisma/client";
import { z } from "zod";
import { removeImage, uploadImageAsset } from "../lib/cloudinary.js";
import { prisma } from "../lib/prisma.js";
import { AppError } from "../utils/AppError.js";
import { locatePropertyAddress } from "./geocoding.service.js";
import { toDateOnly, todayInJakarta } from "../utils/date.js";

const count = z.string().regex(/^[1-9][0-9]*$/, "Enter a positive whole number.")
  .transform(Number).pipe(z.number().int().min(1).max(2147483647));
const text = (max: number) => z.string().trim().min(1, "This field is required.").max(max);
const details = z.string().trim().max(2000).optional();

export const propertyInput = z.object({
  name: text(120), description: text(2000),
  category: z.enum(["Villa", "Hotel", "Apartment", "Guest House"]),
  province: text(100), city: text(100), address: text(300),
  checkInInstructions: details, houseRules: details,
  roomName: text(120), roomDescription: text(2000),
  basePrice: count, maxGuests: count, quantity: count,
});

type Input = z.infer<typeof propertyInput>;

export const propertyChanges = propertyInput.pick({
  name: true, description: true, checkInInstructions: true, houseRules: true,
}).extend({ address: propertyInput.shape.address.optional() });

export const roomChanges = propertyInput.pick({ roomName: true, roomDescription: true, basePrice: true })
  .extend({ quantity: count.optional(), maxGuests: count.optional() });
export const newRoom = propertyInput.pick({ roomName: true, roomDescription: true, basePrice: true, maxGuests: true, quantity: true });
export const roomBlock = z.object({ startDate: z.iso.date(), endDate: z.iso.date() })
  .refine(({ startDate, endDate }) => startDate >= todayInJakarta() && endDate >= startDate);

function ownedRoom(tenantId: number, propertyId: number, id: number) {
  return { id, propertyId, deletedAt: null, property: { tenantId, deletedAt: null } };
}

export async function blockTenantRoom(tenantId: number, propertyId: number, roomId: number, input: z.infer<typeof roomBlock>) {
  const room = await prisma.room.findFirst({ where: ownedRoom(tenantId, propertyId, roomId), select: { id: true } });
  if (!room) throw new AppError(404, "Room not found.");
  await prisma.roomAvailability.create({ data: {
    roomId, isAvailable: false, startDate: toDateOnly(input.startDate), endDate: toDateOnly(input.endDate),
  } });
}

export async function unblockTenantRoom(tenantId: number, propertyId: number, roomId: number, blockId: number) {
  const result = await prisma.roomAvailability.deleteMany({
    where: { id: blockId, roomId, isAvailable: false, room: ownedRoom(tenantId, propertyId, roomId) },
  });
  if (!result.count) throw new AppError(404, "Blocked dates not found.");
}

export async function addTenantRoom(tenantId: number, propertyId: number, input: z.infer<typeof newRoom>) {
  const property = await prisma.property.findFirst({ where: { id: propertyId, tenantId, deletedAt: null }, select: { id: true } });
  if (!property) throw new AppError(404, "Property not found.");
  return prisma.room.create({
    data: { propertyId, name: input.roomName, description: input.roomDescription,
      basePrice: input.basePrice, maxGuests: input.maxGuests, quantity: input.quantity, images: [] },
    select: { id: true },
  });
}

export function listTenantProperties(tenantId: number) {
  return prisma.property.findMany({
    where: { tenantId, deletedAt: null },
    orderBy: { id: "desc" },
    select: { id: true, name: true, province: true, city: true, images: true,
      category: { select: { name: true } },
      rooms: { where: { deletedAt: null }, select: { quantity: true } },
    },
  });
}

export function findTenantProperty(tenantId: number, id: number) {
  return prisma.property.findFirst({
    where: { id, tenantId, deletedAt: null },
    select: { id: true, name: true, description: true, province: true, city: true, address: true,
      checkInInstructions: true, houseRules: true, images: true, category: { select: { name: true } },
      rooms: { where: { deletedAt: null }, orderBy: { id: "asc" },
        select: { id: true, name: true, description: true, basePrice: true, maxGuests: true, quantity: true, images: true,
          roomAvailabilities: { where: { isAvailable: false, endDate: { gte: toDateOnly(todayInJakarta()) } },
            orderBy: { startDate: "asc" }, select: { id: true, startDate: true, endDate: true } } } },
    },
  });
}

export async function updateTenantProperty(tenantId: number, id: number, data: z.infer<typeof propertyChanges>) {
  const where = { id, tenantId, deletedAt: null };
  const current = await prisma.property.findFirst({ where, select: { address: true, city: true, province: true } });
  if (!current) throw new AppError(404, "Property not found.");
  const point = data.address && data.address !== current.address
    ? await propertyCoordinates({ ...current, address: data.address }) : undefined;
  const result = await prisma.property.updateMany({
    where: { ...where, address: current.address },
    data: { ...data, ...(point && { latitude: point.lat, longitude: point.lng }) },
  });
  if (!result.count) throw new AppError(409, "The property address changed. Refresh and try again.");
}

export async function updateTenantRoom(tenantId: number, propertyId: number, id: number, input: z.infer<typeof roomChanges>) {
  const where = ownedRoom(tenantId, propertyId, id);
  try {
    await prisma.$transaction(async (tx) => {
      const current = await tx.room.findFirst({ where, select: { quantity: true, maxGuests: true } });
      if (!current) throw new AppError(404, "Room not found.");
      if ((input.quantity ?? current.quantity) < current.quantity || (input.maxGuests ?? current.maxGuests) < current.maxGuests) {
        await checkInventoryReduction(tx, id);
      }
      await tx.room.updateMany({ where, data: { name: input.roomName, description: input.roomDescription,
        basePrice: input.basePrice, quantity: input.quantity, maxGuests: input.maxGuests } });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034") {
      throw new AppError(409, "Room availability changed. Please try saving again.");
    }
    throw error;
  }
}

async function checkInventoryReduction(tx: Prisma.TransactionClient, roomId: number) {
  const booking = await tx.transaction.findFirst({ where: {
    roomId, checkOut: { gt: toDateOnly(todayInJakarta()) },
    OR: [
      { status: { in: ["WAITING_CONFIRMATION", "PROCESSED"] } },
      { status: "WAITING_PAYMENT", paymentDeadline: { gt: new Date() } },
    ],
  }, select: { id: true } });
  if (booking) throw new AppError(409, "This option has active bookings. Keep its current unit count and guest capacity.");
}

async function propertyCoordinates(input: Pick<Input, "address" | "city" | "province">) {
  try {
    return await locatePropertyAddress(input.address, input.city, input.province);
  } catch (error) {
    if (error instanceof AppError && error.status === 422) {
      throw new AppError(422, "Could not locate this address. Check the street, city and province.");
    }
    throw new AppError(503, "Address lookup is unavailable. Please try again later.");
  }
}

async function categoryFor(tx: Prisma.TransactionClient, tenantId: number, name: string) {
  const existing = await tx.propertyCategory.findFirst({
    where: { tenantId, name: { equals: name, mode: "insensitive" }, deletedAt: null },
  });
  return existing ?? tx.propertyCategory.create({ data: { tenantId, name } });
}

function saveProperty(tenantId: number, input: Input, point: { lat: number; lng: number }, images: string[]) {
  const { name, description, province, city, address, checkInInstructions, houseRules } = input;
  return prisma.$transaction(async (tx) => {
    const category = await categoryFor(tx, tenantId, input.category);
    return tx.property.create({
      data: { tenantId, categoryId: category.id, name, description, province, city, address, images,
        latitude: point.lat, longitude: point.lng, checkInInstructions, houseRules,
        rooms: { create: { name: input.roomName, description: input.roomDescription,
          basePrice: input.basePrice, maxGuests: input.maxGuests, quantity: input.quantity, images: [] } },
      },
      select: { id: true },
    });
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}

function uploadPropertyPhoto(photo: Buffer) {
  return uploadImageAsset(photo, "enap/properties").catch(() => {
    throw new AppError(502, "Could not upload the photo. Please try again.");
  });
}

export async function updateTenantCover(tenantId: number, id: number, photo: Buffer) {
  const where = { id, tenantId, deletedAt: null };
  const current = await prisma.property.findFirst({ where, select: { images: true } });
  if (!current) throw new AppError(404, "Property not found.");
  const asset = await uploadPropertyPhoto(photo);
  try {
    const result = await prisma.property.updateMany({
      where: { ...where, images: { equals: current.images } },
      data: { images: [asset.secure_url, ...current.images.slice(1)] },
    });
    if (!result.count) throw new AppError(409, "The cover photo changed. Refresh the page and try again.");
    return { photo: asset.secure_url };
  } catch (error) {
    await removeImage(asset.public_id).catch(() => console.error("Property photo cleanup failed"));
    throw error;
  }
}

function galleryTarget(tenantId: number, propertyId: number, roomId?: number) {
  const property = { tenantId, deletedAt: null };
  if (roomId !== undefined) {
    const where = { id: roomId, propertyId, deletedAt: null, property };
    return {
      read: () => prisma.room.findFirst({ where, select: { images: true } }),
      save: (previous: string[], images: string[]) => prisma.room.updateMany({
        where: { ...where, images: { equals: previous } }, data: { images },
      }),
    };
  }
  const where = { ...property, id: propertyId };
  return {
    read: () => prisma.property.findFirst({ where, select: { images: true } }),
    save: (previous: string[], images: string[]) => prisma.property.updateMany({
      where: { ...where, images: { equals: previous } }, data: { images },
    }),
  };
}

export async function appendTenantPhoto(tenantId: number, propertyId: number, photo: Buffer, roomId?: number) {
  const target = galleryTarget(tenantId, propertyId, roomId);
  const current = await target.read();
  if (!current) throw new AppError(404, "Property or room not found.");
  if (current.images.length >= 12) throw new AppError(400, "This gallery already has 12 photos.");
  const asset = await uploadPropertyPhoto(photo);
  try {
    const images = [...current.images, asset.secure_url];
    const result = await target.save(current.images, images);
    if (!result.count) throw new AppError(409, "The gallery changed. Refresh and try again.");
    return { images };
  } catch (error) {
    await removeImage(asset.public_id).catch(() => console.error("Property photo cleanup failed"));
    throw error;
  }
}

export async function selectTenantCover(tenantId: number, propertyId: number, photo: string) {
  const target = galleryTarget(tenantId, propertyId);
  const current = await target.read();
  if (!current?.images.includes(photo)) throw new AppError(404, "Photo not found in this gallery.");
  const images = [photo, ...current.images.filter((url) => url !== photo)];
  const result = await target.save(current.images, images);
  if (!result.count) throw new AppError(409, "The gallery changed. Refresh and try again.");
  return { images };
}

export async function removeTenantPhoto(tenantId: number, propertyId: number, photo: string, roomId?: number) {
  const target = galleryTarget(tenantId, propertyId, roomId);
  const current = await target.read();
  if (!current?.images.includes(photo)) throw new AppError(404, "Photo not found in this gallery.");
  const images = current.images.filter((url) => url !== photo);
  const result = await target.save(current.images, images);
  if (!result.count) throw new AppError(409, "The gallery changed. Refresh and try again.");
  return { images };
}

export async function createTenantProperty(tenantId: number, input: Input, photo?: Buffer) {
  const point = await propertyCoordinates(input);
  const asset = photo ? await uploadPropertyPhoto(photo) : undefined;
  const save = () => saveProperty(tenantId, input, point, asset ? [asset.secure_url] : []);
  try {
    return await save().catch((error: unknown) => {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034") return save();
      throw error;
    });
  } catch (error) {
    if (asset) await removeImage(asset.public_id).catch(() => console.error("Property photo cleanup failed"));
    throw error;
  }
}
