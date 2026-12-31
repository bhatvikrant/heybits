import { useEffect, useState } from "react";
import { DAY_START, timeOrder } from "@shared/dates";
import { useSettings } from "@/store/context";

/** The time as minutes into the user's day, where 01:00 is still the night before. */
export function useNow(): number {
  const [now, setNow] = useState(() => new Date());
  const dayStart = useSettings()?.dayStart ?? DAY_START;
  useEffect(() => {
    const tick = () => setNow(new Date());
    const t = setInterval(tick, 20_000);
    document.addEventListener("visibilitychange", tick);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", tick); };
  }, []);
  return timeOrder(`${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`, dayStart);
}
