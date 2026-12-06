import { useContext, useState } from 'react';
import { NavLink, Outlet, Link, useLocation } from 'react-router-dom';
import { DataContext } from '../../context';
import { findCurrentSemester } from '../../prefs';
import AddSemesterForm from '../AddSemesterForm';
import Icons from '../Icons';
import { cx } from '../ui/cx';

const navItem = ({ isActive }) => cx(
    'flex items-center gap-3 px-3 h-9 rounded-lg text-sm font-medium transition-colors',
    isActive ? 'bg-accent/10 text-accent' : 'text-muted hover:text-fg hover:bg-surface-2'
);

const Brand = () => (
    <Link to="/" className="flex items-center gap-2 rounded-md">
        <span className="h-8 w-8 rounded-lg bg-accent text-accent-fg flex items-center justify-center font-bold text-sm">GV</span>
        <span className="font-semibold text-fg tracking-tight">GradeVault</span>
    </Link>
);

const SidebarNav = () => {
    const { semesters, session } = useContext(DataContext);
    const [adding, setAdding] = useState(false);
    const current = findCurrentSemester(semesters, session?.user?.id);
    return (
        <aside className="hidden md:flex fixed inset-y-0 left-0 w-64 flex-col border-r border-line bg-surface z-30">
            <div className="h-16 flex items-center px-5 shrink-0"><Brand /></div>
            <nav className="px-3 space-y-1" aria-label="Main">
                <NavLink to="/" end className={navItem}><Icons.Home size={18} /> Dashboard</NavLink>
                <NavLink to="/import" className={navItem}><Icons.Upload size={18} /> Import</NavLink>
                <NavLink to="/settings" className={navItem}><Icons.Settings size={18} /> Settings</NavLink>
            </nav>
            <div className="mt-6 px-5 flex items-center justify-between">
                <NavLink to="/semesters" className="text-xs font-semibold uppercase tracking-wider text-muted hover:text-fg rounded">Semesters</NavLink>
                <button onClick={() => setAdding(a => !a)} className="text-muted hover:text-fg p-1 rounded-md" aria-label={adding ? 'Cancel adding semester' : 'Add semester'}>
                    {adding ? <Icons.X size={16} /> : <Icons.Plus size={16} />}
                </button>
            </div>
            {adding && <div className="px-3 mt-2"><AddSemesterForm compact onDone={() => setAdding(false)} /></div>}
            <nav className="flex-1 overflow-y-auto px-3 mt-2 pb-4 space-y-0.5" aria-label="Semesters">
                {semesters.map(s => (
                    <NavLink key={s.id} to={`/semester/${s.id}`} className={navItem} title={s.name}>
                        <span className={cx('h-1.5 w-1.5 rounded-full shrink-0', current?.id === s.id ? 'bg-accent' : 'bg-line')} />
                        <span className="truncate">{s.name}</span>
                        {current?.id === s.id && <span className="ml-auto text-[10px] uppercase tracking-wide text-accent">Now</span>}
                    </NavLink>
                ))}
                {semesters.length === 0 && <p className="px-3 text-sm text-muted">No semesters yet.</p>}
            </nav>
        </aside>
    );
};

const tabItem = ({ isActive }) => cx(
    'flex-1 flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium h-full',
    isActive ? 'text-accent' : 'text-muted'
);

const BottomTabs = () => {
    const location = useLocation();
    const onSemesters = location.pathname.startsWith('/semester') || location.pathname.startsWith('/course');
    return (
        <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 h-16 border-t border-line bg-surface/95 backdrop-blur flex pb-[env(safe-area-inset-bottom)]" aria-label="Main">
            <NavLink to="/" end className={tabItem}><Icons.Home size={20} /> Dashboard</NavLink>
            <NavLink to="/semesters" className={() => tabItem({ isActive: onSemesters })}><Icons.Layers size={20} /> Semesters</NavLink>
            <NavLink to="/import" className={tabItem}><Icons.Upload size={20} /> Import</NavLink>
            <NavLink to="/settings" className={tabItem}><Icons.Settings size={20} /> Settings</NavLink>
        </nav>
    );
};

export const Footer = () => (
    <footer className="mt-16 pt-6 border-t border-line flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-muted">
        <div>Made by <span className="text-fg font-medium">Amey Patel</span></div>
        <div className="flex items-center gap-4">
            <a href="https://github.com/amey-op" target="_blank" rel="noopener noreferrer" className="hover:text-fg rounded" aria-label="GitHub">
                <Icons.Github size={18} />
            </a>
            <a href="https://www.linkedin.com/in/amey-patel-22b991374" target="_blank" rel="noopener noreferrer" className="hover:text-fg rounded" aria-label="LinkedIn">
                <Icons.Linkedin size={18} />
            </a>
        </div>
    </footer>
);

const AppShell = ({ children }) => (
    <div className="min-h-screen">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] bg-surface px-3 py-2 rounded-lg border border-line">Skip to content</a>
        <SidebarNav />
        <header className="md:hidden sticky top-0 z-30 h-14 flex items-center px-4 border-b border-line bg-surface/95 backdrop-blur">
            <Brand />
        </header>
        <main id="main" className="md:pl-64">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-24 md:pb-8">
                {children || <Outlet />}
                <Footer />
            </div>
        </main>
        <BottomTabs />
    </div>
);

export default AppShell;
