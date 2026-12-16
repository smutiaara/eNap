"use client";

import type { FormEvent } from "react";
import { apiFetch } from "../../../lib/api";
import { AuthResult, fieldValue, useAuthRequest } from "../authClient";
import styles from "../login/login.module.css";

export default function ResetRequestForm() {
  const { run, pending, result, clear } = useAuthRequest();
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = fieldValue(event.currentTarget, "reset-email");
    void run(async () => {
      const response = await apiFetch<{ message: string }>("/auth/forgot-password", {
        method: "POST", body: JSON.stringify({ email }),
      });
      return response.message;
    });
  }
  return (
    <form className={styles.form} onChange={clear} onSubmit={submit}>
      <label className={styles.field} htmlFor="reset-email">Email
        <input id="reset-email" type="email" autoComplete="email" maxLength={254}
          placeholder="name@example.com" required />
      </label>
      <button className={styles.submit} type="submit" disabled={pending}>
        {pending ? "Please wait…" : "Send reset link"}
      </button>
      <AuthResult result={result} />
    </form>
  );
}
