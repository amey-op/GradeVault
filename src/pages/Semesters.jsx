import { useContext } from 'react';
import { Link } from 'react-router-dom';
import { DataContext } from '../context';
import AddSemesterForm from '../components/AddSemesterForm';
import LoadErrorBanner from '../components/LoadErrorBanner';
import { SemesterGrid } from './Dashboard';
import Card from '../components/ui/Card';
import { EmptyState, PageHeader } from '../components/ui/Misc';

const Semesters = () => {
    const { semesters, session } = useContext(DataContext);
    return (
        <>
            <LoadErrorBanner />
            <PageHeader breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Semesters' }]} title="Semesters" subtitle={`${semesters.length} semester${semesters.length === 1 ? '' : 's'}`} />
            <Card className="mb-6">
                <h2 className="text-sm font-medium mb-3">Add a semester</h2>
                <div className="max-w-md"><AddSemesterForm autoFocus={false} /></div>
            </Card>
            {semesters.length > 0
                ? <SemesterGrid semesters={semesters} userId={session?.user?.id} />
                : <EmptyState title="No semesters yet" description="Add one above, or import your branch template to load them all at once."
                    action={<Link to="/import" className="inline-flex items-center h-10 px-4 rounded-lg bg-accent text-accent-fg text-sm font-medium hover:bg-accent/90">Import a template</Link>} />}
        </>
    );
};

export default Semesters;
