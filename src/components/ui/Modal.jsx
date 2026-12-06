import { useEffect, useRef, useState, useCallback } from 'react';
import ReactDOM from 'react-dom';
import Button from './Button';
import Icons from '../Icons';

// Accessible dialog: Escape closes, focus moves into the dialog and back afterwards, Tab is kept inside.
const Modal = ({ open, onClose, title, description, children, footer, size = 'md', dismissible = true }) => {
    const panelRef = useRef(null);
    const lastFocus = useRef(null);

    useEffect(() => {
        if (!open) return;
        lastFocus.current = document.activeElement;
        const panel = panelRef.current;
        const focusables = () => panel ? [...panel.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter(el => !el.disabled) : [];
        const first = focusables().find(el => el.dataset.autofocus !== undefined) || focusables()[0];
        (first || panel)?.focus();
        const onKey = (e) => {
            if (e.key === 'Escape' && dismissible) { e.stopPropagation(); onClose?.(); }
            if (e.key === 'Tab') {
                const list = focusables();
                if (!list.length) return;
                const [f, l] = [list[0], list[list.length - 1]];
                if (e.shiftKey && document.activeElement === f) { e.preventDefault(); l.focus(); }
                else if (!e.shiftKey && document.activeElement === l) { e.preventDefault(); f.focus(); }
            }
        };
        document.addEventListener('keydown', onKey);
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.removeEventListener('keydown', onKey);
            document.body.style.overflow = prevOverflow;
            lastFocus.current?.focus?.();
        };
    }, [open]);

    if (!open) return null;
    const width = { sm: 'max-w-sm', md: 'max-w-md', lg: 'max-w-2xl' }[size];

    return ReactDOM.createPortal(
        <div className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center sm:p-4">
            <div className="absolute inset-0 bg-black/50 animate-fade-in" onClick={dismissible ? onClose : undefined} />
            <div
                ref={panelRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="modal-title"
                tabIndex={-1}
                className={`relative w-full ${width} bg-surface border border-line shadow-pop rounded-t-2xl sm:rounded-2xl animate-slide-up max-h-[90vh] flex flex-col`}
            >
                <div className="flex items-start justify-between gap-4 px-5 pt-5">
                    <div>
                        <h2 id="modal-title" className="text-lg font-semibold text-fg">{title}</h2>
                        {description && <p className="text-sm text-muted mt-1">{description}</p>}
                    </div>
                    {dismissible && (
                        <button onClick={onClose} className="text-muted hover:text-fg p-1 -m-1 rounded-md" aria-label="Close">
                            <Icons.X size={18} />
                        </button>
                    )}
                </div>
                <div className="px-5 py-4 overflow-y-auto">{children}</div>
                {footer && <div className="px-5 pb-5 pt-1 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">{footer}</div>}
            </div>
        </div>,
        document.body
    );
};

// const [confirm, confirmDialog] = useConfirm(); ... if (await confirm({ title, message, danger: true })) {...}
export const useConfirm = () => {
    const [state, setState] = useState(null);
    const confirm = useCallback((opts) => new Promise(resolve => setState({ ...opts, resolve })), []);
    const close = (result) => { state?.resolve(result); setState(null); };
    const dialog = (
        <Modal
            open={!!state}
            onClose={() => close(false)}
            title={state?.title}
            size="sm"
            footer={<>
                <Button variant="secondary" onClick={() => close(false)}>{state?.cancelText || 'Cancel'}</Button>
                <Button variant={state?.danger ? 'danger' : 'primary'} onClick={() => close(true)} data-autofocus>{state?.confirmText || 'Confirm'}</Button>
            </>}
        >
            <p className="text-sm text-muted whitespace-pre-wrap">{state?.message}</p>
        </Modal>
    );
    return [confirm, dialog];
};

export default Modal;
