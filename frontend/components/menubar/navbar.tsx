import Link from "next/link";
import styles from "../../app/home.module.css";

function AccountLinks() {
  return (
    <div className={styles.account}>
      <Link href="/login">Log in</Link>
      <Link href="/register" className={styles.signup}>Sign up</Link>
    </div>
  );
}

export default function Navbar({ active = "home" }: { active?: "home" | "properties" }) {
  return (
    <header className={styles.header}>
      <Link href="/" className={styles.logo} aria-label="eNap, Home">eNap.</Link>
      <nav className={styles.navigation} aria-label="Main navigation">
        <Link href="/" aria-current={active === "home" ? "page" : undefined}>Home</Link>
        <Link href="/properties" aria-current={active === "properties" ? "page" : undefined}>Find Stays</Link>
        <Link href="/tenant-register">Become a Tenant</Link>
      </nav>
      <AccountLinks />
    </header>
  );
}
