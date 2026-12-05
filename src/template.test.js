import { describe, it, expect } from 'vitest';
import { isValidTemplate, summarizeTemplate, defaultSelection, applySelection } from './template';

const tpl = {
    template_name: 'Test',
    semesters: [
        { name: 'S1', courses: [{ course_name: 'A', credits: 4 }, { course_name: 'B', credits: '2.5' }] },
        { name: 'S2', courses: [{ course_name: 'C', credits: 3 }] },
        { name: 'S3' }
    ]
};

describe('template helpers', () => {
    it('validates the shape', () => {
        expect(isValidTemplate(tpl)).toBe(true);
        expect(isValidTemplate({})).toBe(false);
        expect(isValidTemplate({ semesters: [{}] })).toBe(false);
        expect(isValidTemplate(null)).toBe(false);
    });
    it('summarizes counts and credits', () => {
        expect(summarizeTemplate(tpl)).toEqual({ semesters: 3, courses: 3, credits: 9.5 });
    });
    it('selects everything by default', () => {
        expect(applySelection(tpl, defaultSelection(tpl))).toEqual([
            { name: 'S1', courses: tpl.semesters[0].courses },
            { name: 'S2', courses: tpl.semesters[1].courses },
            { name: 'S3', courses: [] }
        ]);
    });
    it('drops unticked semesters and courses', () => {
        const sel = defaultSelection(tpl);
        sel[1].on = false;
        sel[0].courses[1] = false;
        expect(applySelection(tpl, sel)).toEqual([
            { name: 'S1', courses: [tpl.semesters[0].courses[0]] },
            { name: 'S3', courses: [] }
        ]);
    });
});
