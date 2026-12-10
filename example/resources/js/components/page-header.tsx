import { Link } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type PageHeaderProps = {
    title: string;
    description?: string;
    actions?: ReactNode;
    backHref?: string;
    backLabel?: string;
    badge?: ReactNode;
    className?: string;
};

/**
 * Single reusable page header across lists, details, forms and dashboards.
 * Keeps title, description and primary right-aligned action on one baseline.
 */
export function PageHeader({
    title,
    description,
    actions,
    backHref,
    backLabel,
    badge,
    className,
}: PageHeaderProps) {
    return (
        <header className={cn('flex flex-col gap-3', className)}>
            {backHref && backLabel ? (
                <Link
                    href={backHref}
                    className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
                >
                    <ArrowLeft className="size-4" aria-hidden="true" />
                    <span>{backLabel}</span>
                </Link>
            ) : null}

            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                        <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                            {title}
                        </h1>
                        {badge}
                    </div>
                    {description ? (
                        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                            {description}
                        </p>
                    ) : null}
                </div>

                {actions ? (
                    <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                        {actions}
                    </div>
                ) : null}
            </div>
        </header>
    );
}
