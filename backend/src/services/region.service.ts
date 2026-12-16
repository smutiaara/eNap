import { z } from "zod";

const emsifaUrl = "https://www.emsifa.com/api-wilayah-indonesia/v2";
const regionList = z.object({
  data: z.array(z.object({
    id: z.string(), name: z.string(), lat: z.number().optional(), lng: z.number().optional(),
  })).min(1),
});
type Region = z.infer<typeof regionList>["data"][number];
const cache = new Map<string, Promise<Region[]>>();

async function download(path: string) {
  const response = await fetch(`${emsifaUrl}/${path}`, { signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error("Region provider unavailable");
  return regionList.parse(await response.json()).data;
}

export function fetchRegions(path: string) {
  const cached = cache.get(path);
  if (cached) return cached;
  const request = download(path);
  cache.set(path, request);
  request.catch(() => cache.delete(path));
  return request;
}

function sameName(a: string, b: string) {
  return a.localeCompare(b, "id", { sensitivity: "base" }) === 0;
}

export async function findRegencyCenter(city: string, province: string) {
  const provinces = await fetchRegions("provinces.json");
  const provinceId = provinces.find((item) => sameName(item.name, province))?.id;
  if (!provinceId) return undefined;
  const regency = (await fetchRegions(`regencies/${provinceId}.json`)).find((item) => sameName(item.name, city));
  return regency?.lat !== undefined && regency.lng !== undefined ? { lat: regency.lat, lng: regency.lng } : undefined;
}
