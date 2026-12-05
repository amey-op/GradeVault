import { forwardRef, useId } from 'react';
import { cx } from './cx';

const control = 'h-10 rounded-lg border border-line bg-surface px-3 text-sm text-fg placeholder:text-muted/70 ' +
    'transition-colors hover:border-muted/60 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/25 ' +
    'disabled:opacity-60 disabled:cursor-not-allowed';

export const Input = forwardRef(({ className, invalid, ...rest }, ref) => (
    <input ref={ref} className={cx(control, width(className), invalid && 'border-danger focus:border-danger focus:ring-danger/25', className)} aria-invalid={invalid || undefined} {...rest} />
));

export const Select = forwardRef(({ className, children, invalid, ...rest }, ref) => (
    <select ref={ref} className={cx(control, width(className), 'pr-8 cursor-pointer', className)} {...rest}>{children}</select>
));

// Full width unless the caller sets a width.
const width = (className) => (/(^|s)!?w-/.test(className || '') ? '' : 'w-full');

// Label + control + hint/error, wired up with ids for screen readers.
export const Field = ({ label, hint, error, children, className, labelHidden }) => {
    const id = useId();
    const describedBy = error ? `${id}-err` : hint ? `${id}-hint` : undefined;
    const child = typeof children === 'function' ? children({ id, 'aria-describedby': describedBy, invalid: !!error }) : children;
    return (
        <div className={className}>
            {label && <label htmlFor={id} className={cx('block text-sm font-medium text-fg mb-1.5', labelHidden && 'sr-only')}>{label}</label>}
            {child}
            {error ? <p id={`${id}-err`} className="text-sm text-danger mt-1.5">{error}</p>
                : hint ? <p id={`${id}-hint`} className="text-xs text-muted mt-1.5">{hint}</p> : null}
        </div>
    );
};
