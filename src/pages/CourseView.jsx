import { useContext, useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { DataContext } from '../context';
import { api } from '../api';
import { useTheme, cssVar } from '../theme';
import { getCourseMetrics, weightageLeft } from '../utils';
import { patchCourse, removeCourse, addAssessment, patchAssessment, removeAssessment } from '../state';
import Graph from '../components/Graph';
import GradeSelect from '../components/GradeSelect';
import NotFound from './NotFound';
import Button from '../components/ui/Button';
import Card, { CardHeader } from '../components/ui/Card';
import Modal, { useConfirm } from '../components/ui/Modal';
import { Field, Input } from '../components/ui/Field';
import { useToast } from '../components/ui/Toast';
import { Stat, EmptyState, PageHeader, Badge } from '../components/ui/Misc';
import Icons from '../components/Icons';
import { cx } from '../components/ui/cx';

const CATEGORIES = ['Quiz', 'Assignment', 'Lab', 'Midsem', 'Endsem', 'Project'];
const emptyForm = { category: 'Quiz', name: '', weightage: '', marks_obtained: '', max_marks: '', average_marks: '' };

const fmt = (n) => (Math.round(n * 100) / 100).toString();

const CourseView = () => {
    const { id } = useParams();
    const { semesters, loadData, updateSemesters } = useContext(DataContext);
    const { resolved } = useTheme();
    const navigate = useNavigate();
    const toast = useToast();
    const [confirm, confirmDialog] = useConfirm();

    let course = null;
    let parentSem = null;
    for (const s of semesters) {
        const c = s.courses.find(c => c.id == id);
        if (c) { course = c; parentSem = s; break; }
    }

    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [formError, setFormError] = useState(null);
    const [saving, setSaving] = useState(false);
    // A draft for a new assessment survives reloads (sessionStorage), as before.
    const [formData, setFormData] = useState(() => {
        const saved = sessionStorage.getItem(`assessment_form_${id}`);
        return saved ? JSON.parse(saved) : emptyForm;
    });
    useEffect(() => {
        if (!editingId && (formData.name || formData.weightage || formData.marks_obtained || formData.max_marks)) {
            sessionStorage.setItem(`assessment_form_${id}`, JSON.stringify(formData));
        }
    }, [formData, id, editingId]);

    const [courseForm, setCourseForm] = useState({ course_name: '', course_code: '', credits: '' });
    useEffect(() => {
        if (course) setCourseForm({ course_name: course.course_name, course_code: course.course_code, credits: course.credits });
    }, [course]);

    const revertCourseForm = () => course && setCourseForm({ course_name: course.course_name, course_code: course.course_code, credits: course.credits });

    const applyCourseRow = (res) => {
        const row = res.data && res.data[0];
        if (row) updateSemesters(prev => patchCourse(prev, row.id, row));
        else loadData();
    };

    const saveCourseFields = async () => {
        const name = (courseForm.course_name || '').trim();
        const code = (courseForm.course_code || '').trim();
        const creditsRaw = String(courseForm.credits ?? '').trim();
        const credits = parseFloat(creditsRaw);
        if (name === course.course_name && code === course.course_code && credits === course.credits) return;
        if (!name || !code || creditsRaw === '' || isNaN(credits) || credits < 0) {
            revertCourseForm();
            toast.error('Course name and code cannot be empty, and credits must be a number of 0 or more.');
            return;
        }
        try {
            const res = await api.updateCourse(course.id, { ...course, course_name: name, course_code: code, credits });
            applyCourseRow(res);
            toast.success('Course updated');
        } catch (err) {
            revertCourseForm();
            toast.error('Could not save course: ' + err.message);
        }
    };

    const setGrade = async (grade) => {
        try {
            const res = await api.updateCourse(course.id, { ...course, grade: grade || null });
            applyCourseRow(res);
            toast.success(grade ? `Grade set to ${grade}` : 'Grade cleared');
        } catch (err) {
            toast.error('Could not update grade: ' + err.message);
        }
    };

    // Hooks stay above the early return so their order is stable.
    const radarData = useMemo(() => {
        const stats = {};
        (course ? course.assessments : []).forEach(a => {
            if (!stats[a.category]) stats[a.category] = { gained: 0, total: 0 };
            stats[a.category].gained += (a.marks_obtained / a.max_marks) * a.weightage;
            stats[a.category].total += a.weightage;
        });
        const labels = Object.keys(stats);
        return {
            labels,
            datasets: [{
                label: 'Performance %',
                data: labels.map(c => (stats[c].total > 0 ? (stats[c].gained / stats[c].total) * 100 : 0)),
                backgroundColor: cssVar('accent', 0.18),
                borderColor: cssVar('accent'),
                pointBackgroundColor: cssVar('accent'),
                borderWidth: 2
            }]
        };
    }, [course, resolved]);
    const radarOptions = useMemo(() => ({
        responsive: true,
        maintainAspectRatio: false,
        scales: {
            r: {
                min: 0, max: 100,
                angleLines: { color: cssVar('line') },
                grid: { color: cssVar('line') },
                pointLabels: { color: cssVar('muted'), font: { family: 'Outfit', size: 12 } },
                ticks: { backdropColor: 'transparent', color: cssVar('muted'), stepSize: 25, font: { size: 10 } }
            }
        },
        plugins: { legend: { display: false } }
    }), [resolved]);

    if (!course) return <NotFound title="Course not found" description="This course doesn't exist or was deleted." />;

    const { gained, lost, deviation, totalWeightage } = getCourseMetrics(course.assessments);
    const left = weightageLeft(course.assessments, editingId);
    const categories = [...new Set(course.assessments.map(a => a.category))].sort();

    const openNew = () => {
        setEditingId(null);
        setFormError(null);
        setShowForm(true);
    };
    const openEdit = (a) => {
        setFormData({
            category: a.category, name: a.name,
            weightage: a.weightage ?? '', marks_obtained: a.marks_obtained ?? '',
            max_marks: a.max_marks ?? '', average_marks: a.average_marks ?? ''
        });
        setEditingId(a.id);
        setFormError(null);
        setShowForm(true);
    };
    const closeForm = () => {
        setShowForm(false);
        if (editingId) setFormData(emptyForm);
        setEditingId(null);
    };

    const handleSave = async (e) => {
        e.preventDefault();
        const weightage = parseFloat(formData.weightage);
        const maxMarks = parseFloat(formData.max_marks);
        const marksObtained = parseFloat(formData.marks_obtained);
        const hasAvg = formData.average_marks !== '' && formData.average_marks !== null && formData.average_marks !== undefined;
        const averageMarks = hasAvg ? parseFloat(formData.average_marks) : null;

        let err = null;
        if (!formData.name.trim()) err = 'Give the assessment a name.';
        else if (isNaN(weightage) || weightage <= 0) err = 'Weightage must be a number greater than 0.';
        else if (weightage > left + 1e-9) err = `Only ${fmt(left)}% weightage is left for this course.`;
        else if (isNaN(maxMarks) || maxMarks <= 0) err = 'Max marks must be a number greater than 0.';
        else if (isNaN(marksObtained) || marksObtained < 0 || marksObtained > maxMarks) err = `Marks obtained must be between 0 and ${maxMarks}.`;
        else if (hasAvg && (isNaN(averageMarks) || averageMarks < 0 || averageMarks > maxMarks)) err = `Class average must be between 0 and ${maxMarks}.`;
        if (err) { setFormError(err); return; }

        const payload = { ...formData, name: formData.name.trim(), weightage, marks_obtained: marksObtained, max_marks: maxMarks, average_marks: averageMarks };
        setSaving(true);
        let saved = null;
        try {
            const res = editingId ? await api.updateAssessment(editingId, payload) : await api.createAssessment(course.id, payload);
            saved = res.data && res.data[0];
        } catch (e2) {
            setFormError('Could not save assessment: ' + e2.message);
            setSaving(false);
            return;
        }
        setSaving(false);
        const wasEditing = editingId;
        setShowForm(false);
        setEditingId(null);
        setFormData(emptyForm);
        sessionStorage.removeItem(`assessment_form_${id}`);
        if (!saved) await loadData();
        else if (wasEditing) updateSemesters(prev => patchAssessment(prev, wasEditing, saved));
        else updateSemesters(prev => addAssessment(prev, course.id, saved));
        toast.success(wasEditing ? 'Assessment updated' : 'Assessment added');
    };

    const deleteAssessment = async (a) => {
        const ok = await confirm({ title: 'Delete assessment?', message: `"${a.name}" will be deleted.`, confirmText: 'Delete', danger: true });
        if (!ok) return;
        try {
            await api.deleteAssessment(a.id);
        } catch (err) {
            toast.error('Could not delete assessment: ' + err.message);
            return;
        }
        updateSemesters(prev => removeAssessment(prev, a.id));
        toast.success('Assessment deleted');
    };

    const deleteCourse = async () => {
        const ok = await confirm({ title: 'Delete course?', message: `${course.course_name} and all its assessments will be deleted. This can't be undone.`, confirmText: 'Delete course', danger: true });
        if (!ok) return;
        try {
            await api.deleteCourse(course.id);
        } catch (err) {
            toast.error('Could not delete course: ' + err.message);
            return;
        }
        const courseId = course.id;
        navigate(`/semester/${parentSem.id}`);
        updateSemesters(prev => removeCourse(prev, courseId));
        toast.success('Course deleted');
    };

    const inlineInput = 'bg-transparent rounded-md px-1 -mx-1 border border-transparent hover:border-line focus:border-accent focus:outline-none';

    return (
        <>
            <PageHeader
                breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: parentSem.name, to: `/semester/${parentSem.id}` }, { label: course.course_code || course.course_name }]}
                actions={<>
                    <Button onClick={openNew}><Icons.Plus size={16} /> Add assessment</Button>
                    <Button variant="danger-ghost" onClick={deleteCourse}><Icons.Trash size={16} /> Delete</Button>
                </>}
            >
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted mb-1">
                    <label className="sr-only" htmlFor="course-code">Course code</label>
                    <input id="course-code" className={cx(inlineInput, 'font-medium text-muted w-28')} value={courseForm.course_code}
                        onChange={e => setCourseForm(f => ({ ...f, course_code: e.target.value }))} onBlur={saveCourseFields} />
                    <span className="flex items-center gap-1">
                        <label className="sr-only" htmlFor="course-credits">Credits</label>
                        <input id="course-credits" type="number" min="0" max="10" step="0.5" inputMode="decimal" className={cx(inlineInput, 'w-14 text-center tabular-nums')}
                            value={courseForm.credits} onChange={e => setCourseForm(f => ({ ...f, credits: e.target.value }))} onBlur={saveCourseFields} />
                        credits
                    </span>
                </div>
                <label className="sr-only" htmlFor="course-name">Course name</label>
                <input id="course-name" className={cx(inlineInput, 'text-2xl sm:text-3xl font-semibold tracking-tight text-fg w-full max-w-2xl')}
                    value={courseForm.course_name} onChange={e => setCourseForm(f => ({ ...f, course_name: e.target.value }))} onBlur={saveCourseFields}
                    onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }} />
            </PageHeader>

            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-4 mb-6">
                <Card className="col-span-2 sm:col-span-1 flex flex-col justify-between !p-4 sm:!p-5">
                    <label htmlFor="course-grade" className="text-sm text-muted">Grade</label>
                    <GradeSelect id="course-grade" value={course.grade} onChange={setGrade} emptyLabel="Not graded" showPoints className="mt-2 text-base font-semibold" />
                </Card>
                <Stat label="Weightage gained" value={gained.toFixed(2)} tone="accent" />
                <Stat label="Weightage lost" value={lost.toFixed(2)} tone={lost > 0 ? 'danger' : 'default'} />
                <Stat label="vs class average" value={`${deviation > 0 ? '+' : ''}${deviation.toFixed(2)}`} sub="where an average is known" />
                <Stat label="Evaluated" value={`${fmt(totalWeightage)}%`} sub={`${fmt(weightageLeft(course.assessments))}% left`} />
            </div>

            <div className="grid xl:grid-cols-5 gap-6">
                <Card padded={false} className="xl:col-span-3">
                    <div className="p-5 pb-3">
                        <CardHeader className="mb-0" title="Assessments" description={`${course.assessments.length} recorded`} />
                    </div>
                    {course.assessments.length === 0 ? (
                        <div className="px-5 pb-5"><EmptyState icon={Icons.Edit} title="No assessments yet" description="Add quizzes, labs and exams as marks come in."
                            action={<Button onClick={openNew}><Icons.Plus size={16} /> Add assessment</Button>} /></div>
                    ) : (
                        <ul className="divide-y divide-line border-t border-line">
                            {categories.map(cat => course.assessments.filter(a => a.category === cat).map(a => {
                                const hasAvg = a.average_marks !== null && a.average_marks !== '';
                                const aGained = (a.marks_obtained / a.max_marks) * a.weightage;
                                const aDev = hasAvg ? aGained - (a.average_marks / a.max_marks) * a.weightage : null;
                                const pct = (a.marks_obtained / a.max_marks) * 100;
                                return (
                                    <li key={a.id} className="px-5 py-3.5 flex items-center gap-4">
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2">
                                                <Badge>{a.category}</Badge>
                                                <span className="font-medium truncate">{a.name}</span>
                                            </div>
                                            <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted tabular-nums">
                                                <span><span className="text-fg font-medium">{a.marks_obtained}</span>/{a.max_marks} ({pct.toFixed(0)}%)</span>
                                                <span>Weight {a.weightage}%</span>
                                                <span>Gained <span className="text-fg">{aGained.toFixed(2)}</span></span>
                                                {hasAvg && <span>Avg {a.average_marks} · <span className={aDev >= 0 ? 'text-success' : 'text-danger'}>{aDev > 0 ? '+' : ''}{aDev.toFixed(2)}</span></span>}
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-1 shrink-0">
                                            <Button variant="ghost" size="icon" onClick={() => openEdit(a)} aria-label={`Edit ${a.name}`}><Icons.Edit size={16} /></Button>
                                            <Button variant="danger-ghost" size="icon" onClick={() => deleteAssessment(a)} aria-label={`Delete ${a.name}`}><Icons.Trash size={16} /></Button>
                                        </div>
                                    </li>
                                );
                            }))}
                        </ul>
                    )}
                </Card>

                <Card className="xl:col-span-2">
                    <CardHeader title="Strengths by category" description="Your score in each category, as a % of its weightage." />
                    {course.assessments.length > 0
                        ? <div className="h-72"><Graph type="radar" data={radarData} options={radarOptions} /></div>
                        : <p className="text-sm text-muted py-10 text-center">Add assessments to see this chart.</p>}
                </Card>
            </div>

            <Modal open={showForm} onClose={closeForm} title={editingId ? 'Edit assessment' : 'Add assessment'} description={course.course_name}
                footer={<>
                    <Button variant="secondary" onClick={closeForm}>Cancel</Button>
                    <Button type="submit" form="assessment-form" loading={saving}>Save</Button>
                </>}>
                <form id="assessment-form" onSubmit={handleSave} className="space-y-4" noValidate>
                    {formError && <p role="alert" className="text-sm text-danger">{formError}</p>}
                    <fieldset>
                        <legend className="text-sm font-medium mb-2">Category</legend>
                        <div className="flex flex-wrap gap-2">
                            {CATEGORIES.map(c => (
                                <button key={c} type="button" onClick={() => setFormData(f => ({ ...f, category: c }))} aria-pressed={formData.category === c}
                                    className={cx('h-8 px-3 rounded-full text-sm border transition-colors', formData.category === c ? 'bg-accent text-accent-fg border-accent' : 'border-line text-muted hover:text-fg hover:bg-surface-2')}>
                                    {c}
                                </button>
                            ))}
                        </div>
                    </fieldset>
                    <Field label="Name">
                        {(p) => <Input {...p} value={formData.name} onChange={e => setFormData(f => ({ ...f, name: e.target.value }))} placeholder={`e.g. ${formData.category} 1`} data-autofocus />}
                    </Field>
                    <Field label="Weightage (%)" hint={`Weightage left: ${fmt(left)}%`}>
                        {(p) => <Input {...p} type="number" inputMode="decimal" step="0.1" min="0" value={formData.weightage} onChange={e => setFormData(f => ({ ...f, weightage: e.target.value }))} />}
                    </Field>
                    <div className="grid grid-cols-3 gap-3">
                        <Field label="Max marks">
                            {(p) => <Input {...p} type="number" inputMode="decimal" step="0.5" min="0" value={formData.max_marks} onChange={e => setFormData(f => ({ ...f, max_marks: e.target.value }))} />}
                        </Field>
                        <Field label="Your marks">
                            {(p) => <Input {...p} type="number" inputMode="decimal" step="0.5" min="0" value={formData.marks_obtained} onChange={e => setFormData(f => ({ ...f, marks_obtained: e.target.value }))} />}
                        </Field>
                        <Field label="Class avg" hint="Optional">
                            {(p) => <Input {...p} type="number" inputMode="decimal" step="0.5" min="0" value={formData.average_marks ?? ''} onChange={e => setFormData(f => ({ ...f, average_marks: e.target.value }))} />}
                        </Field>
                    </div>
                </form>
            </Modal>
            {confirmDialog}
        </>
    );
};

export default CourseView;
