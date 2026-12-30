import { useEffect, useState } from "react";
import { useAppState, useStore } from "@/store/context";

/** A photo as an address the page can show. `null`: it is not on this device and cannot be fetched now. */
export function usePhoto(key: string | undefined): { url: string | null | undefined } {
  const store = useStore();
  const { profile } = useAppState();
  const [got, setGot] = useState<{ key: string; url: string | null } | null>(null);
  useEffect(() => {
    if (!key) return;
    let live = true;
    let url: string | null = null;
    let retry: ReturnType<typeof setTimeout> | undefined;
    const load = (attempt: number) => void store.photo(key).then((blob) => {
      if (!live) return;
      if (blob) url = URL.createObjectURL(blob);
      setGot({ key, url });
      // another device may still be sending it, or the connection may only now be up
      if (!blob && attempt < 5) retry = setTimeout(() => load(attempt + 1), 1500 * 2 ** attempt);
    });
    load(0);
    return () => { live = false; clearTimeout(retry); if (url) URL.revokeObjectURL(url); };
  }, [store, key, profile]);
  return { url: got && got.key === key ? got.url : undefined };
}
