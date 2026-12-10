import Link from "next/link";
import AuthCard from "../authCard";
import LoginForm from "./loginForm";

export const metadata = { title: "Log in | eNap" };

export default function LoginPage() {
  return (
    <AuthCard title="Welcome back" intro="Log in to book a stay and track your bookings."
      footer={<>Don’t have an account? <Link href="/register">Sign up</Link></>}>
      <LoginForm role="user" />
    </AuthCard>
  );
}
