"use client";

import { useState } from "react";
import styles from "./login/login.module.css";

type PasswordFieldProps = {
  id: string;
  label: string;
  autoComplete: "current-password" | "new-password";
  placeholder?: string;
  maxLength?: number;
};

export default function PasswordField({ id, label, autoComplete, placeholder, maxLength }: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);
  const action = visible ? "Hide" : "Show";
  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label}</label>
      <span className={styles.password}>
        <input id={id} type={visible ? "text" : "password"} required minLength={8}
          maxLength={maxLength} placeholder={placeholder} autoComplete={autoComplete} />
        <button type="button" aria-controls={id} aria-label={`${action} ${label.toLowerCase()}`}
          onClick={() => setVisible((previous) => !previous)}>
          {action}
        </button>
      </span>
    </div>
  );
}
