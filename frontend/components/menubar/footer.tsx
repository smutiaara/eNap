import Link from "next/link";
import styles from "./footer.module.css";

function AboutLinks() {
  return (
    <div className={styles.group}>
      <h2>eNap</h2>
      <details><summary>About Us</summary><p>eNap helps you compare stays and prices by date.</p></details>
      <details><summary>Careers</summary><p>There are no open positions listed at the moment.</p></details>
    </div>
  );
}

function HelpLinks() {
  return (
    <div className={styles.group}>
      <h2>Help</h2>
      <details><summary>How to Book</summary><p>Choose a destination and dates, then open the details of a property you like.</p></details>
      <details><summary>Cancellation Policy</summary><p>Cancellation terms will be shown when booking is available.</p></details>
    </div>
  );
}

function TenantLinks() {
  return (
    <div className={styles.group}>
      <h2>Tenant</h2>
      <Link href="/tenant-register">List a Property</Link>
      <Link href="/tenant-login">Tenant Login</Link>
    </div>
  );
}

function FooterBrand() {
  return (
    <div className={styles.brand}>
      <Link href="/">eNap.</Link>
      <p>Compare prices, pick a date, and find the right stay.</p>
    </div>
  );
}

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.content}>
        <FooterBrand />
        <AboutLinks />
        <HelpLinks />
        <TenantLinks />
        <small className={styles.copyright}>© 2026 eNap. All rights reserved.</small>
      </div>
    </footer>
  );
}
