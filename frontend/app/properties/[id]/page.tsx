import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { apiServer } from "../../../lib/api-server";
import type { BookingQuote } from "../../../types/transaction";

type Room = { id: number; name: string; description: string; basePrice: number; maxGuests: number; images: string[] };
type Property = { name: string; description: string; city: string; province: string; images: string[];
  houseRules: string | null; category: { name: string }; rooms: Room[] };
type Trip = { checkIn: string; checkOut: string; guests: string };
type Props = PageProps<"/properties/[id]">;
const rupiah = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });

function photosOnly(images: string[]) {
  return images.filter((url) => /^https:\/\/[^\s/]+\//.test(url) || /^\/(?![/\\])/.test(url));
}

function Photos({ images, name }: { images: string[]; name: string }) {
  const photos = photosOnly(images);
  if (!photos.length) return null;
  return <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
    {photos.map((photo, index) => <li key={`${photo}-${index}`} className="relative aspect-[4/3] overflow-hidden rounded-xl">
      <Image src={photo} alt={`${name} photo ${index + 1}`} fill unoptimized className="object-cover"
        sizes="(max-width: 640px) 45vw, 33vw" />
    </li>)}
  </ul>;
}

function TripForm({ trip }: { trip: Trip }) {
  return <form className="grid gap-3 rounded-2xl border border-outline bg-white p-4 sm:grid-cols-4 sm:items-end">
    <label className="grid gap-1">Check-in <input className="rounded-lg border border-outline p-2" name="checkIn" type="date" defaultValue={trip.checkIn} required /></label>
    <label className="grid gap-1">Check-out <input className="rounded-lg border border-outline p-2" name="checkOut" type="date" defaultValue={trip.checkOut} required /></label>
    <label className="grid gap-1">Guests <input className="rounded-lg border border-outline p-2" name="guests" type="number" min={1} defaultValue={trip.guests} required /></label>
    <button className="rounded-lg bg-primary-600 p-2 font-semibold text-white">Check availability</button>
  </form>;
}

function tripQuery(trip: Trip) {
  const { checkIn, checkOut, guests } = trip;
  return /^\d{4}-\d{2}-\d{2}$/.test(checkIn) && /^\d{4}-\d{2}-\d{2}$/.test(checkOut)
    && checkOut > checkIn && /^[1-9]\d*$/.test(guests) ? new URLSearchParams(trip).toString() : "";
}

async function RoomBooking({ room, query }: { room: Room; query: string }) {
  if (!query) return <p>{rupiah.format(room.basePrice)} / night · Select dates to book</p>;
  const quote = await apiServer<{ data: BookingQuote }>(`/transactions/quote?roomId=${room.id}&${query}`);
  if (!quote.ok) return <p role="status">{quote.status === 409 || quote.status === 400
    ? "Unavailable for these dates or guest count." : "Could not check availability. Please try again."}</p>;
  return <div className="flex flex-wrap items-center justify-between gap-3">
    <p><strong>{rupiah.format(quote.data.data.totalPrice)}</strong> total for {quote.data.data.nights} night(s)</p>
    <Link className="rounded-lg bg-primary-600 px-4 py-2 font-semibold text-white" href={`/booking/${room.id}?${query}`}>Book now</Link>
  </div>;
}

function Rooms({ rooms, trip }: { rooms: Room[]; trip: Trip }) {
  const query = tripQuery(trip);
  return <section className="grid gap-4" aria-labelledby="room-types">
    <h2 id="room-types" className="text-2xl font-bold">Stay options</h2>
    <TripForm trip={trip} />
    {!query && trip.checkIn && trip.checkOut && <p role="status">Choose a check-out date after check-in and enter the guest count.</p>}
    {rooms.length === 0 && <p>No stay options are available yet.</p>}
    {rooms.map((room) => <article key={room.id} className="grid gap-3 rounded-2xl border border-outline bg-white p-5">
      <h3 className="text-xl font-bold">{room.name}</h3>
      <p>Up to {room.maxGuests} guests</p>
      <p className="whitespace-pre-line">{room.description}</p>
      <Photos images={room.images} name={room.name} />
      <Suspense fallback={<p>Checking availability…</p>}><RoomBooking room={room} query={query} /></Suspense>
    </article>)}
  </section>;
}

async function PropertyDetails({ params, searchParams }: Props) {
  const [{ id }, search] = await Promise.all([params, searchParams]);
  const result = await apiServer<Property>(`/properties/${encodeURIComponent(id)}`);
  if (!result.ok) return <main className="mx-auto max-w-5xl p-6 text-ink-900">
    <Link href="/properties">← Back to stays</Link>
    <h1 className="mt-3 text-3xl font-bold">{result.status === 404 ? "Property not found" : "Could not load this property"}</h1>
  </main>;
  const property = result.data;
  const trip = { checkIn: typeof search.checkIn === "string" ? search.checkIn : "",
    checkOut: typeof search.checkOut === "string" ? search.checkOut : "", guests: typeof search.guests === "string" ? search.guests : "2" };
  return <main className="mx-auto grid max-w-6xl gap-6 px-5 py-8 text-ink-900">
    <Link className="font-semibold text-primary-700" href="/properties">← Back to stays</Link>
    <header className="rounded-2xl bg-primary-50 p-6">
      <h1 className="text-3xl font-bold sm:text-4xl">{property.name}</h1>
      <p className="mt-2">{property.category.name} · {property.city}, {property.province}</p>
    </header>
    <Photos images={property.images} name={property.name} />
    <section className="grid gap-2 rounded-2xl border border-outline bg-white p-5">
      <h2 className="text-xl font-bold">About this stay</h2>
      <p className="whitespace-pre-line">{property.description}</p>
      {property.houseRules && <><h3 className="mt-3 font-bold">House rules</h3><p className="whitespace-pre-line">{property.houseRules}</p></>}
    </section>
    <Rooms rooms={property.rooms} trip={trip} />
  </main>;
}

export default function PropertyDetailPage(props: Props) {
  return <div className="min-h-screen bg-surface-50 font-sans [color-scheme:light]">
    <Suspense fallback={<p className="p-6 text-ink-900">Loading property…</p>}><PropertyDetails {...props} /></Suspense>
  </div>;
}
