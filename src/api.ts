/* One REST/RPC layer for the whole app.

   Before this file every screen carried its own copy of the same helper, and they had
   drifted: only the admin copy retried once when the server rejected a still-valid-looking
   token, so a stale session healed on the admin screens and showed an error on
   notifications and suggestions. There is one copy now, and it always retries once. */
import { SUPA_URL, SUPA_KEY, ensureFreshToken, forceNewToken } from './auth';
import { t } from './i18n';

const JSON_HEADERS = { 'Content-Type': 'application/json' };

async function send(path: string, init: RequestInit | undefined, authed: boolean, prefix: string): Promise<Response> {
    const attempt = async () => {
        const token = authed ? await ensureFreshToken() : SUPA_KEY;
        return fetch(`${SUPA_URL}${prefix}${path}`, {
            ...init,
            headers: { apikey: SUPA_KEY, Authorization: `Bearer ${token}`, ...JSON_HEADERS, ...((init && init.headers) || {}) },
        });
    };
    let r = await attempt();
    if (r.status === 401 && authed) {
        /* Renew once, then try the same request again. If the renewal itself fails the
           session is already cleared by forceNewToken's caller path, so the second
           attempt fails fast and the screen shows the sign-in message. */
        try { await forceNewToken(); } catch { /* fall through to the error below */ }
        r = await attempt();
    }
    /* جلسة مرفوضة بعد محاولة التجديد: إشارة واحدة لكل الشاشات، وشريط الدخول بيظهر فوق. */
    if (r.status === 401 && authed) {
        try { window.dispatchEvent(new Event('azu:session-expired')); } catch { /* SSR */ }
    }
    if (!r.ok) {
        const d = await r.json().catch(() => ({} as Record<string, unknown>));
        const msg = String((d as Record<string, unknown>).message || '');
        throw new Error(msg || t('auth.err.generic'));
    }
    return r;
}

/* Signed-in read/write against /rest/v1. */
export async function rest(path: string, init?: RequestInit, authed = true): Promise<Response> {
    return send(path, init, authed, '/rest/v1');
}

/* The same helper for the few callers that stay anonymous by default. */
export async function call(path: string, init: RequestInit = {}, authed = false): Promise<Response> {
    return send(path, init, authed, '/rest/v1');
}

/* A database function call: rpc('notif_feed', { p_limit: 20 }). */
export async function rpc<T>(name: string, body: Record<string, unknown> = {}): Promise<T> {
    const r = await send(`/rpc/${name}`, { method: 'POST', body: JSON.stringify(body) }, true, '/rest/v1');
    return r.json() as Promise<T>;
}

/* For the couple of screens that call a full auth/storage path rather than /rest/v1. */
export async function fullPath<T>(path: string): Promise<T> {
    const r = await send(path, undefined, true, '');
    return r.json() as Promise<T>;
}
