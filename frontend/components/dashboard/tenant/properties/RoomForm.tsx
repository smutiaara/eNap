import styles from "../../../../app/tenant/properties/properties.module.css";

export function RoomInputs() {
  return (
    <>
      <label>Room name <input name="roomName" maxLength={120} required /></label>
      <label>Room description <textarea name="roomDescription" rows={3} maxLength={2000} required /></label>
      <div className={styles.grid}>
        <label>Nightly price (IDR) <input name="basePrice" type="number" min={1} max={2147483647} required /></label>
        <label>Guests per room <input name="maxGuests" type="number" min={1} max={2147483647} required /></label>
        <label>Number of identical bookable units <input name="quantity" type="number" min={1} max={2147483647} required /></label>
      </div>
    </>
  );
}

export default function RoomForm() {
  return (
    <fieldset className={styles.panel}>
      <legend>First stay option</legend>
      <p>For a villa rented as a whole, enter its total guest capacity and one bookable unit.</p>
      <RoomInputs />
    </fieldset>
  );
}
