import type { Prisma } from "@prisma/client";
import { sendMail } from "../utils/mailer.js";
import { bookingConfirmationTemplate } from "../views/emails/booking-confirmation.js";
import { checkInReminderTemplate } from "../views/emails/checkin-reminder.js";

const DAY_MS = 24 * 60 * 60 * 1000;

// Dipakai kalau tenant belum mengisi tata cara / aturan di propertinya
const DEFAULT_CHECKIN_INSTRUCTIONS =
  "Tunjukkan email ini dan kartu identitas (KTP/paspor) saat check-in.\nHubungi pengelola properti kalau kamu akan tiba di luar jam operasional.";
const DEFAULT_HOUSE_RULES =
  "Jaga kebersihan dan ketenangan selama menginap.\nJumlah tamu tidak boleh melebihi kapasitas kamar.";

// Data yang dibutuhkan email. Query lain bisa memakai ini sebagai `include`.
export const bookingEmailInclude = {
  user: { select: { name: true, email: true } },
  room: {
    select: {
      name: true,
      property: {
        select: { name: true, address: true, city: true, checkInInstructions: true, houseRules: true },
      },
    },
  },
} satisfies Prisma.TransactionInclude;

type BookingEmailData = {
  id: number;
  orderNumber: string;
  checkIn: Date;
  checkOut: Date;
  guests: number;
  totalPrice: number;
  user: { name: string; email: string };
  room: {
    name: string;
    property: {
      name: string;
      address: string;
      city: string;
      checkInInstructions: string | null;
      houseRules: string | null;
    };
  };
};

// Kolom @db.Date disimpan jam 00:00 UTC, jadi diformat dengan timeZone UTC
// supaya tanggalnya tidak bergeser di server mana pun.
function formatDate(date: Date) {
  return date.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

function formatRupiah(value: number) {
  return "Rp" + value.toLocaleString("id-ID");
}

// Isi bersama untuk email konfirmasi dan pengingat
function buildEmailData(trx: BookingEmailData) {
  const property = trx.room.property;
  return {
    guestName: trx.user.name,
    orderNumber: trx.orderNumber,
    propertyName: property.name,
    propertyAddress: `${property.address}, ${property.city}`,
    roomName: trx.room.name,
    checkIn: formatDate(trx.checkIn),
    checkOut: formatDate(trx.checkOut),
    nights: Math.round((trx.checkOut.getTime() - trx.checkIn.getTime()) / DAY_MS),
    guests: trx.guests,
    totalPrice: formatRupiah(trx.totalPrice),
    checkInInstructions: property.checkInInstructions?.trim() || DEFAULT_CHECKIN_INSTRUCTIONS,
    houseRules: property.houseRules?.trim() || DEFAULT_HOUSE_RULES,
    orderUrl: `${process.env.APP_URL}/transactions/${trx.id}`,
  };
}

export async function sendBookingConfirmation(trx: BookingEmailData) {
  await sendMail(
    trx.user.email,
    `Booking dikonfirmasi · ${trx.orderNumber}`,
    bookingConfirmationTemplate,
    buildEmailData(trx),
  );
}

export async function sendCheckInReminder(trx: BookingEmailData) {
  await sendMail(
    trx.user.email,
    `Pengingat check-in · ${trx.room.property.name}`,
    checkInReminderTemplate,
    buildEmailData(trx),
  );
}
