import { useTheme } from '../theme';
import Icons from './Icons';
import { cx } from './ui/cx';

const OPTIONS = [
    { value: 'system', label: 'System', icon: Icons.Monitor },
    { value: 'light', label: 'Light', icon: Icons.Sun },
    { value: 'dark', label: 'Dark', icon: Icons.Moon }
];

// Segmented control: System / Light / Dark.
const ThemeToggle = ({ showLabels = true, className }) => {
    const { theme, setTheme } = useTheme();
    return (
        <div role="radiogroup" aria-label="Theme" className={cx('inline-flex p-1 rounded-lg bg-surface-2 border border-line', className)}>
            {OPTIONS.map(({ value, label, icon: Icon }) => (
                <button
                    key={value}
                    role="radio"
                    aria-checked={theme === value}
                    aria-label={showLabels ? undefined : label}
                    title={label}
                    onClick={() => setTheme(value)}
                    className={cx(
                        'inline-flex items-center gap-1.5 h-8 px-3 rounded-md text-sm font-medium transition-colors',
                        theme === value ? 'bg-surface text-fg shadow-card' : 'text-muted hover:text-fg'
                    )}
                >
                    <Icon size={16} />{showLabels && label}
                </button>
            ))}
        </div>
    );
};

export default ThemeToggle;
