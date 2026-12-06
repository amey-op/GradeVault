import { Link } from 'react-router-dom';
import Icons from '../Icons';
import { cx } from './cx';

export const Stat = ({ label, value, sub, tone = 'default', className }) => (
    <div className={cx('bg-surface border border-line rounded-card shadow-card p-4 sm:p-5', className)}>
        <div className="text-sm text-muted">{label}</div>
        <div className={cx('mt-1 text-2xl sm:text-3xl font-semibold tabular-nums', tone === 'accent' ? 'text-accent' : tone === 'danger' ? 'text-danger' : 'text-fg')}>{value}</div>
        {sub && <div className="text-xs text-muted mt-1">{sub}</div>}
    </div>
);

export const EmptyState = ({ icon: Icon = Icons.Layers, title, description, action, className }) => (
    <div className={cx('text-center border border-dashed border-line rounded-card px-6 py-10', className)}>
        <div className="mx-auto mb-3 h-11 w-11 rounded-full bg-accent/10 text-accent flex items-center justify-center"><Icon size={20} /></div>
        <h3 className="font-semibold text-fg">{title}</h3>
        {description && <p className="text-sm text-muted mt-1 max-w-sm mx-auto">{description}</p>}
        {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
);

export const Skeleton = ({ className }) => <div className={cx('rounded-lg bg-surface-2 animate-shimmer', className)} aria-hidden="true" />;

export const Badge = ({ children, tone = 'neutral', className }) => {
    const tones = {
        neutral: 'bg-surface-2 text-muted',
        accent: 'bg-accent/10 text-accent',
        danger: 'bg-danger/10 text-danger',
        warn: 'bg-warn/10 text-warn'
    };
    return <span className={cx('inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium', tones[tone], className)}>{children}</span>;
};

export const Breadcrumbs = ({ items }) => (
    <nav aria-label="Breadcrumb" className="min-w-0">
        <ol className="flex items-center gap-1 text-sm text-muted min-w-0">
            {items.map((item, i) => {
                const last = i === items.length - 1;
                return (
                    <li key={i} className={cx('flex items-center gap-1 min-w-0', !last && 'shrink-0')}>
                        {item.to && !last
                            ? <Link to={item.to} className="hover:text-fg truncate rounded">{item.label}</Link>
                            : <span className={cx('truncate', last && 'text-fg font-medium')} aria-current={last ? 'page' : undefined}>{item.label}</span>}
                        {!last && <Icons.ChevronRight size={14} className="shrink-0 opacity-60" />}
                    </li>
                );
            })}
        </ol>
    </nav>
);

export const PageHeader = ({ breadcrumbs, title, subtitle, actions, children }) => (
    <header className="mb-6">
        {breadcrumbs && <div className="mb-2"><Breadcrumbs items={breadcrumbs} /></div>}
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
            <div className="min-w-0">
                {title && <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-fg">{title}</h1>}
                {subtitle && <div className="text-sm text-muted mt-1">{subtitle}</div>}
                {children}
            </div>
            {actions && <div className="flex flex-wrap gap-2 shrink-0">{actions}</div>}
        </div>
    </header>
);

// Grade letter shown as a compact pill.
export const GradePill = ({ grade, className }) => (
    <span className={cx(
        'inline-flex items-center justify-center min-w-[2.5rem] h-8 px-2 rounded-lg text-sm font-semibold tabular-nums',
        !grade ? 'bg-surface-2 text-muted' : grade === 'F' ? 'bg-danger/10 text-danger' : 'bg-accent/10 text-accent',
        className
    )}>{grade || '—'}</span>
);
