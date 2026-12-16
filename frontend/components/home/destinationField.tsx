"use client";

import { useEffect, useState } from "react";
import styles from "./searchForm.module.css";

type Region = { id: string; name: string };
type RegionState = { options: Region[]; status: "loading" | "ready" | "error" };

async function loadRegions(path: string, signal: AbortSignal): Promise<Region[]> {
  const response = await fetch(`/api/regions/${path}`, { signal });
  if (!response.ok) throw new Error("Could not load regions");
  return response.json();
}

function useRegions(path: string) {
  const [state, setState] = useState<RegionState>({ options: [], status: "loading" });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    loadRegions(path, controller.signal)
      .then((options) => setState({ options, status: "ready" }))
      .catch(() => { if (!controller.signal.aborted) setState({ options: [], status: "error" }); });
    return () => controller.abort();
  }, [path, attempt]);
  const retry = () => { setState({ options: [], status: "loading" }); setAttempt((value) => value + 1); };
  return { ...state, retry };
}

function RegionError({ onRetry }: { onRetry: () => void }) {
  return (
    <p className={styles.regionError} role="status">
      Could not load regions. <button type="button" onClick={onRetry}>Try again</button>
    </p>
  );
}

function RegencyField({ provinceId, required }: { provinceId: string; required: boolean }) {
  const { options, status, retry } = useRegions(`regencies/${provinceId}`);
  return (
    <>
      <select aria-label="City or regency" name="city" defaultValue="" required={required} disabled={status !== "ready" && !required}>
        <option value="">{status === "loading" ? "Loading cities…" : required ? "Select a city or regency" : "All cities and regencies"}</option>
        {options.map((city) => <option key={city.id} value={city.name}>{city.name}</option>)}
      </select>
      {status === "error" && <RegionError onRetry={retry} />}
    </>
  );
}

export default function DestinationField({ cityRequired = false, className = styles.field }: {
  cityRequired?: boolean;
  className?: string;
}) {
  const { options, status, retry } = useRegions("provinces");
  const [province, setProvince] = useState("");
  const provinceId = options.find((item) => item.name === province)?.id;
  return (
    <div className={className}>
      <label htmlFor="search-province">{cityRequired ? "Province and city / regency" : "Destination"}</label>
      <select id="search-province" name="province" value={province} onChange={(event) => setProvince(event.target.value)} required>
        <option value="">{status === "loading" ? "Loading provinces…" : "Select a province"}</option>
        {options.map((item) => <option key={item.id} value={item.name}>{item.name}</option>)}
      </select>
      {status === "error" && <RegionError onRetry={retry} />}
      {provinceId && <RegencyField key={provinceId} provinceId={provinceId} required={cityRequired} />}
    </div>
  );
}
