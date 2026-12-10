"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import AccountOptions, { type AccountRole } from "../accountOptions";
import styles from "./login.module.css";

type Result = { text: string; success: boolean };
const exampleEmails = { user: "tamu@example.com", tenant: "tenant@example.com" };
const examplePassword = "EnapDemo123";
const emailStorageKeys = { user: "enap-demo-email", tenant: "enap-tenant-email" };

function PasswordField() {
  const [visible, setVisible] = useState(false);
  return (
    <div className={styles.field}>
      <label htmlFor="login-password">Password</label>
      <span className={styles.password}>
        <input id="login-password" type={visible ? "text" : "password"} required minLength={8}
          placeholder="Enter your password" autoComplete="current-password" />
        <button type="button" aria-controls="login-password" onClick={() => setVisible(!visible)}>
          {visible ? "Hide" : "Show"}
        </button>
      </span>
    </div>
  );
}

function EmailField({ inputRef }: { inputRef: React.RefObject<HTMLInputElement | null> }) {
  return (
    <label className={styles.field} htmlFor="login-email">Email
      <input id="login-email" ref={inputRef} type="email" autoComplete="username"
        placeholder="name@example.com" required />
    </label>
  );
}

function LoginActions({ rememberRef }: { rememberRef: React.RefObject<HTMLInputElement | null> }) {
  return (
    <>
      <div className={styles.options}>
        <label><input ref={rememberRef} type="checkbox" /> Remember my email</label>
        <Link href="/reset-password">Forgot password?</Link>
      </div>
      <button className={styles.submit} type="submit">Log in</button>
    </>
  );
}

function useRememberedEmail(role: AccountRole) {
  const emailRef = useRef<HTMLInputElement>(null);
  const rememberRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    try {
      const savedEmail = window.localStorage.getItem(emailStorageKeys[role]);
      if (!savedEmail || !emailRef.current || !rememberRef.current) return;
      if (!emailRef.current.value) emailRef.current.value = savedEmail;
      rememberRef.current.checked = true;
    } catch {
      return;
    }
  }, [role]);
  return { emailRef, rememberRef };
}

function saveEmail(role: AccountRole, email: string, remember: boolean) {
  try {
    if (remember) window.localStorage.setItem(emailStorageKeys[role], email);
    else window.localStorage.removeItem(emailStorageKeys[role]);
  } catch {
    return;
  }
}

function simulateLogin(event: FormEvent<HTMLFormElement>, role: AccountRole, remember: boolean): Result {
  event.preventDefault();
  const fields = event.currentTarget.elements;
  const email = (fields.namedItem("login-email") as HTMLInputElement).value.trim().toLowerCase();
  const password = fields.namedItem("login-password") as HTMLInputElement;
  if (!Object.values(exampleEmails).includes(email) || password.value !== examplePassword) {
    return { text: "Incorrect email or password.", success: false };
  }
  if (email !== exampleEmails[role]) {
    return { text: `Select ${role === "tenant" ? "User" : "Tenant"} to log in with this account.`, success: false };
  }
  saveEmail(role, email, remember);
  password.value = "";
  return { text: "You’re logged in. Welcome back!", success: true };
}

export default function LoginForm({ role }: { role: AccountRole }) {
  const [result, setResult] = useState<Result>();
  const { emailRef, rememberRef } = useRememberedEmail(role);
  const google = () => setResult({ text: "Google sign-in is unavailable. Please use your email and password.", success: false });
  return (
    <form className={styles.form} onChange={() => setResult(undefined)}
      onSubmit={(event) => setResult(simulateLogin(event, role, rememberRef.current?.checked ?? false))}>
      <AccountOptions mode="login" role={role} onGoogle={google} />
      <EmailField inputRef={emailRef} />
      <PasswordField />
      <LoginActions rememberRef={rememberRef} />
      {result && <p role={result.success ? "status" : "alert"} className={result.success ? styles.success : styles.error}>{result.text}</p>}
    </form>
  );
}
