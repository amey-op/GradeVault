import { forwardRef } from 'react';
import { cx } from './cx';

const variants = {
    primary: 'bg-accent text-accent-fg hover:bg-accent/90 shadow-sm',
    secondary: 'bg-surface text-fg border border-line hover:bg-surface-2',
    ghost: 'text-fg hover:bg-surface-2',
    danger: 'bg-danger text-danger-fg hover:bg-danger/90 shadow-sm',
    'danger-ghost': 'text-danger hover:bg-danger/10'
};
const sizes = {
    sm: 'h-8 px-3 text-sm gap-1.5',
    md: 'h-10 px-4 text-sm gap-2',
    lg: 'h-11 px-5 text-base gap-2',
    icon: 'h-9 w-9 justify-center'
};

const Button = forwardRef(({ variant = 'primary', size = 'md', className, loading, disabled, children, type = 'button', ...rest }, ref) => (
    <button
        ref={ref}
        type={type}
        disabled={disabled || loading}
        className={cx(
            'inline-flex items-center justify-center rounded-lg font-medium transition-colors select-none',
            'disabled:opacity-50 disabled:cursor-not-allowed',
            variants[variant], sizes[size], className
        )}
        {...rest}
    >
        {loading && <span className="h-4 w-4 rounded-full border-2 border-current border-r-transparent animate-spin" aria-hidden="true" />}
        {children}
    </button>
));

export default Button;
