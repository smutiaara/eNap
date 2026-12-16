import Link from "next/link";
import AuthCard from "../authCard";
import ResetRequestForm from "./resetRequestForm";

export const metadata = { title: "Reset password | eNap" };

export default function ResetPasswordPage() {
  return (
    <AuthCard title="Reset your password" intro="Enter the email address you use to log in to eNap."
      footer={<>Back to <Link href="/login">User login</Link> or <Link href="/tenant-login">Tenant login</Link>.</>}>
      <ResetRequestForm />
    </AuthCard>
  );
}
