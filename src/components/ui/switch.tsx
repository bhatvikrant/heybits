import { cn } from "@/lib/utils";

/** On or off. Give it `aria-labelledby`. */
export function Switch({ checked, className, ...props }: Omit<React.ComponentProps<"button">, "role" | "type"> & { checked: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={checked} className={cn("group flex h-11 w-14 shrink-0 items-center justify-end rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50", className)} {...props}>
      <span className="flex h-7 w-12 items-center rounded-full bg-bar p-0.5 transition-colors duration-150 group-aria-checked:bg-done"><span className="switch-knob size-6 rounded-full bg-white shadow-sm group-aria-checked:translate-x-5" /></span>
    </button>
  );
}
