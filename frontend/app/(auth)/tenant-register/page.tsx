import Link from "next/link";
import AuthCard from "../authCard";
import RegisterForm from "../register/registerForm";

export const metadata = { title: "Tenant sign-up | eNap" };

export default function TenantRegisterPage() {
  return (
    <AuthCard title="Create an eNap account"
      intro="Rent out your property and manage seasonal prices from one dashboard."
      footer={<>Already have an account? <Link href="/tenant-login">Log in</Link></>}>
      <RegisterForm role="tenant" />
    </AuthCard>
  );
}
