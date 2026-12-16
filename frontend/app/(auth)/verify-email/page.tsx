import Link from "next/link";
import AuthCard from "../authCard";
import VerifyForm from "./verifyForm";

export default function VerifyEmailPage() {
  return (
    <AuthCard title="Verify email & create password" intro="Set your password to finish creating your eNap account."
      footer={<>Need a new link? Start again as a <Link href="/register">User</Link> or <Link href="/tenant-register">Tenant</Link>.</>}>
      <VerifyForm />
    </AuthCard>
  );
}
