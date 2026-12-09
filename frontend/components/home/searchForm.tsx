"use client";

import { useState, type FormEvent } from "react";
import styles from "./searchForm.module.css";

const destinations = ["Bali", "Bandung", "Yogyakarta", "Lombok"];
const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" });

function localToday() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

function CheckInField() {
  return (
    <label className={styles.field}>Check-in
      <input name="checkIn" type="date" required
        onFocus={(event) => { event.currentTarget.min = localToday(); }}
        onInput={(event) => event.currentTarget.setCustomValidity("")} />
    </label>
  );
}

function StayFields() {
  return (
    <>
      <label className={styles.field}>Destination
        <select name="destination" defaultValue="Bali" required>
          {destinations.map((place) => <option key={place}>{place}</option>)}
        </select>
      </label>
      <CheckInField />
      <label className={styles.field}>Duration (nights) <input name="nights" type="number" min="1" defaultValue="3" required /></label>
    </>
  );
}

function GuestFields() {
  const [guests, setGuests] = useState("2");
  const [rooms, setRooms] = useState("1");
  return (
    <details className={styles.guestGroup}>
      <summary className={styles.field}>Guests & Rooms <strong>{guests || "–"} {guests === "1" ? "guest" : "guests"}, {rooms || "–"} {rooms === "1" ? "room" : "rooms"}</strong></summary>
      <div className={styles.guestInputs}>
        <label className={styles.field}>Guests <input name="guests" type="number" min="1" required
          value={guests} onChange={(event) => setGuests(event.target.value)} /></label>
        <label className={styles.field}>Rooms <input name="rooms" type="number" min="1" required
          value={rooms} onChange={(event) => setRooms(event.target.value)} /></label>
      </div>
    </details>
  );
}

function searchSummary(data: FormData) {
  const date = dateFormat.format(new Date(`${data.get("checkIn")}T00:00:00Z`));
  return `Search preview: ${data.get("destination")}, check-in on ${date}. Nights: ${data.get("nights")}, guests: ${data.get("guests")}, rooms: ${data.get("rooms")}.`;
}

function validateDate(form: HTMLFormElement) {
  const date = form.elements.namedItem("checkIn") as HTMLInputElement;
  if (date.value >= localToday()) return true;
  date.setCustomValidity("Choose a check-in date on or after today.");
  date.reportValidity();
  return false;
}

function revealInvalidField(event: FormEvent<HTMLFormElement>) {
  const group = (event.target as HTMLElement).closest("details");
  if (group) group.open = true;
}

function submitSearch(event: FormEvent<HTMLFormElement>, showSummary: (message: string) => void) {
  event.preventDefault();
  const form = event.currentTarget;
  if (validateDate(form)) showSummary(searchSummary(new FormData(form)));
}

export default function SearchForm() {
  const [summary, setSummary] = useState("");
  return (
    <form className={styles.form} aria-label="Find stays"
      onChange={() => setSummary("")} onInvalidCapture={revealInvalidField}
      onSubmit={(event) => submitSearch(event, setSummary)}>
      <StayFields />
      <GuestFields />
      <button className={styles.submit} type="submit">Search Stays</button>
      <output className={styles.status}>{summary}</output>
    </form>
  );
}
