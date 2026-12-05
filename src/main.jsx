import { useState, useEffect, useRef } from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import './index.css';
import { supabase, api } from './api';
import { DataContext } from './context';
import { ThemeProvider } from './theme';
import { ToastProvider } from './components/ui/Toast';
import { Skeleton } from './components/ui/Misc';
import AppShell from './components/layout/AppShell';
import Dashboard from './pages/Dashboard';
import Semesters from './pages/Semesters';
import SemesterView from './pages/SemesterView';
import CourseView from './pages/CourseView';
import ImportPage from './pages/ImportPage';
import Settings from './pages/Settings';
import NotFound from './pages/NotFound';
import Auth from './pages/Auth';

// Skip the refetch on tab focus if data was loaded more recently than this.
const VISIBILITY_REFETCH_MIN_MS = 60 * 1000;

const LoadingScreen = () => (
    <div className="min-h-screen md:pl-64" aria-busy="true" aria-label="Loading">
        <div className="hidden md:block fixed inset-y-0 left-0 w-64 border-r border-line bg-surface p-5 space-y-3">
            <Skeleton className="h-8 w-32" />
            <Skeleton className="h-6 w-40 mt-6" />
            <Skeleton className="h-6 w-36" />
            <Skeleton className="h-6 w-28" />
        </div>
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-8 space-y-6">
            <Skeleton className="h-9 w-56" />
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[0, 1, 2, 3].map(i => <Skeleton key={i} className="h-24" />)}
            </div>
            <Skeleton className="h-72" />
        </div>
    </div>
);

const App = () => {
    const [session, setSession] = useState(null);
    const [profile, setProfile] = useState(null);
    const [semesters, setSemesters] = useState([]);
    // Two gates: auth state is known, and (if signed in) the first data load has finished.
    const [authReady, setAuthReady] = useState(false);
    const [dataLoaded, setDataLoaded] = useState(false);
    const [loadError, setLoadError] = useState(null);
    const lastLoadRef = useRef(0);

    useEffect(() => {
        supabase.auth.getSession().then(({ data: { session } }) => {
            setSession(session);
            setAuthReady(true);
        });
        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            setSession(session);
        });
        return () => subscription.unsubscribe();
    }, []);

    const loadData = async () => {
        if (!session) return;
        try {
            const res = await api.getSemesters();
            setSemesters(res.data || []);
            setLoadError(null);
            lastLoadRef.current = Date.now();
        } catch (err) {
            console.error(err);
            setLoadError(err.message || 'Failed to load your data.');
        } finally {
            setDataLoaded(true);
        }
    };

    const userId = session?.user?.id;
    useEffect(() => {
        if (userId) {
            setDataLoaded(false);
            supabase.from('profiles').select('username').eq('id', userId).maybeSingle().then(({ data, error }) => {
                if (error) console.error(error);
                setProfile(data || null);
            });
            loadData();
        } else {
            setProfile(null);
            setSemesters([]);
            setDataLoaded(false);
            setLoadError(null);
        }
    }, [userId]);

    useEffect(() => {
        const handleVisibilityChange = () => {
            if (document.visibilityState === 'visible') {
                supabase.auth.getSession().then(({ data: { session: newSession } }) => {
                    setSession(newSession);
                    if (newSession && Date.now() - lastLoadRef.current >= VISIBILITY_REFETCH_MIN_MS) {
                        loadData();
                    }
                });
            }
        };
        document.addEventListener('visibilitychange', handleVisibilityChange);
        return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
    }, [session]);

    const loading = !authReady || (session && !dataLoaded);
    if (loading) return <LoadingScreen />;
    if (!session) return <Auth />;

    return (
        <DataContext.Provider value={{ semesters, loadData, updateSemesters: setSemesters, profile, setProfile, session, loadError }}>
            <BrowserRouter>
                <Routes>
                    <Route path="/" element={<Dashboard />} />
                    <Route element={<AppShell />}>
                        <Route path="/semesters" element={<Semesters />} />
                        <Route path="/semester/:id" element={<SemesterView />} />
                        <Route path="/course/:id" element={<CourseView />} />
                        <Route path="/import" element={<ImportPage />} />
                        <Route path="/settings" element={<Settings />} />
                        <Route path="*" element={<NotFound />} />
                    </Route>
                </Routes>
            </BrowserRouter>
        </DataContext.Provider>
    );
};

ReactDOM.createRoot(document.getElementById('root')).render(
    <ThemeProvider>
        <ToastProvider>
            <App />
        </ToastProvider>
    </ThemeProvider>
);
