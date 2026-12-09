"use client";

import { useState } from "react";
import type { PopularProperty } from "../../components/properties/popularProperties";
import PropertyCard from "../../components/properties/propertyCard";
import styles from "./catalog.module.css";

function ResultCard({ property }: { property: PopularProperty }) {
  const [favorite, setFavorite] = useState(false);
  return <PropertyCard property={property} favorite={favorite} onFavorite={() => setFavorite(!favorite)} />;
}

export default function CatalogGrid({ properties }: { properties: PopularProperty[] }) {
  return (
    <div className={styles.grid}>
      {properties.map((property) => <ResultCard key={property.id} property={property} />)}
    </div>
  );
}
