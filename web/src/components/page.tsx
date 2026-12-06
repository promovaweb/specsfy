/** Page header and the entry motion shared by every screen. */
import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Page({ children, className }: { children: ReactNode; className?: string }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className={cn("mx-auto w-full max-w-[1600px] px-4 pb-16 pt-5 sm:px-6 lg:px-8", className)}
    >
      {children}
    </motion.div>
  );
}

export function PageHeader({ eyebrow, title, description, actions, meta }: { eyebrow?: ReactNode; title: ReactNode; description?: ReactNode; actions?: ReactNode; meta?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div className="min-w-0">
        {eyebrow ? <div className="mb-1.5 flex flex-wrap items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.08em] text-subtle">{eyebrow}</div> : null}
        <h1 className="text-[26px] font-extrabold leading-tight sm:text-[30px]">{title}</h1>
        {description ? <p className="mt-1.5 max-w-3xl text-[14.5px] text-muted">{description}</p> : null}
        {meta ? <div className="mt-3 flex flex-wrap items-center gap-2">{meta}</div> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}

/** Staggered reveal for lists and grids. */
export function Reveal({ children, index = 0, className }: { children: ReactNode; index?: number; className?: string }) {
  const reduced = useReducedMotion();
  return (
    <motion.div className={className} initial={reduced ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: Math.min(index, 12) * 0.035, ease: [0.22, 1, 0.36, 1] }}>
      {children}
    </motion.div>
  );
}

/** Big number with label, used in stat strips. */
export function Stat({ label, value, hint, icon, className }: { label: ReactNode; value: ReactNode; hint?: ReactNode; icon?: ReactNode; className?: string }) {
  return (
    <div className={cn("min-w-0", className)}>
      <div className="flex items-center gap-1.5 text-[12px] font-medium text-muted [&_svg]:size-3.5">
        {icon}
        {label}
      </div>
      <div className="mt-1 font-heading text-[26px] font-extrabold leading-none tabular">{value}</div>
      {hint ? <div className="mt-1.5 text-[12px] text-subtle">{hint}</div> : null}
    </div>
  );
}
