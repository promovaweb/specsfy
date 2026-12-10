export default function Heading({
    title,
    description,
    variant = 'default',
}: {
    title: string;
    description?: string;
    variant?: 'default' | 'small';
}) {
    return (
        <header className={variant === 'small' ? 'space-y-1' : 'space-y-1.5'}>
            <h2
                className={
                    variant === 'small'
                        ? 'font-heading text-base font-semibold tracking-tight text-foreground'
                        : 'font-heading text-xl font-semibold tracking-tight text-foreground'
                }
            >
                {title}
            </h2>
            {description ? (
                <p className="text-sm leading-relaxed text-muted-foreground">
                    {description}
                </p>
            ) : null}
        </header>
    );
}
