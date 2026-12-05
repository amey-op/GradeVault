import { describe, it, expect } from 'vitest';
import { addSemester, patchSemester, removeSemester, addCourse, patchCourse, removeCourse, addAssessment, patchAssessment, removeAssessment } from './state';

const tree = () => [
    { id: 1, name: 'S1', courses: [{ id: 10, course_name: 'A', credits: 4, assessments: [{ id: 100, weightage: 10 }] }] },
    { id: 3, name: 'S3', courses: [] }
];

describe('state helpers', () => {
    it('adds a semester in id order with an empty course list', () => {
        const s = addSemester(tree(), { id: 2, name: 'S2' });
        expect(s.map(x => x.id)).toEqual([1, 2, 3]);
        expect(s[1].courses).toEqual([]);
    });
    it('patches and removes semesters without touching courses', () => {
        const s = patchSemester(tree(), 1, { id: 1, name: 'New' });
        expect(s[0].name).toBe('New');
        expect(s[0].courses).toHaveLength(1);
        expect(removeSemester(tree(), 1).map(x => x.id)).toEqual([3]);
    });
    it('adds, patches and removes courses', () => {
        let s = addCourse(tree(), 3, { id: 11, course_name: 'B', credits: 2 });
        expect(s[1].courses[0]).toMatchObject({ id: 11, assessments: [] });
        s = patchCourse(s, 10, { id: 10, grade: 'A' });
        expect(s[0].courses[0]).toMatchObject({ grade: 'A', course_name: 'A' });
        expect(s[0].courses[0].assessments).toHaveLength(1);
        s = removeCourse(s, 10);
        expect(s[0].courses).toEqual([]);
    });
    it('adds, patches and removes assessments', () => {
        let s = addAssessment(tree(), 10, { id: 101, weightage: 20 });
        expect(s[0].courses[0].assessments.map(a => a.id)).toEqual([100, 101]);
        s = patchAssessment(s, 100, { id: 100, weightage: 15 });
        expect(s[0].courses[0].assessments[0].weightage).toBe(15);
        s = removeAssessment(s, 101);
        expect(s[0].courses[0].assessments.map(a => a.id)).toEqual([100]);
    });
    it('does not mutate the input', () => {
        const t = tree();
        const snapshot = JSON.stringify(t);
        removeAssessment(patchCourse(addCourse(t, 1, { id: 12 }), 10, { grade: 'B' }), 100);
        expect(JSON.stringify(t)).toBe(snapshot);
    });
});
