/** Opens the Add sheet (components/day/AddSheet) from anywhere. */
export type AddTo = { date?: string; time?: string; goal?: string };
let open: ((to: AddTo) => void) | null = null;
export const onAdd = (f: (to: AddTo) => void) => { open = f; return () => { if (open === f) open = null; }; };
export const openAdd = (to: AddTo = {}) => open?.(to);
