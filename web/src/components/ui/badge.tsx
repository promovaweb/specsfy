/** Badge: small labelled pill with a tone from `labels.ts`. */
import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";
import { TONE_CLASS, type Tone } from "@/lib/labels";

export function Badge({ tone = "neutral", className, ...props }: HTMLAttributes<HTMLSpanElement> & { tone?: Tone }) {
  return <span className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11.5px] font-medium leading-4 whitespace-nowrap", TONE_CLASS[tone], className)} {...props} />;
}
