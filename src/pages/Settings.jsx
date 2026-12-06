import { useContext, useState } from 'react';
import { Link } from 'react-router-dom';
import { DataContext } from '../context';
import { api, supabase } from '../api';
import { normalizeUsername, validateUsername } from '../username';
import ThemeToggle from '../components/ThemeToggle';
import Button from '../components/ui/Button';
import Card, { CardHeader } from '../components/ui/Card';
import { Field, Input } from '../components/ui/Field';
import { useConfirm } from '../components/ui/Modal';
import { useToast } from '../components/ui/Toast';
import { PageHeader } from '../components/ui/Misc';
import Icons from '../components/Icons';

const Row = ({ title, description, children }) => (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-4 first:pt-0 last:pb-0">
        <div className="min-w-0">
            <div className="text-sm font-medium">{title}</div>
            {description && <div className="text-sm text-muted mt-0.5">{description}</div>}
        </div>
        <div className="shrink-0">{children}</div>
    </div>
);

const Settings = () => {
    const { profile, setProfile, session, semesters } = useContext(DataContext);
    const toast = useToast();
    const [confirm, confirmDialog] = useConfirm();
    const [pw, setPw] = useState({ next: '', again: '' });
    const [pwError, setPwError] = useState(null);
    const [savingPw, setSavingPw] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const username = profile?.username || (session?.user?.email || '').split('@')[0];
    const [editingName, setEditingName] = useState(false);
    const [nameForm, setNameForm] = useState('');
    const [nameError, setNameError] = useState(null);
    const [savingName, setSavingName] = useState(false);

    const openNameEdit = () => {
        setNameForm(username);
        setNameError(null);
        setEditingName(true);
    };

    const changeUsername = async (e) => {
        e.preventDefault();
        const clean = normalizeUsername(nameForm);
        const invalid = validateUsername(clean);
        if (invalid) { setNameError(invalid); return; }
        if (clean === username) { setEditingName(false); return; }
        setSavingName(true);
        setNameError(null);
        try {
            const saved = (await api.changeUsername(clean)) || clean;
            // The login email changed server-side; refresh the token so the session matches.
            const { error: refreshError } = await supabase.auth.refreshSession();
            if (refreshError) console.error(refreshError);
            setProfile(prev => ({ ...(prev || {}), username: saved }));
            setEditingName(false);
            toast.success(`Username changed. Log in with "${saved}" next time.`);
        } catch (err) {
            setNameError(err.message || 'Could not change username.');
        } finally {
            setSavingName(false);
        }
    };

    const changePassword = async (e) => {
        e.preventDefault();
        setPwError(null);
        if (pw.next.length < 6) { setPwError('Use at least 6 characters.'); return; }
        if (pw.next !== pw.again) { setPwError('Passwords do not match.'); return; }
        setSavingPw(true);
        const { error } = await supabase.auth.updateUser({ password: pw.next });
        setSavingPw(false);
        if (error) { setPwError('Could not update password: ' + error.message); return; }
        setPw({ next: '', again: '' });
        toast.success('Password updated');
    };

    const exportStructure = () => {
        const data = {
            template_name: 'My Structure',
            semesters: semesters.map(s => ({
                name: s.name,
                courses: s.courses.map(c => ({ course_name: c.course_name, course_code: c.course_code, credits: c.credits }))
            }))
        };
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'gradevault_template.json';
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    };

    const deleteAccount = async () => {
        const ok = await confirm({
            title: 'Delete your account?',
            message: 'Your account and all semesters, courses and assessments will be permanently deleted. This cannot be undone.',
            confirmText: 'Delete everything',
            danger: true
        });
        if (!ok) return;
        setDeleting(true);
        // Deletes the auth user server-side; profile, semesters, courses and assessments cascade.
        const { error } = await supabase.rpc('delete_my_account');
        if (error) {
            setDeleting(false);
            toast.error('Could not delete your account: ' + error.message);
            return;
        }
        await supabase.auth.signOut();
    };

    return (
        <>
            <PageHeader breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Settings' }]} title="Settings" />
            <div className="space-y-6 max-w-3xl">
                <Card>
                    <CardHeader title="Account" />
                    <div className="divide-y divide-line">
                        {editingName ? (
                            <form onSubmit={changeUsername} className="py-4 first:pt-0 space-y-3">
                                <Field
                                    label="New username"
                                    error={nameError}
                                    hint={<>Your login name changes too: next time log in with <span className="text-fg font-medium">{normalizeUsername(nameForm) || '...'}</span></>}
                                >
                                    {(p) => <Input {...p} autoFocus autoComplete="username" value={nameForm} onChange={e => { setNameForm(e.target.value); setNameError(null); }} />}
                                </Field>
                                <div className="flex justify-end gap-2">
                                    <Button variant="secondary" size="sm" onClick={() => setEditingName(false)} disabled={savingName}>Cancel</Button>
                                    <Button type="submit" size="sm" loading={savingName}>Save username</Button>
                                </div>
                            </form>
                        ) : (
                            <Row title="Username" description={<>Signed in as <span className="text-fg font-medium">{username}</span>. This is also your login name.</>}>
                                <Button variant="secondary" size="sm" onClick={openNameEdit}>Change</Button>
                            </Row>
                        )}
                        <Row title="Log out" description="Sign out on this device.">
                            <Button variant="secondary" size="sm" onClick={() => supabase.auth.signOut()}><Icons.Logout size={16} /> Log out</Button>
                        </Row>
                    </div>
                </Card>

                <Card>
                    <CardHeader title="Password" description="At least 6 characters." />
                    <form onSubmit={changePassword} className="grid sm:grid-cols-2 gap-3 items-start">
                        <Field label="New password">
                            {(p) => <Input {...p} type="password" autoComplete="new-password" value={pw.next} onChange={e => setPw({ ...pw, next: e.target.value })} />}
                        </Field>
                        <Field label="Confirm password">
                            {(p) => <Input {...p} type="password" autoComplete="new-password" value={pw.again} onChange={e => setPw({ ...pw, again: e.target.value })} />}
                        </Field>
                        <div className="sm:col-span-2 flex items-center justify-between gap-3">
                            <p role="alert" className="text-sm text-danger">{pwError}</p>
                            <Button type="submit" loading={savingPw} disabled={!pw.next}>Update password</Button>
                        </div>
                    </form>
                </Card>

                <Card>
                    <CardHeader title="Appearance" />
                    <Row title="Theme" description="System follows your device setting."><ThemeToggle /></Row>
                </Card>

                <Card>
                    <CardHeader title="Data" />
                    <div className="divide-y divide-line">
                        <Row title="Import a template" description="Load semesters and courses from an IIIT template or a JSON file.">
                            <Link to="/import" className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-line bg-surface text-sm font-medium hover:bg-surface-2"><Icons.Upload size={16} /> Import</Link>
                        </Row>
                        <Row title="Export my structure" description="Download your semesters and courses (no marks) as a template to share.">
                            <Button variant="secondary" size="sm" onClick={exportStructure} disabled={!semesters.length}><Icons.Download size={16} /> Export</Button>
                        </Row>
                    </div>
                </Card>

                <Card className="border-danger/40">
                    <CardHeader title={<span className="text-danger">Danger zone</span>} />
                    <Row title="Delete account" description="Permanently delete your account and all your data.">
                        <Button variant="danger" size="sm" onClick={deleteAccount} loading={deleting}><Icons.Trash size={16} /> Delete account</Button>
                    </Row>
                </Card>
            </div>
            {confirmDialog}
        </>
    );
};

export default Settings;
