/** @type {import('tailwindcss').Config} */
const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
    content: ['./index.html', './src/**/*.{js,jsx}'],
    darkMode: 'class',
    theme: {
        extend: {
            colors: {
                bg: token('bg'),
                surface: token('surface'),
                'surface-2': token('surface-2'),
                line: token('line'),
                fg: token('fg'),
                muted: token('muted'),
                accent: token('accent'),
                'accent-fg': token('accent-fg'),
                success: token('success'),
                warn: token('warn'),
                danger: token('danger'),
                'danger-fg': token('danger-fg')
            },
            fontFamily: {
                sans: ['Outfit', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif']
            },
            borderRadius: {
                card: '0.875rem'
            },
            boxShadow: {
                card: '0 1px 2px rgb(0 0 0 / 0.04), 0 1px 3px rgb(0 0 0 / 0.06)',
                pop: '0 10px 30px rgb(0 0 0 / 0.18)'
            }
        }
    },
    plugins: []
};
