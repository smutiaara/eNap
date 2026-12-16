import { DM_Sans, Plus_Jakarta_Sans } from "next/font/google";
import Link from "next/link";
import type { ReactNode } from "react";
import styles from "./properties.module.css";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta" });
const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-dm-sans" });

export default function TenantPropertiesLayout({ children }: { children: ReactNode }) {
  return (
    <div className={`${styles.workspace} ${jakarta.variable} ${dmSans.variable}`}>
      <header className={styles.topbar}>
        <div>
          <Link className={styles.brand} href="/" aria-label="eNap home">eNap.</Link>
          <nav aria-label="Tenant navigation">
            <Link href="/tenant/properties">My Properties</Link>
            <Link href="/tenant/orders">Manage Bookings</Link>
          </nav>
        </div>
      </header>
      {children}
    </div>
  );
}
