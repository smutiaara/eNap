"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { apiFetch } from "../../../lib/api";
import { AuthResult, fieldValue, useAuthRequest } from "../authClient";
import PasswordField from "../passwordField";
import styles from "../login/login.module.css";

type Role = "USER" | "TENANT";

async function verify(form: HTMLFormElement) {
  const password = fieldValue(form, "new-password");
  if (password !== fieldValue(form, "confirm-password")) throw new Error("Passwords do not match.");
  const token = new URLSearchParams(window.location.hash.slice(1)).get("token");
  if (!token) throw new Error("This verification link is missing its token. Use the link from your email.");
  return apiFetch<{ role: Role }>("/auth/verify-email", {
    method: "POST", body: JSON.stringify({ token, password }),
  });
}

function PasswordFields() {
  return (
    <>
      <PasswordField id="new-password" label="New password" autoComplete="new-password" maxLength={128} />
      <PasswordField id="confirm-password" label="Confirm new password" autoComplete="new-password" maxLength={128} />
    </>
  );
}

function useVerification() {
  const [role, setRole] = useState<Role>();
  const request = useAuthRequest();
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    void request.run(async () => {
      const account = await verify(form);
      setRole(account.role);
      window.history.replaceState(null, "", window.location.pathname);
    });
  };
  return { ...request, role, submit };
}

export default function VerifyForm() {
  const { role, submit, pending, result, clear } = useVerification();
  if (role) return <p className={styles.success} role="status">Email verified. <Link href={role === "TENANT" ? "/tenant-login" : "/login"}>Log in</Link></p>;
  return (
    <form className={styles.form} onSubmit={submit} onChange={clear}>
      <PasswordFields />
      <button className={styles.submit} disabled={pending} type="submit">Verify & Save Password</button>
      <AuthResult result={result} />
    </form>
  );
}
