import { cn } from "@/lib/utils";

/** O "C" da Casa Certa, desenhado como uma casa de porta aberta. */
export function Monogram({
  className,
  inverted = false,
}: {
  className?: string;
  inverted?: boolean;
}) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={cn("size-9 shrink-0", className)}>
      <rect
        width="64"
        height="64"
        rx="16"
        className={inverted ? "fill-sidebar-primary" : "fill-primary"}
      />
      <path
        d="M47 25 32 13 17 25v20a5 5 0 0 0 5 5h25"
        fill="none"
        strokeWidth="7.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={inverted ? "stroke-sidebar-primary-foreground" : "stroke-primary-foreground"}
      />
    </svg>
  );
}
