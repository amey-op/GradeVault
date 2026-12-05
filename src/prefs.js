// Small per-user preferences kept in localStorage (no database changes).
const key = (name, userId) => `gv_${name}:${userId || 'anon'}`;

const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* ignore */ } };

export const getCurrentSemesterName = (userId) => read(key('current_semester', userId));
export const setCurrentSemesterName = (userId, name) => write(key('current_semester', userId), name || null);

export const getSkippedOnboarding = (userId) => read(key('skip_onboarding', userId)) === '1';
export const setSkippedOnboarding = (userId, skipped) => write(key('skip_onboarding', userId), skipped ? '1' : null);

export const findCurrentSemester = (semesters, userId) => {
    const name = getCurrentSemesterName(userId);
    return (name && semesters.find(s => s.name === name)) || null;
};
