import { useEffect, useRef } from 'react';
import {
    Chart,
    LineController,
    LineElement,
    PointElement,
    RadarController,
    RadialLinearScale,
    CategoryScale,
    LinearScale,
    Filler,
    Tooltip
} from 'chart.js';

// Register only the pieces the app uses (line + radar charts) so the rest is tree-shaken.
Chart.register(LineController, LineElement, PointElement, RadarController, RadialLinearScale, CategoryScale, LinearScale, Filler, Tooltip);

const Graph = ({ type, data, options }) => {
    const canvasRef = useRef(null);
    const chartRef = useRef(null);

    useEffect(() => {
        if (!canvasRef.current) return;
        if (chartRef.current) chartRef.current.destroy();
        const ctx = canvasRef.current.getContext('2d');
        chartRef.current = new Chart(ctx, { type, data, options });
        return () => { if (chartRef.current) chartRef.current.destroy(); };
    }, [type, data, options]);

    return <canvas ref={canvasRef}></canvas>;
};

export default Graph;
