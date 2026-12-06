import { useContext, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { DataContext } from '../context';
import { useTheme, cssVar } from '../theme';
import { defaultPlanIndex, getCGPAMetrics, getGradePoints, getSemesterMetrics, requiredAverage, simulateCgpa } from '../utils';
import { findCurrentSemester, getSkippedOnboarding, setCurrentSemesterName } from '../prefs';
import AppShell from '../components/layout/AppShell';
import Welcome from './Welcome';
import Graph from '../components/Graph';
import GradeSelect from '../components/GradeSelect';
import LoadErrorBanner from '../components/LoadErrorBanner';
import Card, { CardHeader } from '../components/ui/Card';
import { Stat, EmptyState, PageHeader, GradePill, Badge } from '../components/ui/Misc';
import { Field, Input, Select } from '../components/ui/Field';
import Icons from '../components/Icons';
import { cx } from '../components/ui/cx';

const CourseRow = ({ c }) => (
    <Link to={`/course/${c.id}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-surface-2 transition-colors">
        <div className="min-w-0">
            <div className="text-sm font-medium truncate">{c.course_name}</div>
            <div className="text-xs text-muted truncate">{c.course_code} · {c.semesterName}</div>
        </div>
        <GradePill grade={c.grade} />
    </Link>
);

const WhatDoINeed = ({ semesters, cgpa, currentName }) => {
    const [target, setTarget] = useState(() => {
        const n = parseFloat(cgpa);
        return n ? String(Math.min(10, Math.round((n + 0.5) * 10) / 10)) : '8';
    });
    const [whatIf, setWhatIf] = useState({});
    // Semesters that still have ungraded courses, as plan-up-to options.
    const planOptions = useMemo(() => semesters
        .map((s, i) => ({ i, name: s.name, open: s.courses.some(c => !c.grade) }))
        .filter(o => o.open), [semesters]);
    const lastOpen = planOptions.length ? planOptions[planOptions.length - 1].i : -1;
    const [planChoice, setPlanChoice] = useState(null);
    const planIndex = planChoice !== null && planOptions.some(o => o.i === planChoice)
        ? planChoice
        : defaultPlanIndex(semesters, currentName);
    const planName = semesters[planIndex]?.name;
    const t = parseFloat(target);
    const validTarget = !isNaN(t) && t > 0 && t <= 10;
    const anyWhatIf = Object.values(whatIf).some(Boolean);
    const result = useMemo(
        () => (validTarget && planIndex >= 0 ? requiredAverage(semesters, t, { upToIndex: planIndex, overrides: whatIf }) : null),
        [semesters, t, validTarget, planIndex, whatIf]
    );
    const ungraded = useMemo(() => semesters.flatMap(s => s.courses.filter(c => !c.grade).map(c => ({ ...c, semName: s.name }))), [semesters]);
    const simulated = useMemo(() => simulateCgpa(semesters, whatIf), [semesters, whatIf]);

    const when = planIndex === lastOpen && planOptions.length > 1 ? 'by the end of your degree' : <>after <strong className="text-fg">{planName}</strong></>;
    const whatIfNote = anyWhatIf ? ' (counting your what-if grades below)' : '';
    let message = null;
    if (!validTarget) message = <span className="text-danger">Enter a target between 0 and 10.</span>;
    else if (!result || result.status === 'no-ungraded') message = 'No ungraded courses left to plan for. Add upcoming courses, or clear a what-if grade.';
    else if (result.status === 'already') message = <>Your CGPA stays at or above <strong className="text-fg">{t.toFixed(2)}</strong> {when} even with an F in every remaining course{whatIfNote}.</>;
    else if (result.status === 'impossible') message = <>A CGPA of {t.toFixed(2)} {when} isn't reachable: the remaining <strong className="text-fg">{result.ungradedCredits}</strong> credits would need an average of {result.required.toFixed(2)}, above the maximum of 10{whatIfNote}.</>;
    else message = <>For a CGPA of <strong className="text-fg">{t.toFixed(2)}</strong> {when}, your <strong className="text-fg">{result.ungradedCredits}</strong> ungraded credits need an average of <strong className="text-fg">{result.required.toFixed(2)}</strong> grade points{whatIfNote}. For example, <strong className="text-accent">{result.grade}</strong> or better in every course gets you there.</>;

    return (
        <Card>
            <CardHeader title="What do I need?" description="Pick a target CGPA and when you want to reach it. Only ungraded courses up to that semester count." />
            <div className="flex flex-wrap gap-3 items-end">
                <Field label="Target CGPA">
                    {(p) => <Input {...p} type="number" inputMode="decimal" min="0" max="10" step="0.1" value={target} onChange={e => setTarget(e.target.value)} className="w-32" />}
                </Field>
                {planOptions.length > 0 && (
                    <Field label="By the end of">
                        {(p) => (
                            <Select {...p} value={planIndex} onChange={e => setPlanChoice(Number(e.target.value))} className="w-56">
                                {planOptions.map(o => (
                                    <option key={o.i} value={o.i}>{o.i === lastOpen && planOptions.length > 1 ? `${o.name} (end of degree)` : o.name}</option>
                                ))}
                            </Select>
                        )}
                    </Field>
                )}
            </div>
            <p className="mt-3 text-sm text-muted" aria-live="polite">{message}</p>

            {ungraded.length > 0 && (
                <div className="mt-5 pt-5 border-t border-line">
                    <div className="flex items-center justify-between mb-3">
                        <h3 className="text-sm font-medium">Try grades</h3>
                        <div className="text-sm text-muted">
                            CGPA would be <strong className={cx('tabular-nums', anyWhatIf ? 'text-accent' : 'text-fg')}>{simulated ?? '—'}</strong>
                            {anyWhatIf && <button onClick={() => setWhatIf({})} className="ml-3 text-xs underline hover:text-fg rounded">Reset</button>}
                        </div>
                    </div>
                    <ul className="space-y-2 max-h-64 overflow-y-auto pr-1">
                        {ungraded.map(c => (
                            <li key={c.id} className="flex items-center gap-3">
                                <div className="flex-1 min-w-0">
                                    <div className="text-sm truncate">{c.course_name}</div>
                                    <div className="text-xs text-muted truncate">{c.semName} · {c.credits} cr</div>
                                </div>
                                <GradeSelect value={whatIf[c.id]} onChange={g => setWhatIf(w => ({ ...w, [c.id]: g }))} emptyLabel="—" className="w-24 h-9"
                                    aria-label={`What-if grade for ${c.course_name}`} />
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </Card>
    );
};

const CurrentSemesterCard = ({ semesters, userId, highlight }) => {
    const [, force] = useState(0);
    const current = findCurrentSemester(semesters, userId);
    const choose = (name) => { setCurrentSemesterName(userId, name); force(x => x + 1); };

    return (
        <Card className={cx('flex flex-col', highlight && current && 'ring-2 ring-accent')}>
            <CardHeader title="Current semester" action={current && <Badge tone="accent">Now</Badge>} />
            {current ? (() => {
                const { sgpa } = getSemesterMetrics(current.courses);
                const graded = current.courses.filter(c => c.grade).length;
                return (
                    <>
                        <Link to={`/semester/${current.id}`} className="text-lg font-semibold hover:text-accent rounded">{current.name}</Link>
                        <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                            <div><div className="text-muted">SGPA so far</div><div className="text-xl font-semibold tabular-nums">{graded ? sgpa : '—'}</div></div>
                            <div><div className="text-muted">Graded</div><div className="text-xl font-semibold tabular-nums">{graded}/{current.courses.length}</div></div>
                        </div>
                        <ul className="mt-4 space-y-1.5 text-sm flex-1">
                            {current.courses.slice(0, 5).map(c => (
                                <li key={c.id}><Link to={`/course/${c.id}`} className="flex items-center justify-between gap-2 hover:text-accent rounded">
                                    <span className="truncate">{c.course_name}</span><span className="text-muted shrink-0">{c.grade || 'ongoing'}</span>
                                </Link></li>
                            ))}
                            {current.courses.length > 5 && <li className="text-muted">+{current.courses.length - 5} more</li>}
                        </ul>
                    </>
                );
            })() : (
                <p className="text-sm text-muted">Pick the semester you're in to keep it one tap away.</p>
            )}
            <div className="mt-4">
                <label className="sr-only" htmlFor="current-semester">Current semester</label>
                <Select id="current-semester" value={current?.name || ''} onChange={e => choose(e.target.value)} className="h-9">
                    <option value="">{current ? 'None' : 'Choose a semester…'}</option>
                    {semesters.map(s => <option key={s.id} value={s.name}>{s.name}</option>)}
                </Select>
            </div>
        </Card>
    );
};

const DashboardContent = () => {
    const { semesters, profile, session } = useContext(DataContext);
    const { resolved } = useTheme();
    const location = useLocation();
    const userId = session?.user?.id;
    const { cgpa, earnedCredits, totalCredits } = useMemo(() => getCGPAMetrics(semesters), [semesters]);
    const name = profile?.username || (session?.user?.email || '').split('@')[0] || 'there';

    const { topCourses, lowCourses, ongoing } = useMemo(() => {
        const graded = [];
        let ongoingCount = 0;
        semesters.forEach(s => s.courses.forEach(c => {
            if (c.grade) graded.push({ ...c, semesterName: s.name, points: getGradePoints(c.grade) });
            else ongoingCount += 1;
        }));
        const cg = parseFloat(cgpa) || 0;
        return {
            topCourses: [...graded].sort((a, b) => b.points - a.points).slice(0, 4),
            lowCourses: graded.filter(c => c.points < cg).sort((a, b) => a.points - b.points).slice(0, 4),
            ongoing: ongoingCount
        };
    }, [semesters, cgpa]);

    const chartSems = semesters.filter(s => s.courses.some(c => c.grade));
    // Colours come from the theme tokens; recomputed when the theme changes.
    const sgpaData = useMemo(() => ({
        labels: chartSems.map(s => s.name.replace(/\s*[—-].*$/, '')),
        datasets: [{
            label: 'SGPA',
            data: chartSems.map(s => Number(getSemesterMetrics(s.courses).sgpa)),
            borderColor: cssVar('accent'),
            backgroundColor: cssVar('accent', 0.12),
            pointBackgroundColor: cssVar('accent'),
            pointRadius: 4,
            tension: 0.3,
            fill: true
        }]
    }), [semesters, resolved]);
    const sgpaOptions = useMemo(() => ({
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { displayColors: false } },
        scales: {
            y: { suggestedMin: 5, suggestedMax: 10, grid: { color: cssVar('line') }, border: { display: false }, ticks: { color: cssVar('muted'), font: { family: 'Outfit' } } },
            x: { grid: { display: false }, border: { color: cssVar('line') }, ticks: { color: cssVar('muted'), font: { family: 'Outfit' }, maxRotation: 0, autoSkip: true } }
        }
    }), [resolved]);

    return (
        <>
            <LoadErrorBanner />
            <PageHeader title={`Hello, ${name}`} subtitle="Here's where you stand."
                actions={<Link to="/import" className="inline-flex items-center gap-2 h-10 px-4 rounded-lg border border-line bg-surface text-sm font-medium hover:bg-surface-2"><Icons.Upload size={16} /> Import</Link>} />

            {semesters.length === 0 ? (
                <EmptyState title="No semesters yet" description="Import your branch template or add your first semester."
                    action={<div className="flex gap-2">
                        <Link to="/import" className="inline-flex items-center h-10 px-4 rounded-lg bg-accent text-accent-fg text-sm font-medium hover:bg-accent/90">Import a template</Link>
                        <Link to="/semesters" className="inline-flex items-center h-10 px-4 rounded-lg border border-line bg-surface text-sm font-medium hover:bg-surface-2">Add a semester</Link>
                    </div>} />
            ) : (
                <div className="space-y-6">
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                        <Stat label="CGPA" value={cgpa || '—'} sub="out of 10" tone="accent" />
                        <Stat label="Credits earned" value={earnedCredits} sub="F grades excluded" />
                        <Stat label="Graded credits" value={totalCredits} sub="counted in CGPA" />
                        <Stat label="Ongoing courses" value={ongoing} sub="no grade yet" />
                    </div>

                    <div className="grid lg:grid-cols-3 gap-6">
                        <Card className="lg:col-span-2">
                            <CardHeader title="SGPA trend" description="Semesters with at least one grade." />
                            {chartSems.length > 0
                                ? <div className="h-64 sm:h-72"><Graph type="line" data={sgpaData} options={sgpaOptions} /></div>
                                : <p className="text-sm text-muted py-10 text-center">Add grades to see your trend.</p>}
                        </Card>
                        <CurrentSemesterCard semesters={semesters} userId={userId} highlight={!!location.state?.justImported} />
                    </div>

                    <div className="grid lg:grid-cols-2 gap-6">
                        <WhatDoINeed semesters={semesters} cgpa={cgpa} currentName={findCurrentSemester(semesters, userId)?.name} />
                        <div className="grid gap-6">
                            <Card padded={false}>
                                <div className="px-4 pt-4 pb-2"><h2 className="text-base font-semibold">Top courses</h2></div>
                                {topCourses.length ? <div className="divide-y divide-line">{topCourses.map(c => <CourseRow key={c.id} c={c} />)}</div>
                                    : <p className="px-4 pb-4 text-sm text-muted">No graded courses yet.</p>}
                            </Card>
                            {lowCourses.length > 0 && (
                                <Card padded={false}>
                                    <div className="px-4 pt-4 pb-2"><h2 className="text-base font-semibold">Below your CGPA</h2></div>
                                    <div className="divide-y divide-line">{lowCourses.map(c => <CourseRow key={c.id} c={c} />)}</div>
                                </Card>
                            )}
                        </div>
                    </div>

                    <section>
                        <div className="flex items-center justify-between mb-3">
                            <h2 className="text-base font-semibold">Semesters</h2>
                            <Link to="/semesters" className="text-sm text-accent hover:underline rounded">Manage</Link>
                        </div>
                        <SemesterGrid semesters={semesters} userId={userId} />
                    </section>
                </div>
            )}
        </>
    );
};

export const SemesterGrid = ({ semesters, userId }) => {
    const current = findCurrentSemester(semesters, userId);
    return (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {semesters.map(sem => {
                const { sgpa, totalCredits } = getSemesterMetrics(sem.courses);
                const graded = sem.courses.filter(c => c.grade).length;
                const credits = sem.courses.reduce((n, c) => n + (Number(c.credits) || 0), 0);
                return (
                    <Link key={sem.id} to={`/semester/${sem.id}`}
                        className={cx('block bg-surface border rounded-card p-4 shadow-card hover:border-accent transition-colors', current?.id === sem.id ? 'border-accent' : 'border-line')}>
                        <div className="flex items-start justify-between gap-2">
                            <h3 className="font-medium leading-snug">{sem.name}</h3>
                            {current?.id === sem.id && <Badge tone="accent">Now</Badge>}
                        </div>
                        <div className="mt-4 flex items-end justify-between">
                            <div>
                                <div className="text-xs text-muted">SGPA</div>
                                <div className="text-2xl font-semibold tabular-nums">{totalCredits > 0 ? sgpa : '—'}</div>
                            </div>
                            <div className="text-right text-xs text-muted">
                                <div>{sem.courses.length} courses · {credits} cr</div>
                                <div>{graded} graded</div>
                            </div>
                        </div>
                    </Link>
                );
            })}
        </div>
    );
};

const Dashboard = () => {
    const { semesters, session, loadError } = useContext(DataContext);
    if (semesters.length === 0 && !loadError && !getSkippedOnboarding(session?.user?.id)) return <Welcome />;
    return <AppShell><DashboardContent /></AppShell>;
};

export default Dashboard;
