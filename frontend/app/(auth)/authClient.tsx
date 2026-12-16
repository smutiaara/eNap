"use client";

import { useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { apiFetch } from "../../lib/api";
import type { AccountRole } from "./accountOptions";
import styles from "./login/login.module.css";

type Result = { message: string; success: boolean };

export function fieldValue(form: HTMLFormElement, id: string) {
  const field = form.elements.namedItem(id);
  return field instanceof HTMLInputElement ? field.value : "";
}

export function useAuthRequest() {
  const busy = useRef(false);
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<Result>();
  async function run(action: () => Promise<string | void>) {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    setResult(undefined);
    try {
      const message = await action();
      if (message) setResult({ message, success: true });
    } catch (error) {
      setResult({ message: error instanceof Error ? error.message : "Please try again.", success: false });
    } finally { busy.current = false; setPending(false); }
  }
  return { run, pending, result, clear: () => setResult(undefined) };
}

export function AuthResult({ result }: { result?: Result }) {
  if (!result) return null;
  return (
    <p role={result.success ? "status" : "alert"} className={result.success ? styles.success : styles.error}>
      {result.message}
    </p>
  );
}

export function GoogleNotice() {
  const message = useSearchParams().get("googleError");
  return message ? <AuthResult result={{ success: false, message: message.slice(0, 250) }} /> : null;
}

export async function continueWithGoogle(role: AccountRole, mode: "login" | "register", businessName?: string) {
  const { url } = await apiFetch<{ url: string }>("/auth/google/start", {
    method: "POST", body: JSON.stringify({ role: role.toUpperCase(), mode, businessName }),
  });
  window.location.assign(url);
}
