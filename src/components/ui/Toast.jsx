import { createContext, useCallback, useContext, useState } from 'react';
import ReactDOM from 'react-dom';
import Icons from '../Icons';
import { cx } from './cx';

const ToastContext = createContext(null);
let nextId = 1;

const styles = {
    success: { icon: Icons.Check, tone: 'text-success' },
    error: { icon: Icons.Alert, tone: 'text-danger' },
    info: { icon: Icons.Info, tone: 'text-accent' }
};

export const ToastProvider = ({ children }) => {
    const [toasts, setToasts] = useState([]);
    const dismiss = useCallback((id) => setToasts(list => list.filter(t => t.id !== id)), []);
    const push = useCallback((type, message, ms) => {
        const id = nextId++;
        setToasts(list => [...list.slice(-3), { id, type, message }]);
        setTimeout(() => dismiss(id), ms ?? (type === 'error' ? 7000 : 3500));
    }, [dismiss]);
    const api = {
        success: (m, ms) => push('success', m, ms),
        error: (m, ms) => push('error', m, ms),
        info: (m, ms) => push('info', m, ms)
    };
    return (
        <ToastContext.Provider value={api}>
            {children}
            {ReactDOM.createPortal(
                <div className="fixed z-[90] inset-x-0 bottom-20 md:bottom-6 flex flex-col items-center gap-2 px-4 pointer-events-none" aria-live="polite" role="status">
                    {toasts.map(t => {
                        const { icon: Icon, tone } = styles[t.type];
                        return (
                            <div key={t.id} className="pointer-events-auto w-full max-w-sm flex items-start gap-3 bg-surface border border-line shadow-pop rounded-xl px-4 py-3 animate-slide-up">
                                <span className={cx('mt-0.5 shrink-0', tone)}><Icon size={18} /></span>
                                <p className="text-sm text-fg flex-1">{t.message}</p>
                                <button onClick={() => dismiss(t.id)} className="text-muted hover:text-fg shrink-0" aria-label="Dismiss"><Icons.X size={16} /></button>
                            </div>
                        );
                    })}
                </div>,
                document.body
            )}
        </ToastContext.Provider>
    );
};

export const useToast = () => useContext(ToastContext);
