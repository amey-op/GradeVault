import { Children, forwardRef, isValidElement, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { cx } from './cx';
import Icons from '../Icons';

// Custom dropdown with the same API as a native <select>: pass <option> children,
// `value`, and `onChange(e)` where e.target.value is the chosen option's value (a string).
// An <option data-hint="10"> shows the hint on the right of that row.

const trigger = 'h-10 rounded-lg border border-line bg-surface pl-3 pr-2 text-sm text-fg text-left ' +
    'inline-flex items-center gap-2 transition-colors hover:border-muted/60 ' +
    'focus:outline-none focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/25 ' +
    'disabled:opacity-60 disabled:cursor-not-allowed';

const readOptions = (children) => {
    const out = [];
    Children.toArray(children).forEach(child => {
        if (!isValidElement(child)) return;
        if (child.type === 'option') {
            const { value, children: label, disabled } = child.props;
            out.push({
                value: value === undefined ? String(label) : String(value),
                label,
                hint: child.props['data-hint'],
                disabled: !!disabled
            });
        } else if (child.props?.children) {
            out.push(...readOptions(child.props.children));
        }
    });
    return out;
};

const MENU_MAX = 288; // px, matches max-h-72

const Select = forwardRef(({ value, onChange, children, className, invalid, disabled, id, name, placeholder,
    'aria-label': ariaLabel, 'aria-describedby': describedBy, ...rest }, ref) => {
    const options = useMemo(() => readOptions(children), [children]);
    const current = String(value ?? '');
    const selected = options.find(o => o.value === current);
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState(-1);
    const [pos, setPos] = useState(null);
    const buttonRef = useRef(null);
    const listRef = useRef(null);
    const typed = useRef({ text: '', at: 0 });
    const listId = useId();

    const setButton = (el) => {
        buttonRef.current = el;
        if (typeof ref === 'function') ref(el); else if (ref) ref.current = el;
    };

    const place = useCallback(() => {
        const el = buttonRef.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        const below = window.innerHeight - r.bottom;
        const up = below < Math.min(MENU_MAX, options.length * 40 + 12) && r.top > below;
        setPos({ left: r.left, width: Math.max(r.width, 160), top: up ? undefined : r.bottom + 6, bottom: up ? window.innerHeight - r.top + 6 : undefined, up });
    }, [options.length]);

    const openMenu = () => {
        if (disabled) return;
        place();
        setActive(Math.max(0, options.findIndex(o => o.value === current)));
        setOpen(true);
    };
    const close = (focus = true) => {
        setOpen(false);
        if (focus) buttonRef.current?.focus();
    };
    const choose = (opt) => {
        if (!opt || opt.disabled) return;
        if (opt.value !== current) onChange?.({ target: { value: opt.value, name }, currentTarget: { value: opt.value, name } });
        close();
    };

    useLayoutEffect(() => {
        if (!open) return;
        const onMove = () => place();
        window.addEventListener('resize', onMove);
        window.addEventListener('scroll', onMove, true);
        return () => { window.removeEventListener('resize', onMove); window.removeEventListener('scroll', onMove, true); };
    }, [open, place]);

    useEffect(() => {
        if (!open) return;
        const onDown = (e) => {
            if (buttonRef.current?.contains(e.target) || listRef.current?.contains(e.target)) return;
            close(false);
        };
        document.addEventListener('mousedown', onDown);
        document.addEventListener('touchstart', onDown);
        return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('touchstart', onDown); };
    }, [open]);

    useEffect(() => {
        if (open && active >= 0) listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
    }, [open, active]);

    const step = (from, dir) => {
        for (let i = 1; i <= options.length; i++) {
            const j = (from + dir * i + options.length) % options.length;
            if (!options[j].disabled) return j;
        }
        return from;
    };

    const onKeyDown = (e) => {
        if (disabled) return;
        if (!open) {
            if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); openMenu(); }
            return;
        }
        if (e.key === 'ArrowDown') { e.preventDefault(); setActive(a => step(a, 1)); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(a => step(a, -1)); }
        else if (e.key === 'Home') { e.preventDefault(); setActive(step(-1, 1)); }
        else if (e.key === 'End') { e.preventDefault(); setActive(step(0, -1)); }
        else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(options[active]); }
        else if (e.key === 'Escape') { e.preventDefault(); close(); }
        else if (e.key === 'Tab') { close(false); }
        else if (e.key.length === 1) {
            const now = Date.now();
            typed.current = { text: (now - typed.current.at < 600 ? typed.current.text : '') + e.key.toLowerCase(), at: now };
            const hit = options.findIndex(o => !o.disabled && String(o.label).toLowerCase().startsWith(typed.current.text));
            if (hit >= 0) setActive(hit);
        }
    };

    const width = /(^|\s)!?w-/.test(className || '') ? '' : 'w-full';

    return (
        <>
            <button
                ref={setButton}
                id={id}
                type="button"
                disabled={disabled}
                role="combobox"
                aria-haspopup="listbox"
                aria-expanded={open}
                aria-controls={open ? listId : undefined}
                aria-activedescendant={open && active >= 0 ? `${listId}-${active}` : undefined}
                aria-label={ariaLabel}
                aria-describedby={describedBy}
                aria-invalid={invalid || undefined}
                onClick={() => (open ? close() : openMenu())}
                onKeyDown={onKeyDown}
                className={cx(trigger, width, invalid && 'border-danger', open && 'border-accent ring-2 ring-accent/25', className)}
                {...rest}
            >
                <span className={cx('flex-1 min-w-0 truncate', !selected?.label && 'text-muted')}>{selected?.label ?? placeholder ?? 'Select…'}</span>
                <Icons.ChevronDown size={16} className={cx('shrink-0 text-muted transition-transform duration-200', open && 'rotate-180')} />
            </button>
            {name && <input type="hidden" name={name} value={current} />}
            {open && pos && createPortal(
                <ul
                    ref={listRef}
                    id={listId}
                    role="listbox"
                    aria-label={ariaLabel}
                    style={{ position: 'fixed', left: pos.left, width: pos.width, top: pos.top, bottom: pos.bottom }}
                    className={cx('z-[100] max-h-72 overflow-y-auto rounded-xl border border-line bg-surface p-1 shadow-pop',
                        pos.up ? 'animate-menu-up' : 'animate-menu-down')}
                >
                    {options.map((o, i) => {
                        const isSel = o.value === current;
                        return (
                            <li
                                key={`${o.value}-${i}`}
                                id={`${listId}-${i}`}
                                data-index={i}
                                role="option"
                                aria-selected={isSel}
                                aria-disabled={o.disabled || undefined}
                                onMouseEnter={() => !o.disabled && setActive(i)}
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => choose(o)}
                                className={cx('flex items-center gap-2 rounded-lg px-2.5 h-9 text-sm cursor-pointer select-none transition-colors',
                                    i === active && 'bg-surface-2',
                                    isSel ? 'text-accent font-medium' : 'text-fg',
                                    o.disabled && 'opacity-50 cursor-not-allowed')}
                            >
                                <span className="w-4 shrink-0">{isSel && <Icons.Check size={14} />}</span>
                                <span className="flex-1 truncate">{o.label}</span>
                                {o.hint !== undefined && <span className="text-xs text-muted tabular-nums">{o.hint}</span>}
                            </li>
                        );
                    })}
                </ul>,
                document.body
            )}
        </>
    );
});

export default Select;
