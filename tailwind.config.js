/** @type {import('tailwindcss').Config} */
export default {
    content: ['./index.html', './src/**/*.{js,jsx}'],
    darkMode: 'class',
    theme: {
        extend: {
            colors: {
                darkBase: '#0a0a0a',
                darkSurface: '#171717',
                neonEmerald: '#10b981',
                neonBlue: '#3b82f6',
                neonRed: '#ef4444'
            }
        }
    },
    plugins: []
};
