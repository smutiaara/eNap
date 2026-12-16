"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { apiFetch } from "../../../../lib/api";
import { AuthResult, fieldValue, useAuthRequest } from "../../authClient";
import PasswordField from "../../passwordField";
import styles from "../../login/login.module.css";

type Role = "USER" | "TENANT";

async function savePassword(form: HTMLFormElement) {
  const password = fieldValue(form, "new-password");
  if (password !== fieldValue(form, "confirm-password")) throw new Error("Passwords do not match.");
  const token = new URLSearchParams(window.location.hash.slice(1)).get("token");
  if (!token) throw new Error("This reset link is invalid. Request a new link.");
  return apiFetch<{ role: Role }>("/auth/reset-password", {
    method: "POST", body: JSON.stringify({ token, password }),
  });
}

export default function ResetPasswordForm() {
  const [role, setRole] = useState<Role>();
  const { run, pending, result, clear } = useAuthRequest();
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    void run(async () => {
      const account = await savePassword(form);
      window.history.replaceState(null, "", window.location.pathname);
      setRole(account.role);
    });
  }
  if (role) return <p className={styles.success} role="status">
    Password updated. <Link href={role === "TENANT" ? "/tenant-login" : "/login"}>Log in</Link>
  </p>;
  return (
    <form className={styles.form} onSubmit={submit} onChange={clear}>
      <PasswordField id="new-password" label="New password" autoComplete="new-password" maxLength={128} />
      <PasswordField id="confirm-password" label="Confirm new password" autoComplete="new-password" maxLength={128} />
      <button className={styles.submit} type="submit" disabled={pending}>{pending ? "Please wait…" : "Save password"}</button>
      <AuthResult result={result} />
    </form>
  );
}
