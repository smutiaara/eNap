import { categories, categoryLabels, popularProperties, type CatalogProperty } from "../../components/properties/popularProperties";
import { apiServer } from "../../lib/api-server";

export const sortLabels = {
  popular: "Most popular",
  "name-asc": "Name A–Z",
  "name-desc": "Name Z–A",
  "price-asc": "Lowest price",
  "price-desc": "Highest price",
};

const compare: Record<keyof typeof sortLabels, (a: CatalogProperty, b: CatalogProperty) => number> = {
  popular: () => 0,
  "name-asc": (a, b) => a.name.localeCompare(b.name, "id"),
  "name-desc": (a, b) => b.name.localeCompare(a.name, "id"),
  "price-asc": (a, b) => a.price - b.price,
  "price-desc": (a, b) => b.price - a.price,
};

type Params = Record<string, string | string[] | undefined>;
const pageSize = 6;

function readText(value: Params[string], limit: number) {
  return typeof value === "string" ? value.trim().slice(0, limit) : "";
}

function readFilters(params: Params) {
  const category = categories.find((item) => item === params.category) ?? ("" as const);
  const requestedSort = readText(params.sort, 20);
  const sort = Object.hasOwn(sortLabels, requestedSort) ? requestedSort as keyof typeof sortLabels : "popular";
  return { name: readText(params.name, 100), category, sort };
}

function filterProperties(properties: CatalogProperty[], filters: ReturnType<typeof readFilters>) {
  const name = filters.name.toLocaleLowerCase("id");
  const category = filters.category;
  return properties.filter((property) =>
    (!category || [category, categoryLabels[category]].some((label) =>
      label.toLowerCase() === property.category.toLowerCase())) &&
    property.name.toLocaleLowerCase("id").includes(name)).sort(compare[filters.sort]);
}

function getCatalog(params: Params, properties: CatalogProperty[]) {
  const filters = readFilters(params);
  const matches = filterProperties(properties, filters);
  const pages = Math.max(1, Math.ceil(matches.length / pageSize));
  const requestedPage = readText(params.page, 10);
  const page = /^\d+$/.test(requestedPage) ? Math.max(1, Math.min(pages, Number(requestedPage))) : 1;
  const offset = (page - 1) * pageSize;
  return { filters, properties: matches.slice(offset, offset + pageSize), page, pages, total: matches.length };
}

function readStay(params: Params) {
  if (["destination", "checkIn", "nights", "guests", "rooms"].every((key) => params[key] === undefined)) return null;
  return {
    destination: readText(params.destination, 100), checkIn: readText(params.checkIn, 10),
    nights: readText(params.nights, 10), guests: readText(params.guests, 10), rooms: readText(params.rooms, 10),
  };
}

export async function loadCatalog(params: Params) {
  const stay = readStay(params);
  if (!stay) return { ...getCatalog(params, popularProperties), stay, error: "" };
  const response = await apiServer<CatalogProperty[]>(`/properties?${new URLSearchParams(stay)}`);
  if (response.ok) return { ...getCatalog(params, response.data), stay, error: "" };
  const error = response.status === 400
    ? "Check your destination, dates, guest count, and room count."
    : "We couldn’t load stays right now. Please try again.";
  return { ...getCatalog(params, []), stay, error };
}

export function catalogHref(filters: ReturnType<typeof readFilters>, page: number, stay: ReturnType<typeof readStay>) {
  const query = new URLSearchParams({ ...stay, ...filters });
  if (!filters.name) query.delete("name");
  if (!filters.category) query.delete("category");
  if (filters.sort === "popular") query.delete("sort");
  if (page > 1) query.set("page", String(page));
  return query.size ? `/properties?${query}` : "/properties";
}
