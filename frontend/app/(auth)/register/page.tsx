import Link from "next/link";
import AuthCard from "../authCard";
import RegisterForm from "./registerForm";

export const metadata = { title: "Sign up | eNap" };

export default function RegisterPage() {
  return (
    <AuthCard title="Create an eNap account"
      intro="Find stays on your favorite dates and manage your bookings in one place."
      footer={<>Already have an account? <Link href="/login">Log in</Link></>}>
      <RegisterForm role="user" />
    </AuthCard>
  );
}
