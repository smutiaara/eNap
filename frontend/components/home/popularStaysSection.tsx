import { Suspense } from "react";
import { apiServer } from "../../lib/api-server";
import type { CatalogProperty } from "../properties/popularProperties";
import PopularStays, { PopularStaysMessage } from "./popularStays";

async function PopularStaysContent() {
  const response = await apiServer<CatalogProperty[]>("/properties/catalog");
  if (!response.ok) return <PopularStaysMessage>Could not load stays right now.</PopularStaysMessage>;
  if (!response.data.length) return <PopularStaysMessage>No stays available yet.</PopularStaysMessage>;
  return <PopularStays properties={response.data} />;
}

export default function PopularStaysSection() {
  return (
    <Suspense fallback={<PopularStaysMessage>Loading stays…</PopularStaysMessage>}>
      <PopularStaysContent />
    </Suspense>
  );
}
