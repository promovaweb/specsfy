import { Link } from '@inertiajs/react';
import AppLogoIcon from '@/components/app-logo-icon';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

export default function AuthSimpleLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    return (
        <div className="flex min-h-svh flex-col items-center justify-center bg-surface-subtle/60 px-4 py-10 sm:px-6">
            <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-xs sm:p-8">
                <div className="flex flex-col gap-6">
                    <div className="flex flex-col items-center gap-4 text-center">
                        <Link
                            href={home()}
                            className="inline-flex items-center gap-2.5 font-heading text-base font-semibold text-foreground transition-colors hover:text-primary"
                        >
                            <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
                                <AppLogoIcon className="size-6" />
                            </span>
                            <span>Agenda Clara</span>
                        </Link>

                        <div className="space-y-1.5">
                            <h1 className="font-heading text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                                {title}
                            </h1>
                            {description ? (
                                <p className="text-sm leading-relaxed text-muted-foreground">
                                    {description}
                                </p>
                            ) : null}
                        </div>
                    </div>
                    {children}
                </div>
            </div>
        </div>
    );
}
