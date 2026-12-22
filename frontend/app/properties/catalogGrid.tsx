"use client";

import { useState } from "react";
import type { CatalogProperty } from "../../components/properties/popularProperties";
import PropertyCard from "../../components/properties/propertyCard";
import styles from "./catalog.module.css";

function ResultCard({ property, detailQuery }: { property: CatalogProperty; detailQuery?: string }) {
  const [favorite, setFavorite] = useState(false);
  return <PropertyCard property={property} detailQuery={detailQuery} favorite={favorite} onFavorite={() => setFavorite(!favorite)} />;
}

export default function CatalogGrid({ properties, detailQuery }: { properties: CatalogProperty[]; detailQuery?: string }) {
  return (
    <div className={styles.grid}>
      {properties.map((property) => <ResultCard key={property.id} property={property} detailQuery={detailQuery} />)}
    </div>
  );
}
