"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { apiFetch } from "../../lib/api";
import styles from "../../app/home.module.css";

type User = { name: string; role: "USER" | "TENANT" };

function useAccount() {
  const [user, setUser] = useState<User | null>();
  const [error, setError] = useState("");
  const router = useRouter();
  useEffect(() => {
    const controller = new AbortController();
    apiFetch<{ user: User | null }>("/auth/session", { signal: controller.signal, cache: "no-store" })
      .then(({ user }) => { if (!controller.signal.aborted) setUser(user); })
      .catch(() => { if (!controller.signal.aborted) setUser(null); });
    return () => controller.abort();
  }, []);
  const signOut = () => apiFetch("/auth/logout", { method: "POST" })
    .then(() => { setUser(null); router.replace("/"); router.refresh(); })
    .catch(() => setError("Could not log out. Please try again."));
  return { user, error, signOut };
}

function GuestLinks() {
  return (
    <>
      <Link href="/login">Log in</Link>
      <Link href="/register" className={styles.signup}>Sign up</Link>
    </>
  );
}

export default function AccountLinks() {
  const { user, error, signOut } = useAccount();
  return (
    <div className={styles.account}>
      {user === null && <GuestLinks />}
      {user && <>
        {user.role === "TENANT" && <Link href="/tenant/properties">My Properties</Link>}
        <Link href={user.role === "TENANT" ? "/tenant/orders" : "/transactions"}>
          {user.role === "TENANT" ? "Manage Bookings" : "My Bookings"}
        </Link>
        <button className={styles.signup} type="button" onClick={() => void signOut()}>Log out</button>
      </>}
      {error && <span role="alert">{error}</span>}
    </div>
  );
}
