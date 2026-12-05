const App = () => {
    const [session, setSession] = useState(null);
    const [profile, setProfile] = useState(null);
    const [semesters, setSemesters] = useState([]);
    // Two gates: auth state is known, and (if signed in) the first data load has finished.
    const [authReady, setAuthReady] = useState(false);
    const [dataLoaded, setDataLoaded] = useState(false);
    const [loadError, setLoadError] = useState(null);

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
                    if (newSession) {
                        loadData();
                    }
                });
            }
        };

        document.addEventListener("visibilitychange", handleVisibilityChange);
        return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
    }, [session]);

    const loading = !authReady || (session && !dataLoaded);

    if (loading) return <div className="min-h-screen flex items-center justify-center text-neonEmerald animate-pulse font-bold text-xl">Loading System...</div>;

    if (!session) return <Auth />;

    return (
        <DataContext.Provider value={{ semesters, loadData, profile, session }}>
            <BrowserRouter>
                <Layout>
                    {loadError && (
                        <div className="max-w-4xl mx-auto mb-6 p-3 bg-red-900/50 border border-red-500 rounded text-red-200 text-sm flex justify-between items-center">
                            <span>Could not load your data: {loadError}</span>
                            <button onClick={loadData} className="ml-4 underline hover:text-white">Retry</button>
                        </div>
                    )}
                    <Routes>
                        <Route path="/" element={<Home />} />
                        <Route path="/semester/:id" element={<SemesterView />} />
                        <Route path="/course/:id" element={<CourseView />} />
                        <Route path="*" element={<div className="p-8 text-center text-gray-500">404 - Not Found</div>} />
                    </Routes>
                </Layout>
            </BrowserRouter>
        </DataContext.Provider>
    );
};

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);
