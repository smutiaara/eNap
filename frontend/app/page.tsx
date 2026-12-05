"use client";
import { useEffect, useState } from "react";

async function check(path: string) {
  try {
    const res = await fetch(`/api${path}`);
    const data = await res.json();
    return res.ok ? `✅ ${data.message}` : `❌ ${data.message}`;
  } catch {
    return "❌ Backend tidak bisa dihubungi";
  }
}

export default function Home() {
  const [api, setApi] = useState("check check...");
  const [db, setDb] = useState("check check...");

  useEffect(() => {
    check("/health").then(setApi);
    check("/db-check").then(setDb);
  }, []);

  return (
    <main className="p-8 space-y-2">
      <h1 className="text-2xl font-bold">eNap</h1>
      <p>Backend: {api}</p>
      <p>Database: {db}</p>
    </main>
  );
}
