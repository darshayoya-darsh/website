/* After a new deploy, an open or cached page can point at script files that no longer exist.
   Reload once (at most once a minute) to pick up the new version. */
export const staleReload = () => {
    try {
        const last = Number(sessionStorage.getItem('azu-stale-reload') || 0);
        if (Date.now() - last < 60000) return false;
        sessionStorage.setItem('azu-stale-reload', String(Date.now()));
    } catch { return false; }
    location.reload();
    return true;
};
