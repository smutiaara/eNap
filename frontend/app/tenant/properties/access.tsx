import Link from "next/link";
import { redirect } from "next/navigation";
import { apiServer } from "../../../lib/api-server";
import styles from "./properties.module.css";

export type TenantProperty = {
  id: number; name: string; province: string; city: string;
  images: string[]; category: { name: string }; rooms: { quantity: number }[];
};

export type TenantRoom = {
  id: number; name: string; description: string; basePrice: number; maxGuests: number; quantity: number; images: string[];
  roomAvailabilities: { id: number; startDate: string; endDate: string }[];
};

export type TenantPropertyDetails = Omit<TenantProperty, "rooms"> & {
  description: string; address: string; checkInInstructions: string | null; houseRules: string | null;
  rooms: TenantRoom[];
};

export async function getTenantProperties() {
  const result = await apiServer<TenantProperty[]>("/tenant/properties");
  if (!result.ok && result.status === 401) redirect("/tenant-login");
  return result;
}

export async function getTenantProperty(id: string) {
  const result = await apiServer<TenantPropertyDetails>(`/tenant/properties/${encodeURIComponent(id)}`);
  if (!result.ok && result.status === 401) redirect("/tenant-login");
  return result;
}

export function PropertiesUnavailable({ status }: { status: number }) {
  return (
    <main className={styles.shell}>
      <h1>{status === 403 ? "Tenant access required" : "Properties unavailable"}</h1>
      <p>{status === 403 ? "Log in with a tenant account to manage properties." : "Could not connect to the property service. Please try again."}</p>
      <Link href={status === 403 ? "/tenant-login" : "/tenant/properties"}>{status === 403 ? "Tenant login" : "Back to My Properties"}</Link>
    </main>
  );
}
