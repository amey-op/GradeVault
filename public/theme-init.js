// Applies the saved theme before first paint to avoid a flash (kept as a file so the CSP can stay script-src 'self').
(function () {
    try {
        var pref = localStorage.getItem('gv_theme') || 'system';
        var dark = pref === 'dark' || (pref === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
        document.documentElement.classList.toggle('dark', dark);
    } catch (e) { /* ignore */ }
})();
