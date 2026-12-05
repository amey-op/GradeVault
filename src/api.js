import { createClient } from '@supabase/supabase-js';

// Set VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY in the environment (see .env.example).
// The fallbacks keep existing deployments working until the env vars are configured.
// The anon/publishable key is public by design; access is enforced by RLS.
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || "https://vuuqrbfrfccifbmzjvpu.supabase.co";
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || "sb_publishable_5QDSobVY3LA6MXis7P16yw_p4TLYWqQ";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Supabase never throws on query errors; it returns { data, error }.
// Turn an error into a thrown Error so callers can catch it.
const unwrap = async (query) => {
    const res = await query;
    if (res.error) {
        const err = new Error(res.error.message || 'Database request failed');
        err.code = res.error.code;
        err.details = res.error.details;
        throw err;
    }
    return res;
};

// Writes return the affected row(s) (.select()) so the caller can update local state
// instead of refetching the whole semesters -> courses -> assessments tree.
export const api = {
    getSemesters: () => unwrap(
        supabase
            .from('semesters')
            .select('*, courses(*, assessments(*))')
            .order('id')
            .order('id', { referencedTable: 'courses' })
            .order('id', { referencedTable: 'courses.assessments' })
    ),
    createSemester: async (data) => {
        const { data: { session } } = await supabase.auth.getSession();
        return unwrap(supabase.from('semesters').insert({ ...data, user_id: session?.user?.id }).select());
    },
    deleteSemester: (id) => unwrap(supabase.from('semesters').delete().eq('id', id)),
    deleteSemesters: (ids) => unwrap(supabase.from('semesters').delete().in('id', ids)),
    createCourse: (semId, data) => unwrap(supabase.from('courses').insert({ ...data, semester_id: semId }).select()),
    createCourses: (semId, list) => unwrap(supabase.from('courses').insert(list.map(c => ({ ...c, semester_id: semId })))),
    updateCourse: (id, data) => {
        const payload = {
            course_name: data.course_name,
            course_code: data.course_code,
            credits: parseFloat(data.credits),
            grade: data.grade
        };
        return unwrap(supabase.from('courses').update(payload).eq('id', id).select());
    },
    deleteCourse: (id) => unwrap(supabase.from('courses').delete().eq('id', id)),
    createAssessment: (courseId, data) => unwrap(supabase.from('assessments').insert({ ...data, course_id: courseId }).select()),
    updateAssessment: (id, data) => unwrap(supabase.from('assessments').update(data).eq('id', id).select()),
    deleteAssessment: (id) => unwrap(supabase.from('assessments').delete().eq('id', id)),
    // Changes the username and the login email together (supabase/02_change_username.sql).
    changeUsername: async (name) => {
        const res = await unwrap(supabase.rpc('change_my_username', { new_username: name }));
        return res.data;
    },
    updateSemester: (id, data) => {
        const payload = { ...data };
        delete payload.courses;
        return unwrap(supabase.from('semesters').update(payload).eq('id', id).select());
    }
};
