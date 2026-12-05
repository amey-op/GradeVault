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
