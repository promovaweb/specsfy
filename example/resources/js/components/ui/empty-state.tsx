import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type EmptyStateProps = {
    icon?: ReactNode;
    title: string;
    description: string;
    action?: ReactNode;
    className?: string;
};

/**
 * Empty state composition adapted from Kokonut UI (MIT) using Agenda Clara tokens.
 * Explains the current context and always offers an explicit next step when applicable.
 */
export function EmptyState({
    icon,
    title,
    description,
    action,
    className,
}: EmptyStateProps) {
    return (
        <div
            data-slot="empty-state"
            className={cn(
                'flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border bg-surface-subtle/50 px-6 py-12 text-center',
                className,
            )}
        >
            {icon ? (
                <div
                    className="flex size-12 items-center justify-center rounded-full border border-border bg-card text-muted-foreground shadow-xs"
                    aria-hidden="true"
                >
                    {icon}
                </div>
            ) : null}
            <div className="max-w-md space-y-1">
                <h2 className="font-heading text-base font-semibold text-foreground">
                    {title}
                </h2>
                <p className="text-sm leading-relaxed text-muted-foreground">
                    {description}
                </p>
            </div>
            {action ? <div className="mt-2">{action}</div> : null}
        </div>
    );
}
