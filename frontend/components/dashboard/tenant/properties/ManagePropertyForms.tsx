"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import type { TenantPropertyDetails, TenantRoom } from "../../../../app/tenant/properties/access";
import styles from "../../../../app/tenant/properties/properties.module.css";
import { apiFetch } from "../../../../lib/api";
import { RoomInputs } from "./RoomForm";

function EditForm({ path, legend, button, children, method = "PATCH" }: {
  path: string; legend: string; button: string; children: ReactNode; method?: "POST" | "PATCH";
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<{ success: boolean; message: string }>();
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const fields = Object.fromEntries(new FormData(form));
    setPending(true);
    setResult(undefined);
    try {
      await apiFetch(path, { method, body: JSON.stringify(fields) });
      if (method === "POST") form.reset();
      setResult({ success: true, message: "Changes saved." });
      router.refresh();
    } catch (error) {
      setResult({ success: false, message: error instanceof Error ? error.message : "Could not save the changes." });
    } finally { setPending(false); }
  }
  return (
    <form className={styles.form} onSubmit={submit} onChange={() => setResult(undefined)}>
      <fieldset className={styles.panel} disabled={pending}>
        <legend>{legend}</legend>
        {children}
        {result && <p role={result.success ? "status" : "alert"} className={result.success ? styles.success : styles.error}>{result.message}</p>}
        <div className={styles.actions}>
          <button className={styles.button} type="submit">{pending ? "Saving…" : button}</button>
        </div>
      </fieldset>
    </form>
  );
}

export function AddRoomType({ propertyId }: { propertyId: number }) {
  return <EditForm path={`/tenant/properties/${propertyId}/rooms`} method="POST" legend="Add room type" button="Add room type">
    <p>Add another option if guests can book it separately.</p>
    <RoomInputs />
  </EditForm>;
}

function RoomBlocks({ path, blocks }: { path: string; blocks: TenantRoom["roomAvailabilities"] }) {
  const router = useRouter();
  const [pending, setPending] = useState<number>();
  const [error, setError] = useState("");
  async function remove(id: number) {
    setPending(id);
    setError("");
    try {
      await apiFetch(`${path}/${id}`, { method: "DELETE" });
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not remove the date block.");
    } finally { setPending(undefined); }
  }
  if (!blocks.length) return <p>No upcoming blocked dates.</p>;
  return <div>
    <ul>{blocks.map((block) => <li key={block.id} className={styles.header}>
      <span>{block.startDate.slice(0, 10)} – {block.endDate.slice(0, 10)}</span>
      <button className={styles.manage} type="button" disabled={pending !== undefined} onClick={() => void remove(block.id)}>
        {pending === block.id ? "Removing…" : "Remove block"}
      </button>
    </li>)}</ul>
    {error && <p role="alert" className={styles.error}>{error}</p>}
  </div>;
}

export function RoomAvailability({ propertyId, room }: { propertyId: number; room: TenantRoom }) {
  const path = `/tenant/properties/${propertyId}/rooms/${room.id}/blocks`;
  return <EditForm path={path} method="POST" legend="Availability" button="Block dates">
    <p>Block all units of this option for the selected nights, including the last night. Existing bookings stay on your calendar.</p>
    <RoomBlocks path={path} blocks={room.roomAvailabilities} />
    <div className={styles.grid}>
      <label>First night <input name="startDate" type="date" required /></label>
      <label>Last night <input name="endDate" type="date" required /></label>
    </div>
  </EditForm>;
}

export function EditPropertyDetails({ property }: { property: TenantPropertyDetails }) {
  return (
    <EditForm path={`/tenant/properties/${property.id}`} legend="Property details" button="Save property details">
      <label>Property name <input name="name" defaultValue={property.name} maxLength={120} required /></label>
      <label>Street address <input name="address" defaultValue={property.address} maxLength={300} required /></label>
      <label>Description <textarea name="description" defaultValue={property.description} rows={4} maxLength={2000} required /></label>
      <label>Check-in instructions (optional)
        <textarea name="checkInInstructions" defaultValue={property.checkInInstructions ?? ""} rows={3} maxLength={2000} />
      </label>
      <label>House rules (optional)
        <textarea name="houseRules" defaultValue={property.houseRules ?? ""} rows={3} maxLength={2000} />
      </label>
    </EditForm>
  );
}

export function EditRoomDetails({ propertyId, room }: { propertyId: number; room: TenantRoom }) {
  return (
    <EditForm path={`/tenant/properties/${propertyId}/rooms/${room.id}`} legend={room.name} button="Save room details">
      <div className={styles.grid}>
        <label>Room name <input name="roomName" defaultValue={room.name} maxLength={120} required /></label>
        <label>Nightly price (IDR)
          <input name="basePrice" type="number" min={1} max={2147483647} defaultValue={room.basePrice} required />
        </label>
        <label>Guests per unit <input name="maxGuests" type="number" min={1} max={2147483647} defaultValue={room.maxGuests} required /></label>
        <label>Bookable units <input name="quantity" type="number" min={1} max={2147483647} defaultValue={room.quantity} required /></label>
      </div>
      <label>Room description <textarea name="roomDescription" defaultValue={room.description} rows={3} maxLength={2000} required /></label>
    </EditForm>
  );
}
