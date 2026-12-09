"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Props = {
  deadline: string;
  variant?: "large" | "inline";
};

function splitTime(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    hours: pad(Math.floor(total / 3600)),
    minutes: pad(Math.floor((total % 3600) / 60)),
    seconds: pad(total % 60),
  };
}

export default function Countdown({ deadline, variant = "large" }: Props) {
  const router = useRouter();
  const [remaining, setRemaining] = useState<number | null>(null);

  useEffect(() => {
    const end = new Date(deadline).getTime();
    const tick = () => setRemaining(end - Date.now());
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [deadline]);

  const isExpired = remaining !== null && remaining <= 0;

  useEffect(() => {
    if (isExpired) router.refresh();
  }, [isExpired, router]);

  const { hours, minutes, seconds } = splitTime(remaining ?? 0);
  const placeholder = remaining === null;

  if (variant === "inline") {
    return (
      <span className="font-mono font-semibold text-accent-800">
        {placeholder ? "--:--:--" : `${hours}:${minutes}:${seconds}`}
      </span>
    );
  }

  return (
    <div className="flex gap-2">
      {[
        { value: hours, label: "hrs" },
        { value: minutes, label: "min" },
        { value: seconds, label: "sec" },
      ].map((part) => (
        <div key={part.label} className="w-16 rounded-xl bg-white py-2 text-center shadow-sm">
          <p className="font-mono text-2xl font-bold text-ink-900">
            {placeholder ? "--" : part.value}
          </p>
          <p className="text-xs text-ink-500">{part.label}</p>
        </div>
      ))}
    </div>
  );
}
