import { useContext } from 'react';
import { DataContext } from '../context';
import { supabase } from '../api';
import ImportWizard from '../components/ImportWizard';
import ThemeToggle from '../components/ThemeToggle';
import { Footer } from '../components/layout/AppShell';
import Icons from '../components/Icons';

// Full-page first-run flow, shown instead of the dashboard while the user has no semesters.
const Welcome = () => {
    const { profile, session } = useContext(DataContext);
    const name = profile?.username || (session?.user?.email || '').split('@')[0];
    return (
        <div className="min-h-screen">
            <header className="h-16 flex items-center justify-between px-4 sm:px-8 border-b border-line bg-surface">
                <div className="flex items-center gap-2">
                    <span className="h-8 w-8 rounded-lg bg-accent text-accent-fg flex items-center justify-center font-bold text-sm">GV</span>
                    <span className="font-semibold tracking-tight">GradeVault</span>
                </div>
                <div className="flex items-center gap-2">
                    <ThemeToggle showLabels={false} />
                    <button onClick={() => supabase.auth.signOut()} aria-label="Log out" className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-sm text-muted hover:text-fg hover:bg-surface-2">
                        <Icons.Logout size={16} /> <span className="hidden sm:inline">Log out</span>
                    </button>
                </div>
            </header>
            <main id="main" className="max-w-4xl mx-auto px-4 sm:px-8 py-8 sm:py-12">
                <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">Welcome{name ? `, ${name}` : ''}</h1>
                <p className="text-muted mt-2 mb-8">Let's set up your semesters. It takes about a minute.</p>
                <ImportWizard mode="welcome" />
                <Footer />
            </main>
        </div>
    );
};

export default Welcome;
