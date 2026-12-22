import Image from "next/image";
import Link from "next/link";
import { popularProperties, type CatalogProperty } from "./popularProperties";
import styles from "./propertyCard.module.css";

type CardProps = {
  property: CatalogProperty;
  favorite: boolean;
  onFavorite: () => void;
  detailQuery?: string;
};

const rupiah = new Intl.NumberFormat("id-ID");

function CardPhoto({ property, favorite, onFavorite }: CardProps) {
  const photo = propertyPhoto(property);
  return (
    <div className={styles.media}>
      {photo && <Image className={styles.photo} src={photo} alt="" fill
        unoptimized={photo.startsWith("https://")}
        sizes="(max-width: 560px) calc(100vw - 32px), (max-width: 1050px) 45vw, 300px" />}
      <span className={styles.badge}>{property.label}</span>
      <button type="button" aria-pressed={favorite} onClick={onFavorite}
        className={styles.favorite} aria-label={`Favorite ${property.name}`}>
        <span aria-hidden="true">{favorite ? "♥" : "♡"}</span>
      </button>
    </div>
  );
}

function safePhoto(photo: string) {
  return /^\/(?![/\\])/.test(photo) || /^https:\/\/[^\s/]+\//.test(photo);
}

function propertyPhoto(property: CatalogProperty) {
  if (safePhoto(property.photo)) return property.photo;
  const normalize = (value: string) => value.trim().toLowerCase();
  return popularProperties.find((stay) =>
    normalize(stay.name) === normalize(property.name) &&
    normalize(stay.location) === normalize(property.location))?.photo;
}

function CardPrice({ property, detailQuery }: Pick<CardProps, "property" | "detailQuery">) {
  return (
    <div className={styles.priceRow}>
      <span><strong>Rp{rupiah.format(property.price)}</strong> /night</span>
      <Link href={`/properties/${property.id}${detailQuery ? `?${detailQuery}` : ""}`} aria-label={`View Details ${property.name}`}>
        View Details
      </Link>
    </div>
  );
}

function CardBody({ property, detailQuery }: Pick<CardProps, "property" | "detailQuery">) {
  return (
    <div className={styles.body}>
      <div className={styles.meta}>
        <span>{property.location}</span>
        {property.reviews > 0 && <span aria-label={`Rating ${property.rating} from ${property.reviews} reviews`}>★ {property.rating} ({property.reviews})</span>}
      </div>
      <h3>{property.name}</h3>
      <p>{property.highlights}</p>
      {property.distanceKm !== undefined && <p>{property.distanceKm.toFixed(1)} km from city center</p>}
      <CardPrice property={property} detailQuery={detailQuery} />
    </div>
  );
}

export default function PropertyCard(props: CardProps) {
  return (
    <article className={styles.card}>
      <CardPhoto {...props} />
      <CardBody property={props.property} detailQuery={props.detailQuery} />
    </article>
  );
}
