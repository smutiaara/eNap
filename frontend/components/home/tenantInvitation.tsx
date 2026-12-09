import Link from "next/link";
import styles from "./tenantInvitation.module.css";

function TenantCopy() {
  return (
    <div>
      <p className={styles.label}>eNap Partner Program</p>
      <h2 id="tenant-title">Have a property to rent out?</h2>
      <p>Sign up as a tenant to set seasonal rates, manage room availability, and track bookings.</p>
    </div>
  );
}

export default function TenantInvitation() {
  return (
    <section className={styles.invitation} aria-labelledby="tenant-title">
      <TenantCopy />
      <details className={styles.revenue}>
        <summary>Learn About Revenue Sharing</summary>
        <p>Revenue-sharing terms have yet to be announced.</p>
      </details>
      <Link href="/tenant-register" className={styles.register}>Become a Tenant</Link>
    </section>
  );
}
