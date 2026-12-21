import { getAuth, saveProfileLang } from './auth';
import type { Lang } from './i18n';

/* The language follows the student: stored on the account when signed in,
   through the same profile function every other profile field uses.
   Signed-out visitors keep it on the device only (i18n.ts). */
export async function saveAccountLang(lang: Lang): Promise<void> {
    if (!getAuth()) return;
    try { await saveProfileLang(lang); } catch { /* the device value still holds */ }
}
