import { useEffect, useRef, type PointerEvent, type MouseEvent } from "react";

const HOLD_MS = 500;
const WOBBLE_PX = 10;

/** Press and hold. The release that ends a hold does not also count as a tap. */
export function useLongPress(onLongPress: () => void, onClick: () => void) {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const from = useRef<{ x: number; y: number } | null>(null);
  const held = useRef(false);
  const cancel = () => { clearTimeout(timer.current); from.current = null; };
  useEffect(() => () => clearTimeout(timer.current), []);
  return {
    onPointerDown(e: PointerEvent) {
      held.current = false;
      if (e.button !== 0 || !e.isPrimary) return;
      from.current = { x: e.clientX, y: e.clientY };
      clearTimeout(timer.current);
      timer.current = setTimeout(() => { held.current = true; navigator.vibrate?.(10); onLongPress(); }, HOLD_MS);
    },
    onPointerMove(e: PointerEvent) {
      if (from.current && Math.hypot(e.clientX - from.current.x, e.clientY - from.current.y) > WOBBLE_PX) cancel();
    },
    onPointerUp: cancel,
    onPointerCancel: cancel,
    onPointerLeave: cancel,
    // a long touch also asks for the browser's own menu
    onContextMenu(e: MouseEvent) { if (held.current || from.current) e.preventDefault(); },
    onClick() {
      if (held.current) { held.current = false; return; }
      onClick();
    },
  };
}
