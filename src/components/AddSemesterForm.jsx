import { useContext, useState } from 'react';
import { DataContext } from '../context';
import { api } from '../api';
import { addSemester } from '../state';
import { useToast } from './ui/Toast';
import { Input } from './ui/Field';
import Button from './ui/Button';
import Icons from './Icons';

// Inline "add semester" form, used in the sidebar and on the Semesters page.
const AddSemesterForm = ({ onDone, autoFocus = true, compact = false }) => {
    const { loadData, updateSemesters } = useContext(DataContext);
    const toast = useToast();
    const [name, setName] = useState('');
    const [saving, setSaving] = useState(false);

    const submit = async (e) => {
        e.preventDefault();
        const clean = name.trim();
        if (!clean) return;
        setSaving(true);
        try {
            const res = await api.createSemester({ name: clean });
            const row = res.data && res.data[0];
            if (row) updateSemesters(prev => addSemester(prev, row));
            else await loadData();
            setName('');
            toast.success(`Added ${clean}`);
            onDone?.(row);
        } catch (err) {
            toast.error('Could not add semester: ' + err.message);
        } finally {
            setSaving(false);
        }
    };

    return (
        <form onSubmit={submit} className="flex gap-2">
            <label className="sr-only" htmlFor="new-semester">Semester name</label>
            <Input id="new-semester" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Semester 3" autoFocus={autoFocus}
                className={compact ? 'h-9' : ''} />
            <Button type="submit" size={compact ? 'icon' : 'md'} loading={saving} aria-label="Add semester">
                {compact ? !saving && <Icons.Plus size={18} /> : 'Add'}
            </Button>
        </form>
    );
};

export default AddSemesterForm;
