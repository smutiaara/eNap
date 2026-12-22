import Link from "next/link";
import { Suspense } from "react";
import PropertyForm from "../../../../components/dashboard/tenant/properties/PropertyForm";
import { getTenantProperties, PropertiesUnavailable } from "../access";
import styles from "../properties.module.css";

async function AddProperty() {
  const result = await getTenantProperties();
  if (!result.ok) return <PropertiesUnavailable status={result.status} />;
  return (
    <main className={styles.shell}>
      <Link className={styles.back} href="/tenant/properties">← My Properties</Link>
      <div className={styles.header}>
        <div>
          <h1>Add property</h1>
          <p>Set up your listing and its first room type before publishing.</p>
        </div>
      </div>
      <PropertyForm />
    </main>
  );
}

export default function NewPropertyPage() {
  return <Suspense fallback={<main className={styles.shell}>Loading…</main>}><AddProperty /></Suspense>;
}
