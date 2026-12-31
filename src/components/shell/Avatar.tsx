import { useState } from "react";
import { useAppState } from "@/store/context";
import { cn } from "@/lib/utils";

/** Google's address ends in the size it sends, "=s96-c"; this asks for one that is sharp at the size shown. */
const sized = (url: string) => url.replace(/=s\d+(-c)?$/, "=s192-c");

/** The picture from the person's Google account, or their first letter when there is none or it cannot be loaded. */
export function Avatar({ className }: { className?: string }) {
  const { profile } = useAppState();
  const [failed, setFailed] = useState<string | null>(null);
  const image = profile?.image;
  const box = cn("poster flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-lime leading-none font-bold", className);
  if (image && failed !== image) return <span className={box}><img src={sized(image)} alt="" referrerPolicy="no-referrer" draggable={false} onError={() => setFailed(image)} className="size-full object-cover" /></span>;
  return <span aria-hidden="true" className={box}>{(profile?.name ?? profile?.email ?? "?").trim().charAt(0).toUpperCase()}</span>;
}
