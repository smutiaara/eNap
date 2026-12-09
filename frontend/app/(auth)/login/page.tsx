import { DM_Sans, Plus_Jakarta_Sans } from "next/font/google";
import Link from "next/link";
import LoginForm from "./loginForm";
import styles from "./login.module.css";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"] });
const dmSans = DM_Sans({ subsets: ["latin"] });

export const metadata = { title: "Log in | eNap" };

export default function LoginPage() {
  return (
    <main lang="en" className={`${styles.page} ${jakarta.className}`}>
      <section className={styles.card} aria-labelledby="login-title">
        <Link href="/" className={`${styles.logo} ${dmSans.className}`}>eNap<span>.</span></Link>
        <h1 id="login-title">Welcome back</h1>
        <p className={styles.intro}>Log in to book a stay and track your bookings.</p>
        <LoginForm />
        <p className={styles.footer}>Don’t have an account? <Link href="/register">Sign up</Link></p>
      </section>
    </main>
  );
}
