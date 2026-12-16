import { z } from "zod";
import { AppError } from "../utils/AppError.js";

type Coordinates = { lat: number; lng: number };
const pointSchema = z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) });
const boundsSchema = z.object({ northeast: pointSchema, southwest: pointSchema });
const geocodeResult = z.object({
  results: z.array(z.object({
    geometry: pointSchema, bounds: boundsSchema.optional(),
    components: z.object({ state: z.string().optional(), city: z.string().optional(),
      county: z.string().optional(), town: z.string().optional(), _type: z.string().optional() }),
  })),
});

async function lookup(destination: string, province?: string) {
  const key = process.env.OPENCAGE_API_KEY;
  if (!key) throw new AppError(503, "Address lookup is not configured.");
  const q = province && province !== destination ? `${destination}, ${province}` : destination;
  const query = new URLSearchParams({ key, q, countrycode: "id", language: "id", limit: "5", no_annotations: "1" });
  const response = await fetch(`https://api.opencagedata.com/geocode/v1/json?${query}`, {
    signal: AbortSignal.timeout(8000),
  }).catch(() => null);
  if (!response?.ok) throw new AppError(502, "Address lookup failed.");
  const result = geocodeResult.safeParse(await response.json().catch(() => null));
  if (!result.success) throw new AppError(502, "Address lookup failed.");
  return result.data.results;
}

function normalizeRegion(value = "") {
  return value.trim().toLowerCase()
    .replace(/^(?:provinsi|daerah istimewa|daerah khusus ibukota|dki|di|(?:kabupaten|kota)(?: administrasi)?)\s+/, "");
}

function inProvince(state: string | undefined, province: string) {
  return !state || normalizeRegion(state) === normalizeRegion(province);
}

function isInsideArea(point: Coordinates, bounds: z.infer<typeof boundsSchema>) {
  const { southwest, northeast } = bounds;
  return point.lat >= southwest.lat && point.lat <= northeast.lat
    && point.lng >= southwest.lng && point.lng <= northeast.lng;
}

async function locateArea(city: string, province: string) {
  const results = await lookup(city, province);
  const name = normalizeRegion(city);
  const area = results.find(({ components, bounds }) => {
    if (!bounds || !inProvince(components.state, province)) return false;
    if (/^kabupaten\s/i.test(city)) return normalizeRegion(components.county) === name;
    if (/^kota\s/i.test(city)) return normalizeRegion(components.city ?? components.town) === name;
    return [components.city, components.county, components.town].some((value) => normalizeRegion(value) === name);
  });
  if (!area?.bounds) throw new AppError(422, "Could not locate the selected city or regency.");
  return { point: area.geometry, bounds: area.bounds };
}

export async function locatePropertyAddress(address: string, city: string, province: string) {
  const [area, results] = await Promise.all([locateArea(city, province), lookup(`${address}, ${city}`, province)]);
  const match = results.find(({ geometry, components }) =>
    inProvince(components.state, province)
    && !["state", "region", "county", "city", "unknown"].includes(components._type ?? "unknown")
    && isInsideArea(geometry, area.bounds));
  if (!match) throw new AppError(422, "Could not locate the address in the selected city or regency.");
  return match.geometry;
}

export function distanceKm(origin: Coordinates, point: Coordinates) {
  const radians = Math.PI / 180;
  const lat = (point.lat - origin.lat) * radians;
  const lng = (point.lng - origin.lng) * radians;
  const span = Math.sin(lat / 2) ** 2
    + Math.cos(origin.lat * radians) * Math.cos(point.lat * radians) * Math.sin(lng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(Math.min(1, span)));
}
