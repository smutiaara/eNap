import Link from "next/link";
import { Suspense } from "react";
import { AddRoomType, EditPropertyDetails, EditRoomDetails, RoomAvailability } from "../../../../components/dashboard/tenant/properties/ManagePropertyForms";
import PhotoGallery from "../../../../components/dashboard/tenant/properties/PhotoGallery";
import { getTenantProperty, PropertiesUnavailable } from "../access";
import styles from "../properties.module.css";

type Props = { params: Promise<{ id: string }> };

async function ManageProperty({ params }: Props) {
  const { id } = await params;
  const result = await getTenantProperty(id);
  if (!result.ok && result.status === 404) return (
    <main className={styles.shell}>
      <h1>Property not found</h1>
      <Link className={styles.back} href="/tenant/properties">← My Properties</Link>
    </main>
  );
  if (!result.ok) return <PropertiesUnavailable status={result.status} />;
  const property = result.data;
  return (
    <main className={styles.shell}>
      <Link className={styles.back} href="/tenant/properties">← My Properties</Link>
      <div className={styles.header}><div>
        <h1>{property.name}</h1>
        <p>{property.category.name} · {property.address}, {property.city}, {property.province}</p>
      </div></div>
      <EditPropertyDetails property={property} />
      <PhotoGallery title="Property photos" path={`/tenant/properties/${property.id}/photos`}
        images={property.images} chooseCover />
      <section className={styles.settings} aria-label="Room types">
        <h2>Room types</h2>
        {property.rooms.length === 0 && <p>No room types available for this property.</p>}
        {property.rooms.map((room) => <div className={styles.roomSettings} key={room.id}>
          <EditRoomDetails propertyId={property.id} room={room} />
          <PhotoGallery title={`${room.name} photos`} path={`/tenant/properties/${property.id}/rooms/${room.id}/photos`}
            images={room.images} />
          <details><summary className={styles.manage}>Manage availability</summary>
            <RoomAvailability propertyId={property.id} room={room} />
          </details>
        </div>)}
        <details><summary className={styles.manage}>Add room type</summary><AddRoomType propertyId={property.id} /></details>
      </section>
    </main>
  );
}

export default function TenantPropertyDetailPage({ params }: Props) {
  return <Suspense fallback={<main className={styles.shell}>Loading property…</main>}>
    <ManageProperty params={params} />
  </Suspense>;
}
