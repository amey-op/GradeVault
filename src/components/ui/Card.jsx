import { cx } from './cx';

const Card = ({ as: Tag = 'div', className, padded = true, children, ...rest }) => (
    <Tag className={cx('bg-surface border border-line rounded-card shadow-card', padded && 'p-5', className)} {...rest}>
        {children}
    </Tag>
);

export const CardHeader = ({ title, description, action, className }) => (
    <div className={cx('flex items-start justify-between gap-4 mb-4', className)}>
        <div className="min-w-0">
            <h2 className="text-base font-semibold text-fg">{title}</h2>
            {description && <p className="text-sm text-muted mt-0.5">{description}</p>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
    </div>
);

export default Card;
