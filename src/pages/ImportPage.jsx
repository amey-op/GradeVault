import ImportWizard from '../components/ImportWizard';
import { PageHeader } from '../components/ui/Misc';

const ImportPage = () => (
    <>
        <PageHeader breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Import' }]} title="Import a template" subtitle="Load semesters and courses from an IIIT template or your own JSON file." />
        <ImportWizard mode="page" />
    </>
);

export default ImportPage;
