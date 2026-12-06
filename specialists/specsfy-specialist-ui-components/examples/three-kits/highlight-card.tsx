/**
 * Highlight card that composes a shadcn/ui primitive (`Button`) with the
 * theme roles only (`bg-card`, `text-primary`, `border-destructive`), the way
 * a ReUI or Kokonut UI piece looks after it is adapted to the single
 * Tailwind theme. Four states: ready, empty, loading, error.
 */
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export type HighlightCardState = 'ready' | 'empty' | 'loading' | 'error';

export interface HighlightCardProps {
  title?: string;
  description?: string;
  actionLabel?: string;
  state?: HighlightCardState;
  errorMessage?: string;
  onAction?: () => void;
  className?: string;
}

export function HighlightCard({
  title,
  description,
  actionLabel = 'See details',
  state = 'ready',
  errorMessage = 'Could not load this highlight.',
  onAction,
  className,
}: HighlightCardProps) {
  const frame = cn('flex flex-col gap-3 rounded-xl border bg-card p-6 text-card-foreground shadow-sm', className);

  if (state === 'loading') {
    return (
      <section aria-busy="true" aria-label="Loading highlight" className={frame}>
        <div className="h-6 w-48 animate-pulse rounded bg-muted motion-reduce:animate-none" />
        <div className="h-4 w-full animate-pulse rounded bg-muted motion-reduce:animate-none" />
      </section>
    );
  }

  if (state === 'error') {
    return (
      <section role="alert" className={cn(frame, 'border-destructive/40 bg-destructive/5')}>
        <p className="text-sm font-medium text-destructive">{errorMessage}</p>
        {onAction ? (
          <Button variant="outline" size="sm" className="w-fit" onClick={onAction}>
            Retry
          </Button>
        ) : null}
      </section>
    );
  }

  if (state === 'empty' || !title) {
    return (
      <section className={cn(frame, 'border-dashed text-center')}>
        <p className="text-sm text-muted-foreground">Nothing to highlight yet.</p>
      </section>
    );
  }

  return (
    <section className={cn(frame, 'transition-transform duration-300 hover:-translate-y-0.5 motion-reduce:transition-none')}>
      <h2 className="text-lg font-semibold tracking-tight text-primary">{title}</h2>
      {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
      {onAction ? (
        <Button className="w-fit" onClick={onAction}>
          {actionLabel}
        </Button>
      ) : null}
    </section>
  );
}
