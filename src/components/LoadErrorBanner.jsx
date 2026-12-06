import { useContext } from 'react';
import { DataContext } from '../context';
import Icons from './Icons';

const LoadErrorBanner = () => {
    const { loadError, loadData } = useContext(DataContext);
    if (!loadError) return null;
    return (
        <div role="alert" className="mb-6 flex items-center gap-3 rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-fg">
            <span className="text-danger shrink-0"><Icons.Alert size={18} /></span>
            <span className="flex-1">Could not load your data: {loadError}</span>
            <button onClick={loadData} className="font-medium text-danger hover:underline rounded">Retry</button>
        </div>
    );
};

export default LoadErrorBanner;
