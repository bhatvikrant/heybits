import type { Settings } from "@shared/model";
/** What the room shows: bought and not put away. */
export const roomOn = (s: Pick<Settings, "room" | "roomOff"> | undefined): Set<string> => new Set((s?.room ?? []).filter((k) => !s?.roomOff?.includes(k)));
