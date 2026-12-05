import { forwardRef } from 'react';
import { Select } from './ui/Field';
import { GRADES, getGradePoints } from '../utils';

const GradeSelect = forwardRef(({ value, onChange, emptyLabel = 'No grade', showPoints = false, ...rest }, ref) => (
    <Select ref={ref} value={value || ''} onChange={e => onChange(e.target.value || null)} {...rest}>
        <option value="">{emptyLabel}</option>
        {GRADES.map(g => <option key={g} value={g}>{showPoints ? `${g} (${getGradePoints(g)})` : g}</option>)}
    </Select>
));

export default GradeSelect;
