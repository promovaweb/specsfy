/** Progress bar and stacked bar, animated with motion (still under reduced motion). */
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export function Progress({ value, className, tone = "primary", label }: { value: number; className?: string; tone?: "primary" | "accent" | "success" | "warning"; label?: string }) {
  const reduced = useReducedMotion();
  const color = { primary: "bg-primary", accent: "bg-accent", success: "bg-success", warning: "bg-warning" }[tone];
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div role="progressbar" aria-valuenow={Math.round(clamped)} aria-valuemin={0} aria-valuemax={100} aria-label={label} className={cn("h-1.5 w-full overflow-hidden rounded-full bg-surface-3", className)}>
      <motion.div className={cn("h-full rounded-full", color)} initial={reduced ? false : { width: 0 }} animate={{ width: `${clamped}%` }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }} />
    </div>
  );
}

export function StackedBar({ segments, className, label }: { segments: Array<{ value: number; color: string; label: string }>; className?: string; label: string }) {
  const reduced = useReducedMotion();
  const total = segments.reduce((sum, item) => sum + item.value, 0) || 1;
  return (
    <div role="img" aria-label={label} className={cn("flex h-2.5 w-full overflow-hidden rounded-full bg-surface-3", className)}>
      {segments.map((segment, index) =>
        segment.value ? (
          <motion.div
            key={segment.label}
            title={`${segment.label}: ${segment.value}`}
            style={{ background: segment.color }}
            className={cn("h-full", index > 0 && "border-l border-surface")}
            initial={reduced ? false : { width: 0 }}
            animate={{ width: `${(segment.value / total) * 100}%` }}
            transition={{ duration: 0.7, delay: index * 0.05, ease: [0.22, 1, 0.36, 1] }}
          />
        ) : null,
      )}
    </div>
  );
}
