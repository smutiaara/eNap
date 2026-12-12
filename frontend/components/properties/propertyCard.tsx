import Image from "next/image";
import Link from "next/link";
import type { CatalogProperty } from "./popularProperties";
import styles from "./propertyCard.module.css";

type CardProps = {
  property: CatalogProperty;
  favorite: boolean;
  onFavorite: () => void;
};

const rupiah = new Intl.NumberFormat("id-ID");

function CardPhoto({ property, favorite, onFavorite }: CardProps) {
  return (
    <div className={styles.media}>
      {safePhoto(property.photo) && <Image className={styles.photo} src={property.photo} alt="" fill
        unoptimized={property.photo.startsWith("https://")}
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

function CardPrice({ property }: { property: CatalogProperty }) {
  return (
    <div className={styles.priceRow}>
      <span><strong>Rp{rupiah.format(property.price)}</strong> /night</span>
      <Link href={`/properties/${property.id}`} aria-label={`View Details ${property.name}`}>
        View Details
      </Link>
    </div>
  );
}

function CardBody({ property }: { property: CatalogProperty }) {
  return (
    <div className={styles.body}>
      <div className={styles.meta}>
        <span>{property.location}</span>
        {property.reviews > 0 && <span aria-label={`Rating ${property.rating} from ${property.reviews} reviews`}>★ {property.rating} ({property.reviews})</span>}
      </div>
      <h3>{property.name}</h3>
      <p>{property.highlights}</p>
      <CardPrice property={property} />
    </div>
  );
}

export default function PropertyCard(props: CardProps) {
  return (
    <article className={styles.card}>
      <CardPhoto {...props} />
      <CardBody property={props.property} />
    </article>
  );
}
