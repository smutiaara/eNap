import Link from "next/link";
import Image from "next/image";
import { Suspense } from "react";
import { getTenantProperties, PropertiesUnavailable, type TenantProperty } from "./access";
import styles from "./properties.module.css";

type Params = Promise<{ published?: string }>;

function PropertyRow({ property }: { property: TenantProperty }) {
  const units = property.rooms.reduce((sum, room) => sum + room.quantity, 0);
  const photo = property.images.find((url) => /^https:\/\/[^\s/]+\//.test(url) || /^\/(?![/\\])/.test(url));
  return (
    <article className={styles.property}>
      {photo && <div className={styles.cover}>
        <Image src={photo} alt="" fill unoptimized sizes="(max-width: 36rem) 80px, 128px" />
      </div>}
      <div className={styles.propertyDetails}>
        <h2>{property.name}</h2>
        <p>{property.category.name} · {property.city}, {property.province}</p>
      <p>{units} {units === 1 ? "bookable unit" : "bookable units"}</p>
      </div>
      <Link className={styles.manage} href={`/tenant/properties/${property.id}`}
        aria-label={`Manage property: ${property.name}`}>Manage property</Link>
    </article>
  );
}

async function TenantProperties({ searchParams }: { searchParams: Params }) {
  const [result, params] = await Promise.all([getTenantProperties(), searchParams]);
  if (!result.ok) return <PropertiesUnavailable status={result.status} />;
  return (
    <main className={styles.shell}>
      <div className={styles.header}>
        <div>
          <h1>My Properties</h1>
          <p>Manage the stays you offer on eNap.</p>
        </div>
        <Link className={styles.button} href="/tenant/properties/new">Add property</Link>
      </div>
      {params.published === "1" && <p className={styles.success} role="status">Property published successfully.</p>}
      <section className={styles.list} aria-label="Your properties">
        {result.data.length === 0 && (
          <div className={styles.empty}>
            <h2>No properties yet</h2>
            <p>Add your first property and room type to start accepting bookings.</p>
          </div>
        )}
        {result.data.map((property) => <PropertyRow key={property.id} property={property} />)}
      </section>
    </main>
  );
}

export default function TenantPropertiesPage({ searchParams }: { searchParams: Params }) {
  return <Suspense fallback={<main className={styles.shell}>Loading properties…</main>}>
    <TenantProperties searchParams={searchParams} />
  </Suspense>;
}
