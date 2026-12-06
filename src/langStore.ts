import { getAuth, ensureFreshToken, SUPA_URL, SUPA_KEY } from './auth';
import type { Lang } from './i18n';

/* The language follows the student: stored on the account when signed in.
   Signed-out visitors keep it on the device only (i18n.ts). */
export async function saveAccountLang(lang: Lang): Promise<void> {
    const s = getAuth();
    if (!s) return;
    try {
        const token = await ensureFreshToken();
        await fetch(`${SUPA_URL}/rest/v1/profiles?id=eq.${s.user.id}`, {
            method: 'PATCH',
            headers: { apikey: SUPA_KEY, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
            body: JSON.stringify({ lang }),
        });
    } catch { /* the device value still holds */ }
}
