import Link from "next/link";
import styles from "./login/login.module.css";

type Props = { mode: "login" | "register"; onGoogle: () => void };

export default function AccountOptions({ mode, onGoogle }: Props) {
  const isLogin = mode === "login";
  return (
    <>
      <nav aria-label="Account type" className={styles.roles}>
        <Link href={isLogin ? "/login" : "/register"} aria-current="page">User <small>Guest</small></Link>
        <Link href={isLogin ? "/tenant-login" : "/tenant-register"}>Tenant <small>Property owner</small></Link>
      </nav>
      <button type="button" className={styles.google} onClick={onGoogle}>
        <b aria-hidden="true">G</b> {isLogin ? "Log in" : "Sign up"} with Google
      </button>
      <div className={styles.divider}>or</div>
    </>
  );
}
