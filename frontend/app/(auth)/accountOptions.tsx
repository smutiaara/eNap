import Link from "next/link";
import styles from "./login/login.module.css";

export type AccountRole = "user" | "tenant";
type Props = { mode: "login" | "register"; role: AccountRole; onGoogle: () => void; pending: boolean };

export default function AccountOptions({ mode, role, onGoogle, pending }: Props) {
  const isLogin = mode === "login";
  return (
    <>
      <nav aria-label="Account type" className={styles.roles}>
        <Link href={isLogin ? "/login" : "/register"} aria-current={role === "user" ? "page" : undefined}>User <small>Guest</small></Link>
        <Link href={isLogin ? "/tenant-login" : "/tenant-register"} aria-current={role === "tenant" ? "page" : undefined}>Tenant <small>Property owner</small></Link>
      </nav>
      <button type="button" className={styles.google} onClick={onGoogle} disabled={pending}>
        <b aria-hidden="true">G</b> {isLogin ? "Log in" : "Sign up"} with Google
      </button>
      <div className={styles.divider}>or</div>
    </>
  );
}
