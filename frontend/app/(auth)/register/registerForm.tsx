"use client";

import { useRef, type FormEvent } from "react";
import { apiFetch } from "../../../lib/api";
import AccountOptions, { type AccountRole } from "../accountOptions";
import { AuthResult, continueWithGoogle, fieldValue, useAuthRequest } from "../authClient";
import styles from "../login/login.module.css";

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

async function submitRegistration(form: HTMLFormElement, role: AccountRole) {
  const result = await apiFetch<{ message: string }>("/auth/register", {
    method: "POST", body: JSON.stringify({
      name: fieldValue(form, "register-name"), email: fieldValue(form, "register-email"),
      businessName: fieldValue(form, "register-business") || undefined, role: role.toUpperCase(),
    }),
  });
  return result.message;
}

function useRegistration(role: AccountRole) {
  const formRef = useRef<HTMLFormElement>(null);
  const request = useAuthRequest();
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    void request.run(() => submitRegistration(form, role));
  };
  const google = () => {
    if (!formRef.current) return;
    const business = fieldValue(formRef.current, "register-business").trim();
    void request.run(() => continueWithGoogle(role, "register", business || undefined));
  };
  return { ...request, formRef, submit, google };
}

export default function RegisterForm({ role }: { role: AccountRole }) {
  const { formRef, submit, google, pending, result, clear } = useRegistration(role);
  return (
    <form ref={formRef} className={styles.form} onChange={clear} onSubmit={submit}>
      <AccountOptions mode="register" role={role} onGoogle={google} pending={pending} />
      <RegisterFields role={role} />
      <button type="submit" className={styles.submit} disabled={pending}>{pending ? "Please wait…" : "Sign up"}</button>
      <AuthResult result={result} />
    </form>
  );
}
