"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import styles from "../../../../app/tenant/properties/properties.module.css";
import { ApiError, apiFetch } from "../../../../lib/api";
import DestinationField from "../../../home/destinationField";
import RoomForm from "./RoomForm";

function PropertyDetails() {
  return (
    <fieldset className={styles.panel}>
      <legend>Property details</legend>
      <div className={styles.grid}>
        <label>Property name <input name="name" placeholder="e.g. Vila Pinus Cisarua" maxLength={120} required /></label>
        <label>Category
          <select name="category" defaultValue="" required>
            <option value="">Select a category</option>
            {["Villa", "Hotel", "Apartment", "Guest House"].map((name) => <option key={name}>{name}</option>)}
          </select>
        </label>
      </div>
      <label>Description <textarea name="description" placeholder="Describe the stay and its amenities" rows={4} maxLength={2000} required /></label>
      <div>
        <label>Cover photo (optional) <input name="photo" type="file" accept="image/jpeg,image/png,image/webp" aria-describedby="photo-hint" /></label>
        <p id="photo-hint" className={styles.hint}>JPG, PNG or WebP up to 3 MB.</p>
      </div>
    </fieldset>
  );
}

function GuestInformation() {
  return (
    <fieldset className={styles.panel}>
      <legend>Guest information</legend>
      <label>Check-in instructions (optional) <textarea name="checkInInstructions" rows={3} maxLength={2000} /></label>
      <label>House rules (optional) <textarea name="houseRules" rows={3} maxLength={2000} /></label>
    </fieldset>
  );
}

async function publish(form: HTMLFormElement) {
  const data = new FormData(form);
  const photo = data.get("photo");
  if (photo instanceof File && photo.size > 3 * 1024 * 1024) throw new Error("Choose a cover photo up to 3 MB.");
  return apiFetch<{ id: number }>("/tenant/properties", { method: "POST", body: data });
}

function formError(error: unknown) {
  if (error instanceof ApiError && error.status === 401) return "Your session expired. Log in again to publish.";
  if (error instanceof ApiError && error.status === 403) return "A tenant account is required to publish.";
  if (error instanceof ApiError && error.status === 0) return "Could not connect to the server. Please try again.";
  return error instanceof Error ? error.message : "Could not publish the property.";
}

export default function PropertyForm() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setError("");
    setPending(true);
    void publish(event.currentTarget)
      .then(() => router.replace("/tenant/properties?published=1"))
      .catch((cause: unknown) => { setError(formError(cause)); setPending(false); });
  }
  return (
    <form className={styles.form} onSubmit={submit} aria-busy={pending}>
      <PropertyDetails />
      <fieldset className={styles.panel}>
        <legend>Location</legend>
        <DestinationField cityRequired className={styles.destination} />
        <label>Street address <input name="address" placeholder="Street name and building number" maxLength={300} required /></label>
      </fieldset>
      <RoomForm />
      <GuestInformation />
      {error && <p className={styles.error} role="alert">{error}</p>}
      <div className={styles.actions}>
        <Link href="/tenant/properties">Cancel</Link>
        <button className={styles.button} disabled={pending}>{pending ? "Publishing…" : "Publish property"}</button>
      </div>
    </form>
  );
}
