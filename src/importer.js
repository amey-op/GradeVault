import { api } from './api';

// Imports semesters (with courses) in bulk. New data is inserted first; existing
// semesters are deleted only after that succeeded. A failed insert is rolled back.
export async function importSemesters({ semesters, replace = false, existingIds = [], onProgress = () => {} }) {
    const createdIds = [];
    try {
        for (let i = 0; i < semesters.length; i++) {
            const s = semesters[i];
            onProgress({ done: i, total: semesters.length, name: s.name });
            const semRes = await api.createSemester({ name: s.name });
            const semId = semRes.data && semRes.data[0] && semRes.data[0].id;
            if (!semId) throw new Error(`Could not create semester "${s.name}"`);
            createdIds.push(semId);
            if (s.courses && s.courses.length > 0) {
                await api.createCourses(semId, s.courses.map(c => ({
                    course_name: c.course_name,
                    course_code: c.course_code,
                    credits: parseFloat(c.credits) || 0,
                    grade: c.grade || null
                })));
            }
        }
        onProgress({ done: semesters.length, total: semesters.length, name: null });
    } catch (err) {
        if (createdIds.length > 0) {
            try { await api.deleteSemesters(createdIds); } catch (cleanupErr) { console.error(cleanupErr); }
        }
        const e = new Error(`${err.message}. Nothing was imported and your existing data was not changed.`);
        e.stage = 'insert';
        throw e;
    }

    if (replace && existingIds.length > 0) {
        try {
            await api.deleteSemesters(existingIds);
        } catch (err) {
            const e = new Error(`The template was imported, but your old semesters could not be removed: ${err.message}`);
            e.stage = 'cleanup';
            throw e;
        }
    }
    return { createdIds };
}
