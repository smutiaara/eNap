const DAY_MS = 24 * 60 * 60 * 1000;

export function toDateOnly(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

export function formatDateOnly(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function todayInJakarta(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
}

// Sudah lewat TANGGAL check-out (WIB): baru true mulai keesokan harinya
export function hasCheckedOut(checkOut: Date): boolean {
  return formatDateOnly(checkOut) < todayInJakarta();
}

export function getNights(checkIn: Date, checkOut: Date): Date[] {
  const nights: Date[] = [];
  for (let t = checkIn.getTime(); t < checkOut.getTime(); t += DAY_MS) {
    nights.push(new Date(t));
  }
  return nights;
}

// Jam sekarang di WIB (0–23), dipakai untuk menjadwalkan pengingat check-in pukul 12.00
export function hourInJakarta(): number {
  return Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Jakarta",
      hour: "2-digit",
      hourCycle: "h23",
    }).format(new Date()),
  );
}
