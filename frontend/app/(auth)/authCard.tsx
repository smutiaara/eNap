import { DM_Sans, Plus_Jakarta_Sans } from "next/font/google";
import Link from "next/link";
import type { ReactNode } from "react";
import styles from "./login/login.module.css";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"] });
const dmSans = DM_Sans({ subsets: ["latin"] });

type Props = { title: string; intro: string; children: ReactNode; footer: ReactNode };

export default function AuthCard({ title, intro, children, footer }: Props) {
  return (
    <main lang="en" className={`${styles.page} ${jakarta.className}`}>
      <section className={styles.card} aria-labelledby="auth-title">
        <Link href="/" className={`${styles.logo} ${dmSans.className}`}>eNap<span>.</span></Link>
        <h1 id="auth-title">{title}</h1>
        <p className={styles.intro}>{intro}</p>
        {children}
        <p className={styles.footer}>{footer}</p>
      </section>
    </main>
  );
}
