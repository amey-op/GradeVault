import { useState } from 'react';
import { supabase } from '../api';
import Button from '../components/ui/Button';
import { Field, Input } from '../components/ui/Field';
import ThemeToggle from '../components/ThemeToggle';
import { cx } from '../components/ui/cx';

const USERNAME_PATTERN = /^[a-z0-9_.]{3,30}$/;

const Auth = () => {
    const [isLogin, setIsLogin] = useState(true);
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState(null);
    const [notice, setNotice] = useState(null);
    const [loading, setLoading] = useState(false);

    const switchMode = (login) => { setIsLogin(login); setError(null); setNotice(null); };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        setNotice(null);
        setLoading(true);
        try {
            const normalized = username.toLowerCase().trim();
            const fakeEmail = `${normalized}@gradevault.internal`;
            if (isLogin) {
                const { error } = await supabase.auth.signInWithPassword({ email: fakeEmail, password });
                if (error) throw error;
            } else {
                if (!USERNAME_PATTERN.test(normalized)) {
                    throw new Error('Username must be 3-30 characters long and use only letters, numbers, "_" or ".".');
                }
                const { data, error } = await supabase.auth.signUp({ email: fakeEmail, password });
                if (error) {
                    if (error.message.includes('User already registered')) {
                        throw new Error('Username already taken, please choose another.');
                    }
                    throw error;
                }
                if (data?.user) {
                    const { error: profileError } = await supabase.from('profiles').insert({ id: data.user.id, username: normalized });
                    // A duplicate means the profile row already exists (e.g. created by a DB trigger).
                    if (profileError && profileError.code !== '23505') console.error(profileError);
                    // With a session the app switches to the dashboard on its own.
                    if (data.session) return;
                    setIsLogin(true);
                    setNotice('Account created. You can now log in.');
                }
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex flex-col">
            <div className="flex justify-end p-4"><ThemeToggle showLabels={false} /></div>
            <div className="flex-1 flex items-center justify-center px-4 pb-16">
                <div className="w-full max-w-sm">
                    <div className="flex flex-col items-center text-center mb-8">
                        <span className="h-11 w-11 rounded-xl bg-accent text-accent-fg flex items-center justify-center font-bold">GV</span>
                        <h1 className="mt-4 text-2xl font-semibold tracking-tight">GradeVault</h1>
                        <p className="text-sm text-muted mt-1">{isLogin ? 'Log in with your username.' : 'Create an account with a username and password.'}</p>
                    </div>
                    <div className="bg-surface border border-line rounded-card shadow-card p-6">
                        <div role="tablist" aria-label="Account" className="grid grid-cols-2 p-1 rounded-lg bg-surface-2 border border-line">
                            {[['Log in', true], ['Sign up', false]].map(([label, login]) => (
                                <button key={label} role="tab" aria-selected={isLogin === login} onClick={() => switchMode(login)}
                                    className={cx('h-8 rounded-md text-sm font-medium transition-colors', isLogin === login ? 'bg-surface text-fg shadow-card' : 'text-muted hover:text-fg')}>
                                    {label}
                                </button>
                            ))}
                        </div>

                        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                            {error && <div role="alert" className="rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-fg">{error}</div>}
                            {notice && <div role="status" className="rounded-lg border border-accent/40 bg-accent/10 px-3 py-2 text-sm text-fg">{notice}</div>}
                            <Field label="Username" hint={isLogin ? null : '3-30 characters: letters, numbers, "_" or "."'}>
                                {(p) => <Input {...p} required autoComplete="username" value={username} onChange={e => setUsername(e.target.value)} />}
                            </Field>
                            <Field label="Password">
                                {(p) => <Input {...p} required type="password" minLength="6" autoComplete={isLogin ? 'current-password' : 'new-password'} value={password} onChange={e => setPassword(e.target.value)} />}
                            </Field>
                            <Button type="submit" size="lg" className="w-full" loading={loading}>{isLogin ? 'Log in' : 'Create account'}</Button>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Auth;
