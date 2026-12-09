import { categories, popularProperties, type PopularProperty } from "../../components/properties/popularProperties";

export const sortLabels = {
  popular: "Most popular",
  "name-asc": "Name A–Z",
  "name-desc": "Name Z–A",
  "price-asc": "Lowest price",
  "price-desc": "Highest price",
};

const compare: Record<keyof typeof sortLabels, (a: PopularProperty, b: PopularProperty) => number> = {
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
  const category = categories.find((item) => item === params.category) ?? "";
  const requestedSort = readText(params.sort, 20);
  const sort = Object.hasOwn(sortLabels, requestedSort) ? requestedSort as keyof typeof sortLabels : "popular";
  return { name: readText(params.name, 100), category, sort };
}

export function getCatalog(params: Params) {
  const filters = readFilters(params);
  const name = filters.name.toLocaleLowerCase("id");
  const matches = popularProperties.filter((property) =>
    (!filters.category || property.category === filters.category) &&
    property.name.toLocaleLowerCase("id").includes(name)).sort(compare[filters.sort]);
  const pages = Math.max(1, Math.ceil(matches.length / pageSize));
  const requestedPage = readText(params.page, 10);
  const page = /^\d+$/.test(requestedPage) ? Math.max(1, Math.min(pages, Number(requestedPage))) : 1;
  const offset = (page - 1) * pageSize;
  return { filters, properties: matches.slice(offset, offset + pageSize), page, pages, total: matches.length };
}

export function catalogHref(filters: ReturnType<typeof readFilters>, page: number) {
  const query = new URLSearchParams(filters);
  if (!filters.name) query.delete("name");
  if (!filters.category) query.delete("category");
  if (filters.sort === "popular") query.delete("sort");
  if (page > 1) query.set("page", String(page));
  return query.size ? `/properties?${query}` : "/properties";
}
