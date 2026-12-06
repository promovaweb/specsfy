/**
 * Loading, empty and error states, plus `QueryView`, which picks the right
 * one for a TanStack query. Every empty state names the next step and the
 * command or skill that solves it (spec 0031).
 */
import type { UseQueryResult } from "@tanstack/react-query";
import { AlertTriangle, RotateCw, Sparkles, WifiOff } from "lucide-react";
import type { ReactNode } from "react";
import { ApiRequestError } from "@/api/client";
import { Button } from "./ui/button";
import { Skeleton } from "./ui/skeleton";
import { cn } from "@/lib/utils";

export function LoadingState({ rows = 3, className, label = "Carregando" }: { rows?: number; className?: string; label?: string }) {
  return (
    <div role="status" aria-label={label} className={cn("space-y-3", className)}>
      <Skeleton className="h-24 w-full" />
      <div className="grid gap-3 sm:grid-cols-2">
        {Array.from({ length: rows }, (_, index) => (
          <Skeleton key={index} className="h-28" />
        ))}
      </div>
      <span className="sr-only">{label}…</span>
    </div>
  );
}

export function EmptyState({ title, body, command, icon, action, className }: { title: string; body: ReactNode; command?: string; icon?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center justify-center rounded-2xl border border-dashed border-border-strong bg-surface/60 px-6 py-12 text-center", className)}>
      <div className="mb-4 grid size-12 place-items-center rounded-2xl bg-accent-soft text-accent [&_svg]:size-5">{icon ?? <Sparkles />}</div>
      <h3 className="font-heading text-base font-bold">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-muted">{body}</p>
      {command ? (
        <code className="mt-4 inline-flex items-center gap-2 rounded-lg border border-border bg-surface-2 px-3 py-1.5 font-mono text-[12.5px] text-foreground">
          <span className="select-none text-subtle">$</span>
          {command}
        </code>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function ErrorState({ error, onRetry, className }: { error: unknown; onRetry?: () => void; className?: string }) {
  const apiError = error instanceof ApiRequestError ? error : null;
  const offline = apiError?.code === "server_unavailable";
  return (
    <div role="alert" className={cn("flex flex-col items-center rounded-2xl border border-danger/30 bg-danger-soft/50 px-6 py-10 text-center", className)}>
      <div className="mb-3 grid size-11 place-items-center rounded-2xl bg-danger-soft text-danger">{offline ? <WifiOff className="size-5" /> : <AlertTriangle className="size-5" />}</div>
      <h3 className="font-heading text-base font-bold">{offline ? "Servidor fora do ar" : "Não deu para carregar"}</h3>
      <p className="mt-1.5 max-w-md text-sm text-muted">{apiError?.message ?? (error instanceof Error ? error.message : "Erro desconhecido.")}</p>
      {offline ? <code className="mt-3 rounded-md bg-surface-2 px-2.5 py-1 font-mono text-xs">specsfy serve</code> : null}
      {onRetry ? (
        <Button variant="outline" size="sm" className="mt-4" onClick={onRetry}>
          <RotateCw /> Tentar de novo
        </Button>
      ) : null}
    </div>
  );
}

export function QueryView<T>({ query, children, loading, isEmpty, empty }: { query: UseQueryResult<T>; children: (data: T) => ReactNode; loading?: ReactNode; isEmpty?: (data: T) => boolean; empty?: ReactNode }) {
  if (query.isPending) return <>{loading ?? <LoadingState />}</>;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  if (isEmpty?.(query.data) && empty) return <>{empty}</>;
  return <>{children(query.data)}</>;
}
