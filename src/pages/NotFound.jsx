import { Link } from 'react-router-dom';
import { EmptyState } from '../components/ui/Misc';
import Icons from '../components/Icons';

const NotFound = ({ title = 'Page not found', description = "This page doesn't exist." }) => (
    <EmptyState
        icon={Icons.Alert}
        title={title}
        description={description}
        className="mt-10"
        action={<Link to="/" className="inline-flex items-center h-10 px-4 rounded-lg bg-accent text-accent-fg text-sm font-medium hover:bg-accent/90">Go to dashboard</Link>}
    />
);

export default NotFound;
