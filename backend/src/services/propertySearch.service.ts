import type { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { getNights, toDateOnly } from "../utils/date.js";
import { distanceKm } from "./geocoding.service.js";
import { findRegencyCenter } from "./region.service.js";

type Stay = {
  destination: string; province?: string; city?: string; nearest?: "true";
  checkIn: string; nights: number; guests: number; rooms: number;
};
type Booking = { checkIn: Date; checkOut: Date };
const lombokAreas = ["Lombok", "Mataram"];

function matchesDestination(destination: string): Prisma.PropertyWhereInput[] {
  const areas = destination.toLowerCase() === "lombok" ? lombokAreas : [destination];
  return areas.flatMap((area) => [
    { city: { contains: area, mode: "insensitive" } },
    { province: { equals: area, mode: "insensitive" } },
  ]);
}

function locationFilter({ destination, province, city }: Stay): Prisma.PropertyWhereInput {
  if (!province) return { OR: matchesDestination(destination) };
  const provinceNames = [province, province.replace(/^DI\s+/i, "")];
  const cityNames = city ? [city, city.replace(/^(?:Kabupaten|Kota)\s+/i, "")] : [];
  return {
    province: { in: provinceNames, mode: "insensitive" },
    city: city ? { in: cityNames, mode: "insensitive" } : undefined,
  };
}

function activeBookings(checkIn: Date, checkOut: Date): Prisma.TransactionWhereInput {
  return {
    checkIn: { lt: checkOut },
    checkOut: { gt: checkIn },
    OR: [
      { status: { in: ["WAITING_CONFIRMATION", "PROCESSED"] } },
      { status: "WAITING_PAYMENT", paymentDeadline: { gt: new Date() } },
    ],
  };
}

function availableRooms(stay: Stay, checkIn: Date, checkOut: Date): Prisma.RoomWhereInput {
  return {
    deletedAt: null,
    quantity: { gte: stay.rooms },
    maxGuests: { gte: Math.ceil(stay.guests / stay.rooms) },
    roomAvailabilities: {
      none: { isAvailable: false, startDate: { lt: checkOut }, endDate: { gte: checkIn } },
    },
  };
}

function findProperties(stay: Stay, checkIn: Date, checkOut: Date) {
  return prisma.property.findMany({
    where: { deletedAt: null, ...locationFilter(stay) },
    include: {
      category: { select: { name: true } },
      reviews: { select: { rating: true } },
      rooms: { where: availableRooms(stay, checkIn, checkOut), include: {
        transactions: { where: activeBookings(checkIn, checkOut), select: { checkIn: true, checkOut: true } },
      } },
    },
    orderBy: { id: "asc" },
  });
}

function countBooked(bookings: Booking[], night: Date) {
  return bookings.filter((stay) => stay.checkIn <= night && night < stay.checkOut).length;
}

type SearchProperty = Awaited<ReturnType<typeof findProperties>>[number];

type ResultRoom = Pick<SearchProperty["rooms"][number], "basePrice" | "maxGuests" | "images">;

function toResult(property: Omit<SearchProperty, "rooms">, room: ResultRoom, origin?: { lat: number; lng: number }) {
  const ratings = property.reviews.map((review) => review.rating);
  const rating = ratings.length ? (ratings.reduce((sum, value) => sum + value, 0) / ratings.length).toFixed(2) : "";
  return {
    id: property.id, name: property.name, location: `${property.city}, ${property.province}`,
    category: property.category.name, label: property.category.name, price: room.basePrice,
    rating, reviews: ratings.length, highlights: `Up to ${room.maxGuests} guests per room`,
    photo: property.images[0] ?? room.images[0] ?? "",
    ...(origin && { distanceKm: distanceKm(origin, { lat: property.latitude, lng: property.longitude }) }),
  };
}

function findAvailableRoom(property: SearchProperty, nights: Date[], rooms: number) {
  return property.rooms.filter((room) => nights.every((night) =>
    room.quantity - countBooked(room.transactions, night) >= rooms))
    .sort((a, b) => a.basePrice - b.basePrice)[0];
}

export async function searchStays(stay: Stay) {
  const checkIn = toDateOnly(stay.checkIn);
  const checkOut = new Date(checkIn);
  checkOut.setUTCDate(checkOut.getUTCDate() + stay.nights);
  const nights = getNights(checkIn, checkOut);
  const properties = await findProperties(stay, checkIn, checkOut);
  const origin = stay.nearest && stay.city && stay.province
    ? await findRegencyCenter(stay.city, stay.province).catch(() => undefined) : undefined;
  return properties.flatMap((property) => {
    const room = findAvailableRoom(property, nights, stay.rooms);
    return room ? [toResult(property, room, origin)] : [];
  });
}

export async function listProperties(province?: string) {
  const properties = await prisma.property.findMany({
    where: {
      deletedAt: null,
      ...(province && { province: { equals: province, mode: "insensitive" } }),
      rooms: { some: { deletedAt: null, quantity: { gt: 0 } } },
    },
    include: {
      category: { select: { name: true } },
      reviews: { select: { rating: true } },
      rooms: { where: { deletedAt: null, quantity: { gt: 0 } }, orderBy: { basePrice: "asc" }, take: 1 },
    },
    orderBy: { id: "asc" },
  });
  return properties.flatMap((property) => property.rooms[0] ? [toResult(property, property.rooms[0])] : []);
}
