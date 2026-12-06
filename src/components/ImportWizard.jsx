import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { DataContext } from '../context';
import { importSemesters } from '../importer';
import { isValidTemplate, summarizeTemplate, defaultSelection, applySelection } from '../template';
import { setCurrentSemesterName, setSkippedOnboarding } from '../prefs';
import { useToast } from './ui/Toast';
import Button from './ui/Button';
import Card from './ui/Card';
import { Field, Select } from './ui/Field';
import { Skeleton, Badge } from './ui/Misc';
import Icons from './Icons';
import { cx } from './ui/cx';

const STEPS = ['Pick your program', 'Review', 'Import'];

const Steps = ({ step }) => (
    <ol className="flex items-center gap-2 sm:gap-3 text-sm" aria-label="Progress">
        {STEPS.map((label, i) => (
            <li key={label} className="flex items-center gap-2 sm:gap-3" aria-current={i === step ? 'step' : undefined}>
                <span className={cx(
                    'h-7 w-7 shrink-0 rounded-full flex items-center justify-center text-xs font-semibold border',
                    i < step ? 'bg-accent text-accent-fg border-accent' : i === step ? 'border-accent text-accent' : 'border-line text-muted'
                )}>{i < step ? <Icons.Check size={14} /> : i + 1}</span>
                <span className={cx('hidden sm:inline', i === step ? 'text-fg font-medium' : 'text-muted')}>{label}</span>
                {i < STEPS.length - 1 && <span className="w-6 sm:w-10 h-px bg-line" />}
            </li>
        ))}
    </ol>
);

// Template-first import: pick a template (or upload JSON), untick what you don't need, import in one go.
const ImportWizard = ({ mode = 'page' }) => {
    const { semesters, loadData, session } = useContext(DataContext);
    const userId = session?.user?.id;
    const navigate = useNavigate();
    const toast = useToast();
    const fileRef = useRef(null);

    const [step, setStep] = useState(0);
    const [templates, setTemplates] = useState(null);
    const [templatesError, setTemplatesError] = useState(null);
    const [chosen, setChosen] = useState(null); // { title, json }
    const [selection, setSelection] = useState({});
    const [expanded, setExpanded] = useState({});
    const [currentSem, setCurrentSem] = useState('');
    const [replace, setReplace] = useState(false);
    const [progress, setProgress] = useState(null);
    const [importError, setImportError] = useState(null);
    const hasData = semesters.length > 0;

    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const res = await fetch('/JSON/index.json');
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const index = await res.json();
                const loaded = await Promise.all((index.templates || []).map(async t => {
                    const r = await fetch(`/JSON/${t.file}`);
                    if (!r.ok) return null;
                    const json = await r.json();
                    return isValidTemplate(json) ? { file: t.file, code: t.title, title: json.template_name || t.title, json, summary: summarizeTemplate(json) } : null;
                }));
                if (!cancelled) setTemplates(loaded.filter(Boolean));
            } catch (err) {
                if (!cancelled) setTemplatesError('Could not load the templates. You can still upload a JSON file.');
            }
        })();
        return () => { cancelled = true; };
    }, []);

    const choose = (title, json) => {
        setChosen({ title, json });
        setSelection(defaultSelection(json));
        setExpanded({});
        setCurrentSem('');
        setImportError(null);
        setStep(1);
    };

    const onFile = (e) => {
        const file = e.target.files[0];
        e.target.value = '';
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (evt) => {
            try {
                const json = JSON.parse(evt.target.result);
                if (!isValidTemplate(json)) throw new Error('bad');
                choose(json.template_name || file.name.replace(/\.json$/i, ''), json);
            } catch {
                toast.error('That file is not a valid GradeVault template (it needs a "semesters" list).');
            }
        };
        reader.readAsText(file);
    };

    const startFromScratch = () => {
        setSkippedOnboarding(userId, true);
        navigate('/semesters', { replace: true });
    };

    const picked = useMemo(() => (chosen ? applySelection(chosen.json, selection) : []), [chosen, selection]);
    const pickedSummary = useMemo(() => summarizeTemplate({ semesters: picked }), [picked]);

    const toggleSem = (i) => setSelection(sel => ({ ...sel, [i]: { ...sel[i], on: !sel[i].on } }));
    const toggleCourse = (i, j) => setSelection(sel => ({ ...sel, [i]: { ...sel[i], courses: { ...sel[i].courses, [j]: !sel[i].courses[j] } } }));

    const runImport = async () => {
        setStep(2);
        setImportError(null);
        setProgress({ done: 0, total: picked.length });
        try {
            await importSemesters({
                semesters: picked,
                replace: hasData && replace,
                existingIds: semesters.map(s => s.id),
                onProgress: setProgress
            });
            if (currentSem) setCurrentSemesterName(userId, currentSem);
            setSkippedOnboarding(userId, false);
            await loadData();
            toast.success(`Imported ${pickedSummary.semesters} semesters and ${pickedSummary.courses} courses.`);
            navigate('/', { replace: true, state: { justImported: true } });
        } catch (err) {
            await loadData();
            setImportError(err.message);
            if (err.stage === 'cleanup') {
                toast.error(err.message);
                navigate('/', { replace: true });
            }
        }
    };

    return (
        <div className="space-y-6">
            <Steps step={step} />

            {step === 0 && (
                <div className="space-y-6 animate-fade-in">
                    <div>
                        <h2 className="text-xl font-semibold">Pick your program</h2>
                        <p className="text-sm text-muted mt-1">IIIT Hyderabad programs. Each template loads every semester and course with the right credits, and you can untick anything on the next step.</p>
                    </div>
                    {templatesError && <p className="text-sm text-danger">{templatesError}</p>}
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {templates === null && !templatesError && [0, 1, 2, 3, 4, 5].map(i => <Skeleton key={i} className="h-28" />)}
                        {templates?.map(t => (
                            <button key={t.file} onClick={() => choose(t.title, t.json)}
                                className="text-left bg-surface border border-line rounded-card p-4 shadow-card hover:border-accent hover:bg-accent/5 transition-colors group">
                                <div className="flex items-start justify-between gap-2">
                                    <Badge tone="accent">{t.code}</Badge>
                                    <span className="text-muted group-hover:text-accent"><Icons.ChevronRight size={18} /></span>
                                </div>
                                <div className="mt-3 font-medium text-fg leading-snug">{t.title}</div>
                                <div className="mt-1 text-xs text-muted">{t.summary.semesters} semesters · {t.summary.courses} courses · {t.summary.credits} credits</div>
                            </button>
                        ))}
                    </div>
                    <div className="grid sm:grid-cols-2 gap-3">
                        <button onClick={() => fileRef.current?.click()} className="flex items-center gap-4 text-left bg-surface border border-dashed border-line rounded-card p-4 hover:border-accent transition-colors">
                            <span className="h-10 w-10 shrink-0 rounded-lg bg-surface-2 flex items-center justify-center text-muted"><Icons.Upload size={18} /></span>
                            <span>
                                <span className="block font-medium">Upload my college's JSON</span>
                                <span className="block text-xs text-muted mt-0.5">Same format as the templates (see README)</span>
                            </span>
                        </button>
                        {mode === 'welcome' ? (
                            <button onClick={startFromScratch} className="flex items-center gap-4 text-left bg-surface border border-dashed border-line rounded-card p-4 hover:border-accent transition-colors">
                                <span className="h-10 w-10 shrink-0 rounded-lg bg-surface-2 flex items-center justify-center text-muted"><Icons.Plus size={18} /></span>
                                <span>
                                    <span className="block font-medium">Start from scratch</span>
                                    <span className="block text-xs text-muted mt-0.5">Add semesters and courses yourself</span>
                                </span>
                            </button>
                        ) : (
                            <button onClick={() => navigate('/semesters')} className="flex items-center gap-4 text-left bg-surface border border-dashed border-line rounded-card p-4 hover:border-accent transition-colors">
                                <span className="h-10 w-10 shrink-0 rounded-lg bg-surface-2 flex items-center justify-center text-muted"><Icons.Plus size={18} /></span>
                                <span>
                                    <span className="block font-medium">Add a semester manually</span>
                                    <span className="block text-xs text-muted mt-0.5">Go to the semesters list</span>
                                </span>
                            </button>
                        )}
                        <input ref={fileRef} type="file" accept=".json,application/json" className="hidden" onChange={onFile} />
                    </div>
                </div>
            )}

            {step === 1 && chosen && (
                <div className="space-y-6 animate-fade-in">
                    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
                        <div>
                            <h2 className="text-xl font-semibold">Review {chosen.title}</h2>
                            <p className="text-sm text-muted mt-1">Untick semesters or courses you don't need (electives you didn't take, for example).</p>
                            {chosen.json.note && <p className="text-sm text-muted mt-1">{chosen.json.note}</p>}
                        </div>
                        <p className="text-sm text-muted tabular-nums">{pickedSummary.semesters} semesters · {pickedSummary.courses} courses selected</p>
                    </div>

                    <div className="space-y-2">
                        {chosen.json.semesters.map((s, i) => {
                            const sel = selection[i];
                            const courses = s.courses || [];
                            const ticked = courses.filter((_, j) => sel.courses[j]).length;
                            const open = !!expanded[i];
                            return (
                                <Card key={i} padded={false} className={cx(!sel.on && 'opacity-60')}>
                                    <div className="flex items-center gap-3 px-4 py-3">
                                        <input type="checkbox" checked={sel.on} onChange={() => toggleSem(i)} className="h-4 w-4 accent-[rgb(var(--accent))]" aria-label={`Include ${s.name}`} />
                                        <button onClick={() => setExpanded(x => ({ ...x, [i]: !open }))} className="flex-1 flex items-center justify-between gap-3 text-left min-w-0 rounded" aria-expanded={open}>
                                            <span className="font-medium truncate">{s.name}</span>
                                            <span className="flex items-center gap-2 shrink-0 text-xs text-muted">
                                                {ticked}/{courses.length} courses
                                                <Icons.ChevronDown size={16} className={cx('transition-transform', open && 'rotate-180')} />
                                            </span>
                                        </button>
                                    </div>
                                    {open && (
                                        <ul className="border-t border-line divide-y divide-line">
                                            {courses.map((c, j) => (
                                                <li key={j}>
                                                    <label className="flex items-center gap-3 px-4 py-2.5 pl-11 text-sm cursor-pointer hover:bg-surface-2">
                                                        <input type="checkbox" disabled={!sel.on} checked={!!sel.courses[j]} onChange={() => toggleCourse(i, j)} className="h-4 w-4 accent-[rgb(var(--accent))]" aria-label={`Include ${c.course_name}`} />
                                                        <span className="text-muted w-20 shrink-0 truncate">{c.course_code}</span>
                                                        <span className="flex-1 truncate">{c.course_name}</span>
                                                        <span className="text-muted tabular-nums shrink-0">{c.credits} cr</span>
                                                    </label>
                                                </li>
                                            ))}
                                            {courses.length === 0 && <li className="px-11 py-2.5 text-sm text-muted">No courses in this semester.</li>}
                                        </ul>
                                    )}
                                </Card>
                            );
                        })}
                    </div>

                    <Card className="space-y-4">
                        <Field label="Which semester are you in now?" hint="It will be highlighted on your dashboard. Saved on this device only.">
                            {(p) => (
                                <Select {...p} value={currentSem} onChange={e => setCurrentSem(e.target.value)}>
                                    <option value="">Not sure / finished</option>
                                    {picked.map(s => <option key={s.name} value={s.name}>{s.name}</option>)}
                                </Select>
                            )}
                        </Field>
                        {hasData && (
                            <fieldset>
                                <legend className="text-sm font-medium mb-2">You already have {semesters.length} semesters</legend>
                                <div className="grid sm:grid-cols-2 gap-2">
                                    {[[false, 'Add to my data', 'Keeps your current semesters'], [true, 'Replace my data', 'Deletes current semesters after the import succeeds']].map(([val, title, desc]) => (
                                        <label key={title} className={cx('flex items-start gap-3 p-3 rounded-lg border cursor-pointer', replace === val ? (val ? 'border-danger bg-danger/5' : 'border-accent bg-accent/5') : 'border-line')}>
                                            <input type="radio" name="import-mode" checked={replace === val} onChange={() => setReplace(val)} className="mt-1 accent-[rgb(var(--accent))]" />
                                            <span><span className="block text-sm font-medium">{title}</span><span className={cx('block text-xs mt-0.5', val ? 'text-danger' : 'text-muted')}>{desc}</span></span>
                                        </label>
                                    ))}
                                </div>
                            </fieldset>
                        )}
                    </Card>

                    <div className="flex flex-col-reverse sm:flex-row sm:justify-between gap-2">
                        <Button variant="secondary" onClick={() => setStep(0)}><Icons.ArrowLeft size={16} /> Back</Button>
                        <Button size="lg" onClick={runImport} disabled={picked.length === 0} variant={hasData && replace ? 'danger' : 'primary'}>
                            Import {pickedSummary.semesters} semesters
                        </Button>
                    </div>
                </div>
            )}

            {step === 2 && (
                <Card className="animate-fade-in">
                    {!importError ? (
                        <div className="py-6 text-center" aria-live="polite">
                            <h2 className="text-xl font-semibold">Importing…</h2>
                            <p className="text-sm text-muted mt-1">
                                {progress && progress.done < progress.total ? `Semester ${progress.done + 1} of ${progress.total}${progress.name ? `: ${progress.name}` : ''}` : 'Finishing up'}
                            </p>
                            <div className="mt-6 h-2 rounded-full bg-surface-2 overflow-hidden max-w-md mx-auto" role="progressbar"
                                aria-valuemin={0} aria-valuemax={progress?.total || 1} aria-valuenow={progress?.done || 0}>
                                <div className="h-full bg-accent transition-all duration-300" style={{ width: `${progress?.total ? (progress.done / progress.total) * 100 : 0}%` }} />
                            </div>
                        </div>
                    ) : (
                        <div className="py-4">
                            <div className="flex items-start gap-3">
                                <span className="text-danger mt-0.5"><Icons.Alert size={20} /></span>
                                <div>
                                    <h2 className="font-semibold">Import failed</h2>
                                    <p className="text-sm text-muted mt-1">{importError}</p>
                                </div>
                            </div>
                            <div className="mt-5 flex gap-2 justify-end">
                                <Button variant="secondary" onClick={() => setStep(1)}>Back to review</Button>
                                <Button onClick={runImport}>Try again</Button>
                            </div>
                        </div>
                    )}
                </Card>
            )}
        </div>
    );
};

export default ImportWizard;
