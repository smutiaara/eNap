export const categories = ["Vila", "Hotel", "Apartemen", "Rumah Tamu"] as const;

export const categoryLabels: Record<(typeof categories)[number], string> = {
  Vila: "Villa",
  Hotel: "Hotel",
  Apartemen: "Apartment",
  "Rumah Tamu": "Guest House",
};

export function matchesCategory(actual: string, category: (typeof categories)[number]) {
  const normalized = actual.trim().toLowerCase();
  return [category, categoryLabels[category]].some((label) => label.toLowerCase() === normalized);
}

export type PopularProperty = {
  id: number;
  name: string;
  location: string;
  category: (typeof categories)[number];
  label: string;
  price: number;
  rating: string;
  reviews: number;
  highlights: string;
  photo: string;
};

export type CatalogProperty = Omit<PopularProperty, "category"> & { category: string; distanceKm?: number };

export const popularProperties: PopularProperty[] = [
  {
    id: 1, name: "Villa Sawah Ubud", location: "Gianyar, Bali", category: "Vila",
    label: "Private Villa", price: 850000, rating: "4.95", reviews: 128,
    highlights: "4 guests · Private pool · Wi-Fi", photo: "/villa-sawah-ubud.avif",
  },
  {
    id: 2, name: "Kuta Beach Hotel", location: "Badung, Bali", category: "Hotel",
    label: "Boutique Hotel", price: 420000, rating: "4.82", reviews: 86,
    highlights: "2 guests · Near the beach · Swimming pool", photo: "/kuta-beach-hotel.webp",
  },
  {
    id: 3, name: "Canggu Sun Loft", location: "Canggu, Bali", category: "Apartemen",
    label: "Loft Apartment", price: 560000, rating: "4.89", reviews: 210,
    highlights: "3 guests · Full kitchen · Balcony", photo: "/canggu-sun-loft.webp",
  },
  {
    id: 4, name: "Rumah Tamu Sanur", location: "Sanur, Denpasar", category: "Rumah Tamu",
    label: "Guest House", price: 310000, rating: "4.78", reviews: 54,
    highlights: "2 guests · Traditional breakfast · Quiet setting", photo: "/rumah-tamu-sanur.webp",
  },
  {
    id: 5, name: "Uluwatu Cliff Villa", location: "Badung, Bali", category: "Vila",
    label: "Cliff Villa", price: 1250000, rating: "4.88", reviews: 64,
    highlights: "4 guests · Ocean view · Private pool", photo: "/uluwatu-cliff-villa.webp",
  },
  {
    id: 6, name: "Seminyak Suites", location: "Badung, Bali", category: "Hotel",
    label: "Boutique Hotel", price: 690000, rating: "4.75", reviews: 120,
    highlights: "2 guests · Near the beach · Spa", photo: "/seminyak-suites.webp",
  },
  {
    id: 7, name: "Amed Bay Stay", location: "Karangasem, Bali", category: "Rumah Tamu",
    label: "Guest House", price: 275000, rating: "4.69", reviews: 41,
    highlights: "2 guests · Snorkeling nearby · Breakfast", photo: "/amed-bay-stay.webp",
  },
  {
    id: 8, name: "Jimbaran Garden", location: "Badung, Bali", category: "Vila",
    label: "Garden Villa", price: 980000, rating: "4.80", reviews: 77,
    highlights: "6 guests · Tropical garden · Kitchen", photo: "/jimbaran-garden.webp",
  },
];
