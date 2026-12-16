"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, type FormEvent } from "react";
import AccountOptions, { type AccountRole } from "../accountOptions";
import PasswordField from "../passwordField";
import { apiFetch } from "../../../lib/api";
import { AuthResult, continueWithGoogle, fieldValue, useAuthRequest } from "../authClient";
import styles from "./login.module.css";

const emailStorageKeys = { user: "enap-demo-email", tenant: "enap-tenant-email" };

function EmailField({ inputRef }: { inputRef: React.RefObject<HTMLInputElement | null> }) {
  return (
    <label className={styles.field} htmlFor="login-email">Email
      <input id="login-email" ref={inputRef} type="email" autoComplete="username"
        placeholder="name@example.com" required />
    </label>
  );
}

function LoginActions({ rememberRef, pending }: {
  rememberRef: React.RefObject<HTMLInputElement | null>; pending: boolean;
}) {
  return (
    <>
      <div className={styles.options}>
        <label><input ref={rememberRef} type="checkbox" /> Remember my email</label>
        <Link href="/reset-password">Forgot password?</Link>
      </div>
      <button className={styles.submit} type="submit" disabled={pending}>{pending ? "Please wait…" : "Log in"}</button>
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

async function submitLogin(form: HTMLFormElement, role: AccountRole, remember: boolean) {
  const email = fieldValue(form, "login-email").trim().toLowerCase();
  await apiFetch("/auth/login", { method: "POST", body: JSON.stringify({
    email, password: fieldValue(form, "login-password"), role: role.toUpperCase(),
  }) });
  saveEmail(role, email, remember);
}

function useLogin(role: AccountRole) {
  const { run, pending, result, clear } = useAuthRequest();
  const { emailRef, rememberRef } = useRememberedEmail(role);
  const router = useRouter();
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    void run(async () => {
      await submitLogin(form, role, rememberRef.current?.checked ?? false);
      router.replace("/");
    });
  };
  return { emailRef, rememberRef, pending, result, clear, submit, run };
}

export default function LoginForm({ role }: { role: AccountRole }) {
  const { emailRef, rememberRef, pending, result, clear, submit, run } = useLogin(role);
  return (
    <form className={styles.form} onChange={clear} onSubmit={submit}>
      <AccountOptions mode="login" role={role} pending={pending} onGoogle={() => void run(() => continueWithGoogle(role, "login"))} />
      <EmailField inputRef={emailRef} />
      <PasswordField id="login-password" label="Password" autoComplete="current-password"
        placeholder="Enter your password" />
      <LoginActions rememberRef={rememberRef} pending={pending} />
      <AuthResult result={result} />
    </form>
  );
}
