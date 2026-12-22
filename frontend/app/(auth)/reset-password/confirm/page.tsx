import Link from "next/link";
import AuthCard from "../../authCard";
import ResetPasswordForm from "./resetPasswordForm";

export const metadata = { title: "Create a new password | eNap" };

export default function ConfirmResetPasswordPage() {
  return (
    <AuthCard title="Create a new password" intro="Use at least 8 characters for your new password."
      footer={<>Link expired? <Link href="/reset-password">Request a new link</Link>.</>}>
      <ResetPasswordForm />
    </AuthCard>
  );
}
