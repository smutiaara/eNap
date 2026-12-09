"use client";

import { useState, type FormEvent } from "react";
import AccountOptions from "../accountOptions";
import styles from "../login/login.module.css";

type Result = { text: string; valid: boolean };

function RegisterFields() {
  return (
    <>
      <label className={styles.field} htmlFor="register-name">Full name
        <input id="register-name" autoComplete="name" placeholder="Full name"
          minLength={2} maxLength={100} required />
      </label>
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
  return { text: "Your information is complete. Email verification is unavailable.", valid: true };
}

export default function RegisterForm() {
  const [result, setResult] = useState<Result>();
  const google = () => setResult({ text: "Google sign-up is unavailable. Please use your email.", valid: false });
  return (
    <form className={styles.form} onChange={() => setResult(undefined)}
      onSubmit={(event) => setResult(validateRegistration(event))}>
      <AccountOptions mode="register" onGoogle={google} />
      <RegisterFields />
      <button type="submit" className={styles.submit}>Sign up</button>
      {result && <p role={result.valid ? "status" : "alert"} className={result.valid ? styles.success : styles.error}>{result.text}</p>}
    </form>
  );
}
