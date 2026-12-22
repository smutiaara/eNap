"use client";

import Link from "next/link";
import { useState } from "react";
import PropertyCard from "../properties/propertyCard";
import { categories, categoryLabels, matchesCategory, type CatalogProperty } from "../properties/popularProperties";
import styles from "./popularStays.module.css";

const allCategories = ["All Properties", ...categories] as const;
type Category = (typeof allCategories)[number];
type SortOrder = "popular" | "price-asc" | "price-desc";

const compare: Record<SortOrder, (a: CatalogProperty, b: CatalogProperty) => number> = {
  popular: (a, b) => Number(b.rating) - Number(a.rating) || b.reviews - a.reviews,
  "price-asc": (a, b) => a.price - b.price,
  "price-desc": (a, b) => b.price - a.price,
};

function visibleProperties(properties: CatalogProperty[], category: Category, sort: SortOrder) {
  return properties.filter((property) => category === "All Properties" || matchesCategory(property.category, category))
    .sort(compare[sort]).slice(0, 8);
}

function CategoryButtons({ selected, onSelect }: { selected: Category; onSelect: (value: Category) => void }) {
  return (
    <div className={styles.categories} role="group" aria-label="Property categories">
      {allCategories.map((category) => (
        <button key={category} type="button" aria-pressed={selected === category} onClick={() => onSelect(category)}>
          {category === "All Properties" ? category : categoryLabels[category]}
        </button>
      ))}
    </div>
  );
}

function PriceFilter({ sort, onSort }: { sort: SortOrder; onSort: (value: SortOrder) => void }) {
  return (
    <details className={styles.filter}>
      <summary>Filter</summary>
      <label>Sort by
        <select value={sort} onChange={(event) => onSort(event.target.value as SortOrder)}>
          <option value="popular">Most popular</option>
          <option value="price-asc">Lowest price</option>
          <option value="price-desc">Highest price</option>
        </select>
      </label>
    </details>
  );
}

function GridHeading() {
  return (
    <div className={styles.heading}>
      <div>
        <h2 id="popular-stays">Explore Stays</h2>
        <p>Browse stays across destinations and compare nightly prices.</p>
      </div>
      <Link href="/properties">See all <span aria-hidden="true">→</span></Link>
    </div>
  );
}

function useFavorites() {
  const [favorites, setFavorites] = useState<number[]>([]);
  function toggleFavorite(id: number) {
    setFavorites((current) => current.includes(id) ? current.filter((favorite) => favorite !== id) : [...current, id]);
  }
  return { favorites, toggleFavorite };
}

type GridProps = {
  properties: CatalogProperty[];
  favorites: number[];
  onFavorite: (id: number) => void;
};

function StaysGrid({ properties, favorites, onFavorite }: GridProps) {
  if (!properties.length) return <p className={styles.message}>No stays found in this category.</p>;
  return (
    <div className={styles.grid}>
      {properties.map((property) => (
        <PropertyCard key={property.id} property={property}
          favorite={favorites.includes(property.id)} onFavorite={() => onFavorite(property.id)} />
      ))}
    </div>
  );
}

export function PopularStaysMessage({ children }: { children: string }) {
  return (
    <section className={styles.section} aria-labelledby="popular-stays">
      <GridHeading />
      <p className={styles.message} role="status">{children}</p>
    </section>
  );
}

export default function PopularStays({ properties }: { properties: CatalogProperty[] }) {
  const [category, setCategory] = useState<Category>("All Properties");
  const [sort, setSort] = useState<SortOrder>("popular");
  const { favorites, toggleFavorite } = useFavorites();
  return (
    <section className={styles.section} aria-labelledby="popular-stays">
      <div className={styles.controls}>
        <CategoryButtons selected={category} onSelect={setCategory} />
        <PriceFilter sort={sort} onSort={setSort} />
      </div>
      <GridHeading />
      <StaysGrid properties={visibleProperties(properties, category, sort)} favorites={favorites} onFavorite={toggleFavorite} />
    </section>
  );
}
