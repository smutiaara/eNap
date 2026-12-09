"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import styles from "./heroPhotos.module.css";

const slides = [
  { src: "/villa-sawah-ubud.avif", alt: "Pool and terrace at Villa Sawah Ubud at dusk" },
  { src: "/kuta-beach-hotel.webp", alt: "Pool at Kuta Beach Hotel at sunset" },
  { src: "/uluwatu-cliff-villa.webp", alt: "Uluwatu Cliff Villa overlooking the ocean" },
];

function useSlides() {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const timer = window.setInterval(() => {
      if (!preference.matches && !document.hidden) {
        setIndex((current) => (current + 1) % slides.length);
      }
    }, 6000);
    return () => window.clearInterval(timer);
  }, []);
  return index;
}

export default function HeroPhotos() {
  const activeIndex = useSlides();
  return (
    <div className={styles.frame} role="group" aria-label="Stay photo gallery">
      {slides.map((slide, index) => (
        <Image key={slide.src} src={slide.src} alt={slide.alt} className={styles.image} fill
          data-active={activeIndex === index} aria-hidden={activeIndex !== index} loading="eager"
          sizes="(max-width: 760px) 90vw, (max-width: 1320px) 42vw, 520px" />
      ))}
    </div>
  );
}
