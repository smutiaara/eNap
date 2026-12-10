import Link from "next/link";
import AuthCard from "../authCard";
import LoginForm from "../login/loginForm";

export const metadata = { title: "Tenant login | eNap" };

export default function TenantLoginPage() {
  return (
    <AuthCard title="Welcome back" intro="Log in to manage properties, prices, and bookings."
      footer={<>Don’t have an account? <Link href="/tenant-register">Sign up</Link></>}>
      <LoginForm role="tenant" />
    </AuthCard>
  );
}
