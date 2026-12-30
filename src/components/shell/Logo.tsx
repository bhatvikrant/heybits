import { cn } from "@/lib/utils";

/** The mark: three bits in place and a fourth being ticked, the same drawing as public/icon.svg. */
export function Logo({ className, size = 28, wordmark = true }: { className?: string; size?: number; wordmark?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <svg width={size} height={size} viewBox="0 0 512 512" aria-hidden="true" className="shrink-0">
        <rect width="512" height="512" rx="112" className="fill-foreground" />
        <path className="fill-background" d="M144 112h72a32 32 0 0 1 32 32v72a32 32 0 0 1-32 32h-72a32 32 0 0 1-32-32v-72a32 32 0 0 1 32-32zM296 112h72a32 32 0 0 1 32 32v72a32 32 0 0 1-32 32h-72a32 32 0 0 1-32-32v-72a32 32 0 0 1 32-32zM144 264h72a32 32 0 0 1 32 32v72a32 32 0 0 1-32 32h-72a32 32 0 0 1-32-32v-72a32 32 0 0 1 32-32z" />
        <path className="stroke-[#35c57c] dark:stroke-[#0a7d45]" fill="none" strokeWidth="44" strokeLinecap="round" strokeLinejoin="round" d="m282 338 40 40 76-88" />
      </svg>
      {wordmark ? <span className="text-[17px] font-semibold tracking-tight text-foreground">HeyBits</span> : null}
    </span>
  );
}
