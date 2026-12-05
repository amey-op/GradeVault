import { useContext, useEffect, useMemo, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { DataContext } from '../context';
import { api } from '../api';
import { getSemesterMetrics, getCourseMetrics } from '../utils';
import { patchSemester, removeSemester, addCourse, patchCourse } from '../state';
import { findCurrentSemester, setCurrentSemesterName } from '../prefs';
import GradeSelect from '../components/GradeSelect';
import NotFound from './NotFound';
import Button from '../components/ui/Button';
import Card, { CardHeader } from '../components/ui/Card';
import Modal, { useConfirm } from '../components/ui/Modal';
import { Field, Input } from '../components/ui/Field';
import { useToast } from '../components/ui/Toast';
import { Stat, EmptyState, PageHeader, GradePill, Badge } from '../components/ui/Misc';
import Icons from '../components/Icons';

const emptyCourse = { course_name: '', course_code: '', credits: '', grade: '' };

const QuickGradeEntry = ({ sem }) => {
    const { updateSemesters, loadData } = useContext(DataContext);
    const toast = useToast();
    const original = useMemo(() => Object.fromEntries(sem.courses.map(c => [c.id, c.grade || null])), [sem]);
    const [grades, setGrades] = useState(original);
    const [saving, setSaving] = useState(false);
    useEffect(() => setGrades(original), [original]);
    const changed = sem.courses.filter(c => (grades[c.id] || null) !== original[c.id]);

    const save = async () => {
        setSaving(true);
        let failed = 0;
        for (const c of changed) {
            try {
                const res = await api.updateCourse(c.id, { ...c, grade: grades[c.id] || null });
                const row = res.data && res.data[0];
                if (row) updateSemesters(prev => patchCourse(prev, row.id, row));
            } catch (err) {
                failed += 1;
                console.error(err);
            }
        }
        setSaving(false);
        if (failed) { toast.error(`${failed} grade${failed > 1 ? 's' : ''} could not be saved.`); loadData(); }
        else toast.success(`Saved ${changed.length} grade${changed.length > 1 ? 's' : ''}.`);
    };

    if (sem.courses.length === 0) return null;
    return (
        <Card padded={false}>
            <div className="p-5 pb-3">
                <CardHeader className="mb-0" title="Quick grade entry" description="Set grades for the whole semester, then save once."
                    action={<Button size="sm" onClick={save} disabled={!changed.length} loading={saving}>Save{changed.length ? ` ${changed.length}` : ''}</Button>} />
            </div>
            <div className="overflow-x-auto">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="text-left text-muted border-y border-line bg-surface-2/60">
                            <th scope="col" className="px-5 py-2 font-medium">Course</th>
                            <th scope="col" className="px-3 py-2 font-medium text-right w-20">Credits</th>
                            <th scope="col" className="px-5 py-2 font-medium w-36">Grade</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                        {sem.courses.map(c => (
                            <tr key={c.id}>
                                <td className="px-5 py-2">
                                    <div className="font-medium truncate max-w-[14rem] sm:max-w-none">{c.course_name}</div>
                                    <div className="text-xs text-muted">{c.course_code}</div>
                                </td>
                                <td className="px-3 py-2 text-right tabular-nums text-muted">{c.credits}</td>
                                <td className="px-5 py-2">
                                    <GradeSelect value={grades[c.id]} onChange={g => setGrades(x => ({ ...x, [c.id]: g }))} emptyLabel="—" showPoints className="h-9"
                                        aria-label={`Grade for ${c.course_name}`} />
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </Card>
    );
};

const SemesterView = () => {
    const { id } = useParams();
    const { semesters, loadData, updateSemesters, session } = useContext(DataContext);
    const navigate = useNavigate();
    const toast = useToast();
    const [confirm, confirmDialog] = useConfirm();
    const userId = session?.user?.id;

    const sem = semesters.find(s => s.id == id);
    const [nameForm, setNameForm] = useState('');
    const [showAdd, setShowAdd] = useState(false);
    const [newCourse, setNewCourse] = useState(emptyCourse);
    const [addError, setAddError] = useState(null);
    const [adding, setAdding] = useState(false);
    const [, force] = useState(0);

    useEffect(() => { if (sem) setNameForm(sem.name); }, [sem]);

    if (!sem) return <NotFound title="Semester not found" description="This semester doesn't exist or was deleted." />;

    const { sgpa, totalCredits } = getSemesterMetrics(sem.courses);
    const allCredits = sem.courses.reduce((n, c) => n + (Number(c.credits) || 0), 0);
    const isCurrent = findCurrentSemester(semesters, userId)?.id === sem.id;

    const saveName = async () => {
        const name = nameForm.trim();
        if (!name) { setNameForm(sem.name); return; }
        if (name === sem.name) return;
        try {
            const res = await api.updateSemester(sem.id, { name });
            const row = res.data && res.data[0];
            if (row) updateSemesters(prev => patchSemester(prev, sem.id, row));
            else await loadData();
            if (isCurrent) setCurrentSemesterName(userId, name);
            toast.success('Semester renamed');
        } catch (err) {
            setNameForm(sem.name);
            toast.error('Could not rename semester: ' + err.message);
        }
    };

    const submitCourse = async (e) => {
        e.preventDefault();
        const credits = parseFloat(newCourse.credits);
        if (!newCourse.course_name.trim() || !newCourse.course_code.trim()) { setAddError('Course name and code are required.'); return; }
        if (newCourse.credits === '' || isNaN(credits) || credits < 0) { setAddError('Credits must be a number of 0 or more.'); return; }
        setAdding(true);
        setAddError(null);
        try {
            const res = await api.createCourse(sem.id, {
                course_name: newCourse.course_name.trim(),
                course_code: newCourse.course_code.trim(),
                credits,
                grade: newCourse.grade || null
            });
            const row = res.data && res.data[0];
            if (row) updateSemesters(prev => addCourse(prev, sem.id, row));
            else await loadData();
            setShowAdd(false);
            setNewCourse(emptyCourse);
            toast.success(`Added ${newCourse.course_name.trim()}`);
        } catch (err) {
            setAddError('Could not add course: ' + err.message);
        } finally {
            setAdding(false);
        }
    };

    const deleteSem = async () => {
        const ok = await confirm({ title: 'Delete semester?', message: `${sem.name} and all its courses and assessments will be deleted. This can't be undone.`, confirmText: 'Delete semester', danger: true });
        if (!ok) return;
        try {
            await api.deleteSemester(sem.id);
        } catch (err) {
            toast.error('Could not delete semester: ' + err.message);
            return;
        }
        const semId = sem.id;
        navigate('/semesters');
        updateSemesters(prev => removeSemester(prev, semId));
        toast.success('Semester deleted');
    };

    const toggleCurrent = () => {
        setCurrentSemesterName(userId, isCurrent ? null : sem.name);
        force(x => x + 1);
    };

    return (
        <>
            <PageHeader
                breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Semesters', to: '/semesters' }, { label: sem.name }]}
                actions={<>
                    <Button onClick={() => { setAddError(null); setShowAdd(true); }}><Icons.Plus size={16} /> Add course</Button>
                    <Button variant="secondary" onClick={toggleCurrent}>{isCurrent ? 'Unmark current' : 'Mark as current'}</Button>
                    <Button variant="danger-ghost" onClick={deleteSem} aria-label="Delete semester"><Icons.Trash size={16} /> <span className="sm:hidden lg:inline">Delete</span></Button>
                </>}
            >
                <div className="flex items-center gap-2">
                    <label htmlFor="semester-name" className="sr-only">Semester name</label>
                    <input id="semester-name" value={nameForm} onChange={e => setNameForm(e.target.value)} onBlur={saveName}
                        onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }}
                        className="text-2xl sm:text-3xl font-semibold tracking-tight bg-transparent rounded-lg px-1 -mx-1 w-full max-w-xl border border-transparent hover:border-line focus:border-accent focus:outline-none" />
                    {isCurrent && <Badge tone="accent">Now</Badge>}
                </div>
            </PageHeader>

            <div className="grid grid-cols-3 gap-3 sm:gap-4 mb-6">
                <Stat label="SGPA" value={totalCredits > 0 ? sgpa : '—'} tone="accent" />
                <Stat label="Courses" value={sem.courses.length} />
                <Stat label="Credits" value={allCredits} sub={`${totalCredits} graded`} />
            </div>

            {sem.courses.length === 0 ? (
                <EmptyState title="No courses yet" description="Add the courses you're taking this semester."
                    action={<Button onClick={() => setShowAdd(true)}><Icons.Plus size={16} /> Add course</Button>} />
            ) : (
                <div className="space-y-6">
                    <div className="grid sm:grid-cols-2 gap-3">
                        {sem.courses.map(course => {
                            const { gained, totalWeightage } = getCourseMetrics(course.assessments);
                            const pct = Math.min(totalWeightage, 100);
                            return (
                                <Link key={course.id} to={`/course/${course.id}`} className="block bg-surface border border-line rounded-card p-4 shadow-card hover:border-accent transition-colors">
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0">
                                            <div className="text-xs font-medium text-muted tracking-wide">{course.course_code} · {course.credits} cr</div>
                                            <h3 className="font-medium mt-0.5 leading-snug">{course.course_name}</h3>
                                        </div>
                                        <GradePill grade={course.grade} />
                                    </div>
                                    <div className="mt-4 flex justify-between text-xs text-muted">
                                        <span>Weightage evaluated: <span className="text-fg font-medium tabular-nums">{totalWeightage}%</span></span>
                                        <span>Gained <span className="text-fg font-medium tabular-nums">{gained.toFixed(1)}</span></span>
                                    </div>
                                    <div className="mt-2 h-1.5 rounded-full bg-surface-2 overflow-hidden" role="progressbar" aria-label="Weightage evaluated" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                                        <div className="h-full bg-accent" style={{ width: `${pct}%` }} />
                                    </div>
                                </Link>
                            );
                        })}
                    </div>
                    <QuickGradeEntry sem={sem} />
                </div>
            )}

            <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Add course" description={`To ${sem.name}`}
                footer={<>
                    <Button variant="secondary" onClick={() => setShowAdd(false)}>Cancel</Button>
                    <Button type="submit" form="add-course-form" loading={adding}>Add course</Button>
                </>}>
                <form id="add-course-form" onSubmit={submitCourse} className="space-y-4">
                    {addError && <p role="alert" className="text-sm text-danger">{addError}</p>}
                    <div className="grid grid-cols-3 gap-3">
                        <Field label="Code" className="col-span-1">
                            {(p) => <Input {...p} required placeholder="CS1.301" value={newCourse.course_code} onChange={e => setNewCourse({ ...newCourse, course_code: e.target.value })} data-autofocus />}
                        </Field>
                        <Field label="Name" className="col-span-2">
                            {(p) => <Input {...p} required placeholder="Algorithm Analysis" value={newCourse.course_name} onChange={e => setNewCourse({ ...newCourse, course_name: e.target.value })} />}
                        </Field>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <Field label="Credits">
                            {(p) => <Input {...p} required type="number" inputMode="decimal" min="0" max="10" step="0.5" value={newCourse.credits} onChange={e => setNewCourse({ ...newCourse, credits: e.target.value })} />}
                        </Field>
                        <Field label="Grade (optional)">
                            {(p) => <GradeSelect {...p} value={newCourse.grade} onChange={g => setNewCourse({ ...newCourse, grade: g || '' })} showPoints />}
                        </Field>
                    </div>
                </form>
            </Modal>
            {confirmDialog}
        </>
    );
};

export default SemesterView;
