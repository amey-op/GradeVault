import { describe, it, expect } from 'vitest';
import { getGradePoints, getCourseMetrics, getSemesterMetrics, getCGPAMetrics } from './utils';

describe('getGradePoints', () => {
    it('maps IIIT-H letter grades', () => {
        expect(getGradePoints('A')).toBe(10);
        expect(getGradePoints('A-')).toBe(9);
        expect(getGradePoints('B')).toBe(8);
        expect(getGradePoints('B-')).toBe(7);
        expect(getGradePoints('C')).toBe(6);
        expect(getGradePoints('C-')).toBe(5);
        expect(getGradePoints('D')).toBe(4);
        expect(getGradePoints('F')).toBe(0);
    });
    it('returns 0 for unknown or empty grades', () => {
        expect(getGradePoints('Z')).toBe(0);
        expect(getGradePoints(null)).toBe(0);
        expect(getGradePoints(undefined)).toBe(0);
    });
});

describe('getCourseMetrics', () => {
    it('computes gained, lost and total weightage', () => {
        const m = getCourseMetrics([
            { weightage: 20, marks_obtained: 15, max_marks: 20, average_marks: null },
            { weightage: 30, marks_obtained: 30, max_marks: 60, average_marks: null }
        ]);
        expect(m.gained).toBeCloseTo(15 + 15);
        expect(m.totalWeightage).toBe(50);
        expect(m.lost).toBeCloseTo(20);
        expect(m.deviation).toBe(0);
    });
    it('computes deviation only over assessments with a class average', () => {
        const m = getCourseMetrics([
            { weightage: 10, marks_obtained: 8, max_marks: 10, average_marks: 6 },
            { weightage: 10, marks_obtained: 5, max_marks: 10, average_marks: '' }
        ]);
        expect(m.avgGained).toBeCloseTo(6);
        expect(m.deviation).toBeCloseTo(2);
    });
    it('handles no assessments', () => {
        expect(getCourseMetrics([])).toEqual({ gained: 0, lost: 0, avgGained: 0, deviation: 0, totalWeightage: 0 });
    });
});

describe('getSemesterMetrics', () => {
    it('weights grade points by credits and ignores ungraded courses', () => {
        const { sgpa, totalCredits } = getSemesterMetrics([
            { grade: 'A', credits: 4 },
            { grade: 'B', credits: 2 },
            { grade: null, credits: 3 }
        ]);
        expect(sgpa).toBe(((10 * 4 + 8 * 2) / 6).toFixed(2));
        expect(totalCredits).toBe(6);
    });
    it('supports decimal credits', () => {
        const { sgpa, totalCredits } = getSemesterMetrics([
            { grade: 'A', credits: 1.5 },
            { grade: 'C', credits: 2.5 }
        ]);
        expect(totalCredits).toBeCloseTo(4);
        expect(sgpa).toBe(((10 * 1.5 + 6 * 2.5) / 4).toFixed(2));
    });
    it('returns 0 when nothing is graded', () => {
        expect(getSemesterMetrics([{ grade: null, credits: 4 }]).sgpa).toBe(0);
    });
});

describe('getCGPAMetrics', () => {
    const semesters = [
        { courses: [{ grade: 'A', credits: 4 }, { grade: 'F', credits: 2 }] },
        { courses: [{ grade: 'B-', credits: 3.5 }, { grade: null, credits: 4 }] }
    ];
    it('counts F in the CGPA denominator', () => {
        const { cgpa, totalCredits } = getCGPAMetrics(semesters);
        expect(totalCredits).toBeCloseTo(9.5);
        expect(cgpa).toBe(((10 * 4 + 0 * 2 + 7 * 3.5) / 9.5).toFixed(2));
    });
    it('does not count F credits as earned', () => {
        expect(getCGPAMetrics(semesters).earnedCredits).toBeCloseTo(7.5);
    });
    it('handles no semesters', () => {
        expect(getCGPAMetrics([])).toEqual({ cgpa: 0, totalCredits: 0, earnedCredits: 0 });
    });
});

import { simulateCgpa, requiredAverage, gradeForPoints, weightageLeft, defaultPlanIndex } from './utils';

describe('simulateCgpa', () => {
    it('applies what-if grades to ungraded courses', () => {
        const sems = [{ courses: [{ id: 1, grade: 'A', credits: 4 }, { id: 2, grade: null, credits: 4 }] }];
        expect(simulateCgpa(sems, {})).toBe('10.00');
        expect(simulateCgpa(sems, { 2: 'B' })).toBe('9.00');
        expect(simulateCgpa([{ courses: [] }], {})).toBeNull();
    });
});

describe('requiredAverage (what do I need?)', () => {
    const sems = [
        { courses: [{ grade: 'B', credits: 4 }, { grade: 'F', credits: 2 }] },
        { courses: [{ grade: null, credits: 4 }, { grade: null, credits: 2 }] }
    ];
    it('computes the average the ungraded credits need', () => {
        // graded: 8*4 + 0*2 = 32 over 6; target 8 over 12 credits needs 96 -> 64 / 6 ungraded
        const r = requiredAverage(sems, 8);
        expect(r.ungradedCredits).toBe(6);
        expect(r.required).toBeCloseTo(64 / 6);
        expect(r.status).toBe('impossible');
    });
    it('reports a reachable target with the lowest letter grade that gets there', () => {
        const r = requiredAverage(sems, 6);
        expect(r.required).toBeCloseTo((72 - 32) / 6);
        expect(r.status).toBe('possible');
        expect(r.grade).toBe('B-');
    });
    it('reports a target that is already met', () => {
        expect(requiredAverage(sems, 2).status).toBe('already');
    });
    it('handles no ungraded credits and decimal credits', () => {
        expect(requiredAverage([{ courses: [{ grade: 'A', credits: 4 }] }], 9).status).toBe('no-ungraded');
        const r = requiredAverage([{ courses: [{ grade: 'A', credits: 1.5 }, { grade: null, credits: 1.5 }] }], 9);
        expect(r.required).toBeCloseTo(8);
        expect(r.grade).toBe('B');
    });
});

describe('requiredAverage scope and what-if', () => {
    // Sem 1 graded: A(10) x 4 credits. Sem 2: two ungraded 4-credit courses. Sem 3: one ungraded 20-credit course.
    const sems = [
        { courses: [{ id: 1, grade: 'A', credits: 4 }] },
        { courses: [{ id: 2, grade: null, credits: 4 }, { id: 3, grade: null, credits: 4 }] },
        { courses: [{ id: 4, grade: null, credits: 20 }] }
    ];
    it('plans only up to the chosen semester', () => {
        // target 9 after sem 2: 9 * 12 = 108, have 40 -> 68 / 8 = 8.5
        const r = requiredAverage(sems, 9, { upToIndex: 1 });
        expect(r.ungradedCredits).toBe(8);
        expect(r.required).toBeCloseTo(8.5);
        expect(r.grade).toBe('A-');
    });
    it('plans to the end of the degree by default', () => {
        // 9 * 32 = 288, have 40 -> 248 / 28
        const r = requiredAverage(sems, 9);
        expect(r.ungradedCredits).toBe(28);
        expect(r.required).toBeCloseTo(248 / 28);
    });
    it('counts what-if grades as graded', () => {
        // course 2 = B(8): have 72 over 8; target 9 after sem 2 -> 108 - 72 = 36 / 4 = 9
        const r = requiredAverage(sems, 9, { upToIndex: 1, overrides: { 2: 'B' } });
        expect(r.ungradedCredits).toBe(4);
        expect(r.required).toBeCloseTo(9);
        expect(r.grade).toBe('A-');
    });
    it('treats exactly 10 as reachable', () => {
        expect(requiredAverage(sems, 10, { upToIndex: 1 }).status).toBe('possible');
    });
    it('picks the current semester, else the first with ungraded courses', () => {
        expect(defaultPlanIndex(sems, 'nope')).toBe(1);
        expect(defaultPlanIndex([{ name: 'S1', courses: [] }, { name: 'S2', courses: [{ grade: null }] }, { name: 'S3', courses: [{ grade: null }] }], 'S3')).toBe(2);
        expect(defaultPlanIndex([{ name: 'S1', courses: [{ grade: 'A' }] }], 'S1')).toBe(-1);
    });
});

describe('gradeForPoints', () => {
    it('returns the lowest grade reaching the points', () => {
        expect(gradeForPoints(7.2)).toBe('B');
        expect(gradeForPoints(7)).toBe('B-');
        expect(gradeForPoints(0)).toBe('F');
        expect(gradeForPoints(10.5)).toBeNull();
    });
});

describe('weightageLeft', () => {
    it('subtracts used weightage, ignoring the one being edited', () => {
        const list = [{ id: 1, weightage: 30 }, { id: 2, weightage: 25.5 }];
        expect(weightageLeft(list)).toBe(44.5);
        expect(weightageLeft(list, 2)).toBe(70);
        expect(weightageLeft([])).toBe(100);
        expect(weightageLeft([{ id: 1, weightage: 120 }])).toBe(0);
    });
});
