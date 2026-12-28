/* One REST/RPC layer for the whole app.

   Before this file every screen carried its own copy of the same helper, and they had
   drifted: only the admin copy retried once when the server rejected a still-valid-looking
   token, so a stale session healed on the admin screens and showed an error on
   notifications and suggestions. There is one copy now, and it always retries once. */
import { SUPA_URL, SUPA_KEY, ensureFreshToken, forceNewToken } from './auth';
import { t } from './i18n';

const JSON_HEADERS = { 'Content-Type': 'application/json' };
/* ٢٥ ثانية: أطول من أي طلب طبيعي في المنصة، وأقصر من إن الطالب يفضل مستني من غير ما يعرف. */
const REQ_TIMEOUT_MS = 25000;

async function send(path: string, init: RequestInit | undefined, authed: boolean, prefix: string): Promise<Response> {
    /* مهلة على كل طلب: أي زر حفظ/إرسال لازم ينتهي بحالة (نجاح أو رسالة)، مايفضلش
       معلّق للأبد لو السيرفر ساكت أو الشبكة بتقطّع. */
    let lastToken = '';
    const attempt = async () => {
        let token: string;
        try {
            token = authed ? await ensureFreshToken() : SUPA_KEY;
        } catch (e) {
            /* التجديد فشل قبل ما الطلب يطلع (جلسة مرفوضة): لازم يبان نفس شريط الدخول
               اللي بيظهر لما السيرفر يرجّع 401، مش رسالة في شاشة واحدة بس. */
            /* شريط «انتهت الجلسة» للجلسة اللي فعلاً انتهت بس. فشل التجديد بسبب شبكة
               بطيئة مش معناه إن الجلسة ماتت (auth بيسيبها محفوظة)، وكان الشريط بيطلع
               والأدمن شغال جوه اللوحة — وده بالظبط اللي بيحس إنه «مطّرود». */
            if (authed && String((e as Error)?.message || '') === t('auth.err.session_expired')) {
                try { window.dispatchEvent(new Event('azu:session-expired')); } catch { /* SSR */ }
            }
            throw e;
        }
        lastToken = token;
        const ctl = new AbortController();
        let timer: ReturnType<typeof setTimeout> | undefined;
        /* سباق مع مؤقت، مش abort لوحده: طلب ساكت مش بيرجع حتى بعد الإلغاء في بعض الحالات. */
        const timeout = new Promise<never>((_, reject) => {
            timer = setTimeout(() => {
                try { ctl.abort(); } catch { /* already done */ }
                reject(new Error(t('auth.err.timeout')));
            }, REQ_TIMEOUT_MS);
        });
        try {
            return await Promise.race([
                fetch(`${SUPA_URL}${prefix}${path}`, {
                    ...init,
                    signal: ctl.signal,
                    headers: { apikey: SUPA_KEY, Authorization: `Bearer ${token}`, ...JSON_HEADERS, ...((init && init.headers) || {}) },
                }),
                timeout,
            ]);
        } finally {
            if (timer) clearTimeout(timer);
        }
    };
    let r = await attempt();
    /* أي طلب مسجّل بينجح معناه الجلسة شغالة: الشريط اللي اتعرض قبل كده لازم يختفي. */
    if (r.status !== 401 && authed) {
        try { window.dispatchEvent(new Event('azu:session-ok')); } catch { /* SSR */ }
    }
    if (r.status === 401 && authed) {
        /* Renew once, then try the same request again. If the renewal itself fails the
           session is already cleared by forceNewToken's caller path, so the second
           attempt fails fast and the screen shows the sign-in message. */
        try { await forceNewToken(lastToken); } catch { /* fall through to the error below */ }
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
