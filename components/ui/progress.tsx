import { cn } from "@/lib/utils";

export function Progress({ value, className }: { value: number; className?: string }) {
  const safeValue = Math.min(100, Math.max(0, value));

  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(safeValue)}
      className={cn(
        "h-2 overflow-hidden rounded-full bg-[hsl(var(--muted))]",
        className
      )}
    >
      <div
        className="h-full bg-[hsl(var(--primary))] transition-[width] duration-700 ease-out"
        style={{ width: `${safeValue}%` }}
      />
    </div>
  );
}
