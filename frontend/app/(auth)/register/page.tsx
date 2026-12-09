import { DM_Sans, Plus_Jakarta_Sans } from "next/font/google";
import Link from "next/link";
import styles from "../login/login.module.css";
import RegisterForm from "./registerForm";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"] });
const dmSans = DM_Sans({ subsets: ["latin"] });

export const metadata = { title: "Sign up | eNap" };

export default function RegisterPage() {
  return (
    <main lang="en" className={`${styles.page} ${jakarta.className}`}>
      <section className={styles.card} aria-labelledby="register-title">
        <Link href="/" className={`${styles.logo} ${dmSans.className}`}>eNap<span>.</span></Link>
        <h1 id="register-title">Create an eNap account</h1>
        <p className={styles.intro}>Find stays on your favorite dates and manage your bookings in one place.</p>
        <RegisterForm />
        <p className={styles.footer}>Already have an account? <Link href="/login">Log in</Link></p>
      </section>
    </main>
  );
}
