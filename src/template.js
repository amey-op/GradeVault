// Helpers for course-structure templates ({ template_name, semesters: [{ name, courses: [...] }] }).

export const isValidTemplate = (json) =>
    !!json && Array.isArray(json.semesters) && json.semesters.every(s => s && typeof s.name === 'string');

export const summarizeTemplate = (json) => {
    const semesters = json?.semesters || [];
    let courses = 0;
    let credits = 0;
    semesters.forEach(s => (s.courses || []).forEach(c => { courses += 1; credits += parseFloat(c.credits) || 0; }));
    return { semesters: semesters.length, courses, credits };
};

// Everything selected by default: { [semIndex]: { on: true, courses: { [courseIndex]: true } } }.
export const defaultSelection = (json) => {
    const sel = {};
    (json?.semesters || []).forEach((s, i) => {
        sel[i] = { on: true, courses: {} };
        (s.courses || []).forEach((_, j) => { sel[i].courses[j] = true; });
    });
    return sel;
};

// The semesters/courses left after unticking; semesters with no ticked courses are kept only if ticked themselves.
export const applySelection = (json, selection) =>
    (json?.semesters || [])
        .map((s, i) => ({ s, i }))
        .filter(({ i }) => selection[i]?.on)
        .map(({ s, i }) => ({
            name: s.name,
            courses: (s.courses || []).filter((_, j) => selection[i].courses[j] !== false)
        }));
