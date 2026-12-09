import Image from "next/image";
import Link from "next/link";
import type { PopularProperty } from "./popularProperties";
import styles from "./propertyCard.module.css";

type CardProps = {
  property: PopularProperty;
  favorite: boolean;
  onFavorite: () => void;
};

const rupiah = new Intl.NumberFormat("id-ID");

function CardPhoto({ property, favorite, onFavorite }: CardProps) {
  return (
    <div className={styles.media}>
      <Image className={styles.photo} src={property.photo} alt="" fill
        sizes="(max-width: 560px) calc(100vw - 32px), (max-width: 1050px) 45vw, 300px" />
      <span className={styles.badge}>{property.label}</span>
      <button type="button" aria-pressed={favorite} onClick={onFavorite}
        className={styles.favorite} aria-label={`Favorite ${property.name}`}>
        <span aria-hidden="true">{favorite ? "♥" : "♡"}</span>
      </button>
    </div>
  );
}

function CardPrice({ property }: { property: PopularProperty }) {
  return (
    <div className={styles.priceRow}>
      <span><strong>Rp{rupiah.format(property.price)}</strong> /night</span>
      <Link href={`/properties/${property.id}`} aria-label={`View Details ${property.name}`}>
        View Details
      </Link>
    </div>
  );
}

function CardBody({ property }: { property: PopularProperty }) {
  return (
    <div className={styles.body}>
      <div className={styles.meta}>
        <span>{property.location}</span>
        <span aria-label={`Rating ${property.rating} from ${property.reviews} reviews`}>★ {property.rating} ({property.reviews})</span>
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
