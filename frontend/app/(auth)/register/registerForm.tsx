"use client";

import { useState, type FormEvent } from "react";
import AccountOptions, { type AccountRole } from "../accountOptions";
import styles from "../login/login.module.css";

type Result = { text: string; valid: boolean };

function BusinessField() {
  return (
    <label className={styles.field} htmlFor="register-business">Business / property name
      <input id="register-business" autoComplete="organization" placeholder="e.g. Sawah Ubud Lestari"
        minLength={2} maxLength={100} required />
    </label>
  );
}

function RegisterFields({ role }: { role: AccountRole }) {
  return (
    <>
      <label className={styles.field} htmlFor="register-name">Full name
        <input id="register-name" autoComplete="name" placeholder="Full name"
          minLength={2} maxLength={100} required />
      </label>
      {role === "tenant" && <BusinessField />}
      <label className={styles.field} htmlFor="register-email">Email
        <input id="register-email" type="email" autoComplete="email"
          placeholder="name@example.com" maxLength={254} required />
      </label>
    </>
  );
}

function validateRegistration(event: FormEvent<HTMLFormElement>): Result {
  event.preventDefault();
  const fields = event.currentTarget.elements;
  const name = fields.namedItem("register-name") as HTMLInputElement;
  if (name.value.trim().length < 2) return { text: "Enter at least two characters for your full name.", valid: false };
  const business = fields.namedItem("register-business") as HTMLInputElement | null;
  if (business && business.value.trim().length < 2) {
    return { text: "Enter at least two characters for your business or property name.", valid: false };
  }
  return { text: "Your information is complete. Email verification is unavailable.", valid: true };
}

export default function RegisterForm({ role }: { role: AccountRole }) {
  const [result, setResult] = useState<Result>();
  const google = () => setResult({ text: "Google sign-up is unavailable. Please use your email.", valid: false });
  return (
    <form className={styles.form} onChange={() => setResult(undefined)}
      onSubmit={(event) => setResult(validateRegistration(event))}>
      <AccountOptions mode="register" role={role} onGoogle={google} />
      <RegisterFields role={role} />
      <button type="submit" className={styles.submit}>Sign up</button>
      {result && <p role={result.valid ? "status" : "alert"} className={result.valid ? styles.success : styles.error}>{result.text}</p>}
    </form>
  );
}
