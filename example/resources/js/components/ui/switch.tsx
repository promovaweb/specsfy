import * as React from 'react';
import { cn } from '@/lib/utils';

export type SwitchProps = Omit<
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    'onChange'
> & {
    checked?: boolean;
    defaultChecked?: boolean;
    onCheckedChange?: (checked: boolean) => void;
    name?: string;
    value?: string;
};

/**
 * Accessible switch primitive following shadcn/ui visual tokens.
 * Supports controlled and uncontrolled usage plus hidden input for HTML forms.
 */
function Switch({
    className,
    checked: controlledChecked,
    defaultChecked = false,
    onCheckedChange,
    disabled,
    name,
    value = '1',
    onClick,
    ...props
}: SwitchProps) {
    const [uncontrolled, setUncontrolled] = React.useState(defaultChecked);
    const isControlled = controlledChecked !== undefined;
    const isChecked = isControlled ? controlledChecked : uncontrolled;

    function handleClick(event: React.MouseEvent<HTMLButtonElement>) {
        if (disabled) {
            return;
        }
        const next = !isChecked;
        if (!isControlled) {
            setUncontrolled(next);
        }
        onCheckedChange?.(next);
        onClick?.(event);
    }

    return (
        <>
            {name && isChecked ? (
                <input type="hidden" name={name} value={value} />
            ) : null}
            <button
                type="button"
                role="switch"
                aria-checked={isChecked}
                data-slot="switch"
                data-state={isChecked ? 'checked' : 'unchecked'}
                disabled={disabled}
                onClick={handleClick}
                className={cn(
                    'peer inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50',
                    isChecked ? 'bg-primary' : 'bg-border-strong/50',
                    className,
                )}
                {...props}
            >
                <span
                    data-slot="switch-thumb"
                    className={cn(
                        'pointer-events-none block size-5 rounded-full bg-background shadow-sm ring-0 transition-transform',
                        isChecked ? 'translate-x-5' : 'translate-x-0',
                    )}
                />
            </button>
        </>
    );
}

export { Switch };
