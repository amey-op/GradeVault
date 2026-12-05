// Pure helpers that apply a single change to the semesters tree held in state,
// so pages don't have to refetch everything after each write.

const byId = (a, b) => (a.id > b.id ? 1 : a.id < b.id ? -1 : 0);

const mapCourses = (semesters, fn) =>
    semesters.map(s => ({ ...s, courses: fn(s.courses || [], s) }));

export const addSemester = (semesters, sem) =>
    [...semesters, { ...sem, courses: sem.courses || [] }].sort(byId);

export const patchSemester = (semesters, id, row) =>
    semesters.map(s => (s.id === id ? { ...s, ...row, courses: s.courses } : s));

export const removeSemester = (semesters, id) => semesters.filter(s => s.id !== id);

export const addCourse = (semesters, semId, course) =>
    mapCourses(semesters, (courses, s) =>
        s.id === semId ? [...courses, { ...course, assessments: course.assessments || [] }].sort(byId) : courses
    );

export const patchCourse = (semesters, id, row) =>
    mapCourses(semesters, courses =>
        courses.map(c => (c.id === id ? { ...c, ...row, assessments: c.assessments } : c))
    );

export const removeCourse = (semesters, id) =>
    mapCourses(semesters, courses => courses.filter(c => c.id !== id));

const mapAssessments = (semesters, courseId, fn) =>
    mapCourses(semesters, courses =>
        courses.map(c => (courseId === null || c.id === courseId ? { ...c, assessments: fn(c.assessments || []) } : c))
    );

export const addAssessment = (semesters, courseId, ass) =>
    mapAssessments(semesters, courseId, list => [...list, ass].sort(byId));

export const patchAssessment = (semesters, id, row) =>
    mapAssessments(semesters, null, list => list.map(a => (a.id === id ? { ...a, ...row } : a)));

export const removeAssessment = (semesters, id) =>
    mapAssessments(semesters, null, list => list.filter(a => a.id !== id));
