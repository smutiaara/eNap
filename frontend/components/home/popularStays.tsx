"use client";

import Link from "next/link";
import { useState } from "react";
import PropertyCard from "../properties/propertyCard";
import { categories, categoryLabels, popularProperties, type PopularProperty } from "../properties/popularProperties";
import styles from "./popularStays.module.css";

const allCategories = ["All Properties", ...categories] as const;
type Category = (typeof allCategories)[number];
type SortOrder = "popular" | "price-asc" | "price-desc";

function visibleProperties(category: Category, sort: SortOrder) {
  const matches = popularProperties.filter((property) =>
    category === "All Properties" || property.category === category);
  if (sort === "popular") return matches;
  return matches.sort((a, b) => sort === "price-asc" ? a.price - b.price : b.price - a.price);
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
        <h2 id="popular-stays">Popular Stays in Bali</h2>
        <p>Top-rated stays, picked from guest reviews.</p>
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
  properties: PopularProperty[];
  favorites: number[];
  onFavorite: (id: number) => void;
};

function StaysGrid({ properties, favorites, onFavorite }: GridProps) {
  return (
    <div className={styles.grid}>
      {properties.map((property) => (
        <PropertyCard key={property.id} property={property}
          favorite={favorites.includes(property.id)} onFavorite={() => onFavorite(property.id)} />
      ))}
    </div>
  );
}

export default function PopularStays() {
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
      <StaysGrid properties={visibleProperties(category, sort)} favorites={favorites} onFavorite={toggleFavorite} />
    </section>
  );
}
