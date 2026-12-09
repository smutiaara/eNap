import styles from "../../app/home.module.css";
import HeroPhotos from "./heroPhotos";

function HeroCopy() {
  return (
    <div className={styles.copy}>
      <p className={styles.promo}>Year-end holiday promo</p>
      <h1 id="hero-title">Find the Right Stay on Your <span>Best Dates.</span></h1>
      <p className={styles.intro}>Compare prices by date, find the best deal, and book with ease.</p>
      <ul className={styles.benefits}>
        <li>Clear Price Guarantee</li>
        <li>Flexible Options</li>
        <li>24/7 Support</li>
      </ul>
    </div>
  );
}

export default function HeroCarousel() {
  return (
    <section aria-labelledby="hero-title" className={styles.hero}>
      <HeroCopy />
      <HeroPhotos />
    </section>
  );
}
