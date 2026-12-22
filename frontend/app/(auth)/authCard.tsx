import { DM_Sans, Plus_Jakarta_Sans } from "next/font/google";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { GoogleNotice } from "./authClient";
import styles from "./login/login.module.css";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"] });
const dmSans = DM_Sans({ subsets: ["latin"] });

type Props = { title: string; intro: string; children: ReactNode; footer: ReactNode };

function AuthHeader() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4">
      <Link href="/" aria-label="eNap home" className={`${styles.logo} ${dmSans.className}`}>eNap<span>.</span></Link>
      <Link href="/" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-[#8a3c1a] hover:underline">
        <span aria-hidden="true">←</span> Back to home
      </Link>
    </div>
  );
}

export default function AuthCard({ title, intro, children, footer }: Props) {
  return (
    <main lang="en" className={`${styles.page} ${jakarta.className}`}>
      <section className={styles.card} aria-labelledby="auth-title">
        <AuthHeader />
        <h1 id="auth-title">{title}</h1>
        <p className={styles.intro}>{intro}</p>
        <Suspense fallback={null}><GoogleNotice /></Suspense>
        {children}
        <p className={styles.footer}>{footer}</p>
      </section>
    </main>
  );
}
