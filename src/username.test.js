import { describe, it, expect } from 'vitest';
import { normalizeUsername, validateUsername } from './username';

describe('username validation', () => {
    it('normalizes case and whitespace', () => {
        expect(normalizeUsername('  Amey.P ')).toBe('amey.p');
        expect(normalizeUsername(undefined)).toBe('');
    });
    it('accepts 3-30 letters, numbers, _ and .', () => {
        for (const ok of ['abc', 'Amey_99', 'a.b.c', 'x'.repeat(30)]) expect(validateUsername(ok)).toBeNull();
    });
    it('rejects too short, too long and other characters', () => {
        for (const bad of ['ab', 'x'.repeat(31), 'amey patel', 'amey-p', 'amey@x', '', '   ']) {
            expect(validateUsername(bad)).toMatch(/3-30 characters/);
        }
    });
});
