import React from 'react';
import { readLang, t } from './i18n';

/* Supabase auth via plain REST (no SDK): the publishable key is public by
   design; all reads/writes are gated by Row Level Security server-side. */

/* The live project is the default. A local build can point somewhere else (for screenshots
   and dry runs) with VITE_SUPA_URL and VITE_SUPA_KEY, which CI never sets. */
const ENV = (import.meta as unknown as { env?: Record<string, string | undefined> }).env || {};

/* Build-time lane. 'live' is the default, so a build that sets nothing behaves exactly as before.
   The test lane must never fall back to the live project: when the lane is 'test' it uses only the
   values the build was given, so a missing override fails loudly instead of reading production. */
declare const __AZU_LANE__: string;
declare const __AZU_SUPA_URL__: string;
declare const __AZU_SUPA_KEY__: string;
const _lane = typeof __AZU_LANE__ === 'string' ? __AZU_LANE__ : 'live';
const _url = typeof __AZU_SUPA_URL__ === 'string' ? __AZU_SUPA_URL__ : '';
const _key = typeof __AZU_SUPA_KEY__ === 'string' ? __AZU_SUPA_KEY__ : '';
export const LANE: 'live' | 'test' = _lane === 'test' ? 'test' : 'live';
export const SUPA_URL = LANE === 'test' ? _url : (ENV.VITE_SUPA_URL || 'https://nhufspxzwbtvmamukpoa.supabase.co');
export const SUPA_KEY = LANE === 'test' ? _key : (ENV.VITE_SUPA_KEY || 'sb_publishable_Q0OuPQHYGAb271d0jkxIBw_6yMueXMk');

/* Confirmation emails must return to a live site. The File viewer renders the
   app in a cross-origin iframe that can never receive the token hash, so the
   GitHub Pages site is the only valid landing page. */
const SITE_URL = 'https://darshayoya-darsh.github.io/website/' + (LANE === 'test' ? 'test/' : '');
const REDIRECT_Q = `?redirect_to=${encodeURIComponent(SITE_URL)}`;
export const LS_KEY = LANE === 'test' ? 'azu_test_auth_v1' : 'azu_auth_v1';
const HAS_ACCOUNT_KEY = LANE === 'test' ? 'azu_test_has_account' : 'azu_has_account';

export interface SignupAcad { faculty: string; dept: string; year: string; track: string; gradYear?: string; kind?: 'student' | 'alumni'; type?: string; specialty?: string; rank?: string; }
export interface AuthUser { id: string; email: string; fullName: string; role: string; avatarPath?: string | null; faculty?: string | null; department?: string | null; year?: number | null; track?: string | null; status?: string; supervisor?: boolean;
    /* What the student picked at sign-up, carried on the account itself so it is still there
       when the email is confirmed on another device. */
    signupAcad?: SignupAcad | null;
    /* false when the address was never proven with the code from the confirmation email.
       undefined means the answer is unknown (older profile row), so nothing is shown. */
    emailVerified?: boolean;
    /* أستاذ جامعي: التخصص والدرجة اللي اتكتبوا وقت التسجيل. */
    profSpecialty?: string | null;
    profRank?: string | null; }
export interface AuthSession { access_token: string; refresh_token: string; user: AuthUser; justConfirmed?: boolean; }

let session: AuthSession | null = null;
try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(LS_KEY) : null;
    if (raw) session = JSON.parse(raw);
} catch { session = null; }

const listeners = new Set<() => void>();
function emit() { listeners.forEach((l) => l()); }
/* مستوى تأكيد التوكن من الحمولة (بدون تحقق — التحقق عند السيرفر؛ ده للمقارنة بس). */
function aalOfToken(t?: string | null): string {
    try {
        const part = String(t || '').split('.')[1] || '';
        const b64 = part.replace(/-/g, '+').replace(/_/g, '/');
        const p = JSON.parse(atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4)));
        return p && p.aal ? String(p.aal) : '';
    } catch { return ''; }
}
function setSession(s: AuthSession | null) {
    /* ممنوع النزول من aal2 لـaal1: تاب قديم (أو نداء تجديد بتوكن ما قبل التحقق) كان
       بيستبدل جلسة متحققة بخطوتين بجلسة عادية، فبعد ما المشرف يخلّص خطوة التحقق
       الصلاحيات بتتقفل فجأة ويرجع 403 على الرفع. */
    if (s && session && aalOfToken(session.access_token) === 'aal2' && aalOfToken(s.access_token) !== 'aal2') return;
    session = s;
    try {
        if (s) {
            const { justConfirmed, ...persist } = s; // one-shot flag, never persisted
            localStorage.setItem(LS_KEY, JSON.stringify(persist));
            localStorage.setItem(HAS_ACCOUNT_KEY, '1');
        } else localStorage.removeItem(LS_KEY);
    } catch { /* private mode */ }
    emit();
}

export function clearJustConfirmed() {
    if (session?.justConfirmed) setSession({ ...session, justConfirmed: false });
}

/* The URL-hash token login was removed on purpose: it let a crafted link sign a
   visitor into someone else's session. Confirmation uses the numeric code. */

/* A stored session can go stale when the profile changes server-side (e.g. an
   account is made admin). Re-validate on startup and refresh the profile so
   role changes apply on the next app load, without a sign-out. If the access
   token expired, renew it with the refresh token first. */
function refreshStoredSession() {
    const s = session;
    if (!s) return;
    const applyUser = (at: string, rt: string) =>
        fetch(`${SUPA_URL}/auth/v1/user`, { headers: { apikey: SUPA_KEY, Authorization: `Bearer ${at}` } })
            .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
            .then((u) => loadProfile(at, u))
            .then((u) => { if (session && session.refresh_token === rt) setSession({ access_token: at, refresh_token: rt, user: u }); });
    applyUser(s.access_token, s.refresh_token).catch(() => {
        /* ٢٩ ديسمبر: كان بينادي refreshTokens على طول، فكل تاب بيفتح بيجدّد بنفس
           التوكن بره القفل المشترك — أول واحد بيدوّر التوكن والباقي بياخد invalid
           grant. forceNewToken فيها القفل بين التابات والـsingle-flight والـbackoff. */
        forceNewToken(s.access_token)
            .then((at) => applyUser(at, session?.refresh_token || s.refresh_token))
            .catch((e) => {
                /* جلسة ميتة ≠ شبكة واقعة: رفض الـrefresh token نهائيًا بيقفل الجلسة
                   ويرجّع المستخدم للدخول برسالة، بدل ما يفضل معلّق على شاشة أخطاء. */
                if (tokenRejected(e)) endDeadSession();
                else console.warn('[auth] session kept: refresh failed (network or server), the next request retries');
            });
    });
}

/* Every request to the Supabase REST API carries the signed-in user's token, so
   row-level security sees the student (not the anonymous role). Added once here,
   so each data call does not need to remember it. */
/* Live and test Workers both need the student's token. */
const WORKER_ORIGIN = 'https://azu-science-agent' + (LANE === 'test' ? '-test' : '') + '.darshayoya.workers.dev';

/* الجلسة اتشالت من السيرفر (session_not_found): التوكن لسه مش منتهي لكن الجلسة نفسها
   اتمسحت، فكل طلب بيرجع 401 للأبد. بننضّف الجلسة الميتة وبنرجّع المستخدم لشاشة الدخول
   برسالة، والمسار اللي كان فيه بيفضل زي ما هو عشان يرجع له بعد الدخول. */
/* أي 401 على طلب مشحون بتوكن المستخدم معناه إن السيرفر رفض الجلسة نفسها (اتشالت
   أو التوكن بتاعها مرفوض)، مش إن الطلب غلط. قبل كده كنا بنبص على رد الـWorker بس،
   وردود Supabase (PGRST301 / session_not_found / JWT expired) كانت بتعدي من غير ما
   حد ينضّف الجلسة، فالمشرف يفضل على شاشة مليانة أخطاء من غير ما يعرف يعمل إيه. */
/* جلسة ميتة = السيرفر بيقول إن الجلسة نفسها مش موجودة (اتشالت أو اتلغت). أما
   «jwt expired» و«PGRST301» و«invalid jwt» فدي توكن منتهي قابل للتجديد — لو حسبناها
   جلسة ميتة، أي تأخير في التجديد بيطرد الطالب من غير ما نجرّب نجدّد. */
const DEAD_SESSION_RE = /session_not_found|session_id claim|session from session_id|session_expired|انتهت الجلسة/i;

async function checkDeadSession(res: Response, url: string): Promise<void> {
    /* مسارات الدخول والتوكن مش داخلة هنا: 401 هناك معناه بيانات دخول غلط، مش جلسة ميتة. */
    if (/\/(auth|token|otp|recover|verify)\b/.test(url)) return;
    let body = '';
    try { body = (await res.clone().text()).slice(0, 800); } catch { /* الجسم اتقرأ خلاص */ }
    /* مفيش «أي 401 من rest = جلسة ميتة» تاني: التوكن المنتهي بيرجّع 401 برضه،
       والصح إننا نجرّب نجدّده (api.ts بيعمل كده) مش نطرد الطالب. */
    if (DEAD_SESSION_RE.test(body)) {
        console.warn('[auth] session ended by the server:', res.status, url, body.slice(0, 200));
        endDeadSession();
    }
}

const RETURN_KEY = LANE === 'test' ? 'azu_test_return_to' : 'azu_return_to';

export function endDeadSession(): void {
    try {
        sessionStorage.setItem(SESSION_ENDED_KEY, '1');
        /* المشرف اللي كان بيرفع ملف مايبدأش من الأول: بنحفظ المسار ونرجّعه له بعد الدخول. */
        const h = window.location.hash;
        if (h && h !== '#' && h !== '#/') sessionStorage.setItem(RETURN_KEY, h);
    } catch { /* private mode */ }
    setSession(null);
}

/* بعد دخول ناجح: رجّع المستخدم للمكان اللي الجلسة ماتت وهو فيه. */
function resumeAfterSignIn(): void {
    try {
        const h = sessionStorage.getItem(RETURN_KEY);
        if (!h) return;
        sessionStorage.removeItem(RETURN_KEY);
        if (window.location.hash !== h) window.location.hash = h;
    } catch { /* private mode */ }
}

if (typeof window !== 'undefined' && !(window as unknown as { __azuFetch?: boolean }).__azuFetch) {
    (window as unknown as { __azuFetch?: boolean }).__azuFetch = true;
    const orig = window.fetch.bind(window);
    window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
        if (session && (url.startsWith(`${SUPA_URL}/rest/v1/`) || url.startsWith(`${WORKER_ORIGIN}/`))) {
            const h = new Headers(init?.headers || (typeof input !== 'string' && !(input instanceof URL) ? input.headers : undefined));
            if (!h.has('Authorization') || h.get('Authorization') === `Bearer ${SUPA_KEY}`) {
                let at = session.access_token;
                try { at = await ensureFreshToken(); } catch { /* use the stored token */ }
                h.set('Authorization', `Bearer ${at}`);
                const res = await orig(input, { ...init, headers: h });
                if (res.status === 401) await checkDeadSession(res, url);
                return res;
            }
        }
        return orig(input, init);
    };
}

export function hasAccountFlag(): boolean {
    try { return !!localStorage.getItem(HAS_ACCOUNT_KEY); } catch { return false; }
}

export function useAuth(): AuthSession | null {
    return React.useSyncExternalStore(
        (cb) => { listeners.add(cb); return () => { listeners.delete(cb); }; },
        () => session,
    );
}
export function getAuth(): AuthSession | null { return session; }

/* A dropped connection or a slow answer is retried once, so a student on a weak
   mobile connection is not sent away with an error on the first hiccup. Retrying is
   limited to reads and to the sign-in grant, which can safely be sent twice; anything
   that creates something (sign-up, a code, a password change) is never repeated here. */
async function api(path: string, body?: Record<string, unknown>, token?: string) {
    /* تجديد التوكن مش بيتكرر: التوكن المرفوض مش هينجح في المحاولة التانية، والتكرار
       بيطوّل انتظار الطالب من غير فايدة. الدخول العادي لسه بيتكرر مرة. */
    const tries = path.includes('grant_type=refresh_token') ? 1 : (!body || path.startsWith('/auth/v1/token') ? 2 : 1);
    /* سيرفر بارد (أول طلب بعد سكون) بيرد بعد المهلة، والقراءة اللي بتتقطع مش معناها إن
       الحساب مالوش بيانات. القراءات (GET) بتتعاد مرة واحدة كمان لو القطع كان من المهلة —
       مش لو الشبكة رفضت فورًا، عشان اللي مش متصل ما يستناش ٣٠ ثانية. */
    const idempotent = !body;
    let extra = 0;
    let r: Response | null = null;
    for (let attempt = 1; attempt <= tries + extra; attempt++) {
        const ctl = new AbortController();
        const timer = setTimeout(() => ctl.abort(), 15000);
        try {
            r = await fetch(`${SUPA_URL}${path}`, {
                signal: ctl.signal,
                method: body ? 'POST' : 'GET',
                headers: {
                    apikey: SUPA_KEY,
                    'Content-Type': 'application/json',
                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
                },
                body: body ? JSON.stringify(body) : undefined,
            });
        } catch {
            const timedOut = ctl.signal.aborted;
            if (timedOut && idempotent && extra === 0 && attempt === tries) {
                extra = 1;
                await new Promise((res) => setTimeout(res, 500));
                continue;
            }
            const last = attempt === tries + extra;
            if (last) throw new Error(timedOut ? t('auth.err.timeout') : t('auth.err.offline'));
            await new Promise((res) => setTimeout(res, 700));
        } finally { clearTimeout(timer); }
        if (r) break;
    }
    if (!r) throw new Error(t('auth.err.offline'));
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
        const code = (data.error_code || data.error || '') as string;
        const msg = (data.error_description || data.msg || data.message || '') as string;
        const err = new Error(arError(code, msg, r.status)) as Error & { code?: string; status?: number };
        err.code = code || msg;
        err.status = r.status;
        throw err;
    }
    return data;
}

/* Every failure gets a specific, polite Arabic message. The site never shows
   a raw server message, and "unexpected error" is the last resort only. */
function arError(code: string, msg: string, status = 0): string {
    const m = `${code} ${msg}`.toLowerCase();
    const has = (...k: string[]) => k.some((x) => m.includes(x));
    if (has('invalid login', 'invalid_credentials')) return t('auth.err.credentials');
    if (has('captcha')) return t('auth.err.captcha');
    if (has('user_already', 'already registered', 'already been registered', 'email_exists')) return t('auth.err.exists');
    if (has('email_address_invalid', 'invalid email', 'unable to validate email', 'validate email')) return t('auth.err.email_invalid');
    if (has('pwned', 'breach')) return t('auth.err.pwned');
    if (has('known to be weak', 'easy to guess')) return t('auth.err.pw_common');
    if (has('weak_password', 'at least 6', 'password should', 'password is too')) return t('auth.err.pw_weak');
    if (has('same_password')) return t('auth.err.pw_same');
    /* The project now asks for the current password on every change. */
    if (has('current password', 'current_password')) return t('auth.err.pw_current');
    /* Secure password change is on: a session older than 24 hours cannot set a new
       password without a reauthentication code, which this app does not ask for yet.
       Say plainly that signing out and back in is the way through. */
    if (has('reauthentication_needed', 'requires reauthentication')) return t('auth.err.reauth_needed');
    if (has('email_not_confirmed', 'not confirmed')) return t('auth.err.unconfirmed');
    /* توكن جلسة منتهي بيقول «token is expired»، وكان ده بيتقري كأنه كود أوثنتيكيتر
       منتهي — رسالة مضللة تمامًا في مودال الكود. بنفرّقهم قبل الفرع اللي تحت. */
    if (has('jwt', 'token is expired', 'invalid claim')) return t('auth.err.session_expired');
    if (has('otp_expired', 'token has expired', 'expired')) return t('auth.err.code_expired');
    if (has('otp', 'token', 'verification') && has('invalid', 'not found')) return t('auth.err.code_wrong');
    /* The 60 second wait and the project's hourly cap are different things and get different words:
       in the first case the code did arrive, in the second nothing more can be sent for a while. */
    if (has('for security purposes', 'only request this after')) return t('auth.err.code_sent_wait');
    if (has('email rate limit exceeded')) return t('auth.err.mail_cap');
    if (has('over_email_send_rate_limit', 'email rate limit', 'rate_limit', 'over_request_rate', 'too many')) return t('auth.err.rate');
    if (has('signup_disabled', 'signups not allowed')) return t('auth.err.signup_closed');
    if (has('user_banned', 'banned')) return t('auth.err.banned');
    if (has('user_not_found', 'user not found')) return t('auth.err.no_user');
    if (has('sending confirmation', 'sending email', 'smtp', 'error sending')) return t('auth.err.mail_failed');
    if (status === 429) return t('auth.err.rate');
    if (status >= 500) return t('auth.err.server_busy');
    if (status === 401 || status === 403) return t('auth.err.session_expired');
    return t('auth.err.generic');
}

/* True when the project's own email cap stopped the send, rather than the 60 second wait.
   Same Supabase code for both, so the message is what separates them. */
export function mailCapHit(e: unknown): boolean {
    const x = e as { code?: string; message?: string };
    const s = `${x?.code || ''} ${x?.message || ''}`.toLowerCase();
    return s.includes('email rate limit exceeded') && !s.includes('for security purposes');
}

async function loadProfile(access_token: string, user: { id: string; email?: string; user_metadata?: Record<string, unknown> }): Promise<AuthUser> {
    const meta = (user?.user_metadata || {}) as Record<string, unknown>;
    const str = (v: unknown) => (typeof v === 'string' ? v : '');
    const signupAcad = str(meta.acad_faculty) && str(meta.acad_dept) && str(meta.acad_year)
        ? { faculty: str(meta.acad_faculty), dept: str(meta.acad_dept), year: str(meta.acad_year), track: str(meta.acad_track) }
        : null;
    let role = 'student';
    let fullName = str(meta.full_name);
    let avatarPath: string | null = null;
    let faculty: string | null = null, department: string | null = null, year: number | null = null, track: string | null = null;
    let status = 'active';
    let emailVerified: boolean | undefined;
    /* طلب الـgrant بيبدأ في نفس لحظة قراءة البروفايل بدل ما يستنى وراها بالترتيب:
       المسار الحرج بيقصر بحوالي ٣٠٠ مللي، والقرار النهائي لسه بيتاخد بعد ما نعرف الدور. */
    const grantsP: Promise<unknown> | null = user.email
        ? api(`/rest/v1/admin_grants?email=eq.${encodeURIComponent(user.email)}&select=id&limit=1`, undefined, access_token).catch(() => null)
        : null;
    try {
        const base = 'full_name,role,avatar_path,faculty,department,year,track';
        /* `status` exists after the no-guests migration; before it the first query fails and the plain one is used. */
        const read = async () => {
            try { return await api(`/rest/v1/profiles?id=eq.${user.id}&select=${base},status,email_verified_at`, undefined, access_token); }
            catch {
                try { return await api(`/rest/v1/profiles?id=eq.${user.id}&select=${base},status`, undefined, access_token); }
                catch { return await api(`/rest/v1/profiles?id=eq.${user.id}&select=${base}`, undefined, access_token); }
            }
        };
        let rows: any;
        try { rows = await read(); }
        catch (e) {
            /* محاولة تانية بعد لحظة: الرفض اللحظي في الشبكة مش معناه إن الحساب مالوش بروفايل. */
            await new Promise((r) => setTimeout(r, 700));
            rows = await read();
        }
        if (Array.isArray(rows) && rows[0]) {
            role = rows[0].role || 'student';
            fullName = rows[0].full_name || fullName;
            avatarPath = rows[0].avatar_path || null;
            status = rows[0].status === 'suspended' ? 'suspended' : 'active';
            faculty = rows[0].faculty || null; department = rows[0].department || null; year = rows[0].year || null; track = rows[0].track || null;
            if ('email_verified_at' in rows[0]) emailVerified = !!rows[0].email_verified_at;
        }
    } catch (e: any) {
        /* صف البروفايل ممكن يتأخر لحظة بعد إنشاء الحساب، لكن فشل القراءة نفسها
           (شبكة أو صلاحية) مش معناه «طالب». قبل كده كنا بنسقط على بروفايل طالب
           فاضي، فالأدمن كان بيتحوّل طالب ويقفل من اللوحة من غير أي رسالة. */
        const why = String((e && (e.message || e.code)) || 'profile read failed');
        try { sessionStorage.setItem('azu_profile_err', `${Date.now()} ${why}`); } catch { /* private mode */ }
        console.warn('[auth] profile read failed', why);
        throw new Error(t('auth.err.profile_load'));
    }
    /* A supervisor is a student account with a row in admin_grants. The data gate must let
       them in even when their own academic data is empty, exactly like the database rule,
       so the grant is read once here instead of on every render. */
    let supervisor = false;
    if (role !== 'admin' && grantsP) {
        try {
            const g = await grantsP;
            supervisor = Array.isArray(g) && g.length > 0;
        } catch { /* no grant, or the row is not readable: treated as a student */ }
    }
    return { id: user.id, email: user.email || '', fullName, role, avatarPath, faculty, department, year, track, status, supervisor, signupAcad, emailVerified,
        profSpecialty: str(meta.prof_specialty) || null, profRank: str(meta.prof_rank) || null };
}

/* Sign-in goes through the Worker, which locks an account for fifteen minutes
   after five wrong passwords. Until the Worker that carries that route is
   deployed it answers 404, and sign-in falls back to the project directly, so
   the page keeps working either way. */
export const WORKER_BASE = WORKER_ORIGIN;
/* توكن الجلسة الحالي — بيستخدمه «انشر دلوقتي» عشان يطلب من الـWorker يحدّث الملف فورًا. */
export function currentAccessToken(): string { return session?.access_token || ''; }

/* Renewal goes through the Worker, which records the use and ends a session that
   sat idle for 30 days or lived 90 days. Falls back to the project directly only
   when the Worker cannot be reached or an older deployment does not know the
   route, so a Worker that is down never signs a student out. */
const SESSION_ENDED_KEY = LANE === 'test' ? 'azu_test_session_ended' : 'azu_session_ended';

/* كل نداء شبكة في الملف ده لازم ينتهي بمهلة. من غيرها، Worker معلّق (أو شبكة بتقطع
   في نص الطلب) بيخلّي التجديد مستني للأبد، وزر الحفظ بيفضل واقف على «بيتحفظ…».
   المهلة بتخلّي المسار يكمل للبديل المباشر أو يفشل برسالة واضحة. */
async function fetchT(url: string, init: RequestInit, ms = 8000): Promise<Response> {
    const ctl = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    /* السباق مع مؤقت مقصود: طلب لـWorker ساكت مش بيرجع حتى بعد abort
       (اتأكدت ده على التجريبي: الطلب فضل معلّق أكتر من ٣٠ ثانية بعد الإلغاء).
       فالضمان الحقيقي إن الوعد نفسه ينتهي، مش إن الطلب يتلغي. */
    const timeout = new Promise<never>((_, reject) => {
        timer = setTimeout(() => { try { ctl.abort(); } catch { /* already done */ } reject(new Error('timeout')); }, ms);
    });
    try {
        return await Promise.race([fetch(url, { ...init, signal: ctl.signal }), timeout]);
    } finally {
        if (timer) clearTimeout(timer);
    }
}

async function refreshTokens(refreshToken: string): Promise<Record<string, unknown>> {
    let status = 0;
    let d: Record<string, unknown> | null = null;
    try {
        const r = await fetchT(`${WORKER_BASE}/auth/refresh`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ refresh_token: refreshToken }),
        });
        if (r.status !== 404) { status = r.status; d = await r.json().catch(() => ({})); }
    } catch { /* offline: the direct address below decides */ }
    if (d === null) return api('/auth/v1/token?grant_type=refresh_token', { refresh_token: refreshToken });
    if (d.code === 'session_expired') {
        try { sessionStorage.setItem(SESSION_ENDED_KEY, '1'); } catch { /* private mode */ }
        const e = new Error(t('auth.err.session_ended')) as Error & { code?: string; status?: number };
        e.code = 'session_expired';
        e.status = 401;
        throw e;
    }
    if (status >= 200 && status < 300 && d.session) return d.session as Record<string, unknown>;
    throw apiError(d || {}, status);
}

/* True once, right after a session ended on the server: the sign-in page says why. */
export function takeSessionEnded(): boolean {
    try { const v = sessionStorage.getItem(SESSION_ENDED_KEY); if (v) sessionStorage.removeItem(SESSION_ENDED_KEY); return !!v; } catch { return false; }
}

/* The stored session is re-validated once the Worker address is known, so the
   session-age check applies on the very first load too. */
refreshStoredSession();

/* Error object with the server's own code and status kept on it, so callers can tell
   "the server said no" from "the request never arrived". */
function apiError(d: Record<string, unknown>, status: number): Error & { code?: string; status?: number } {
    const code = String(d?.error_code || d?.code || d?.error || '');
    const msg = String(d?.msg || d?.message || d?.error_description || '');
    const e = new Error(arError(code, msg, status)) as Error & { code?: string; status?: number };
    e.code = `${code} ${msg}`.trim() || `http_${status}`;
    e.status = status;
    return e;
}

async function signInViaWorker(email: string, password: string, captchaToken = ''): Promise<Record<string, unknown> | null> {
    /* محاولتين: أول طلب بعد سكون (سيرفر بارد) ممكن يعدّي المهلة، والتاني بيلاقي
       الاتصال سخن وبينجح — بدل ما الطالب يشوف «مش قادر أوصل للسيرفر» من أول ضغطة. */
    const post = () => fetchT(`${WORKER_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, ...(captchaToken ? { captcha_token: captchaToken } : {}) }),
    }, 12000);
    let r: Response;
    try {
        try { r = await post(); }
        catch { await new Promise((res) => setTimeout(res, 400)); r = await post(); }
    } catch { return null; }
    const d = await r.json().catch(() => ({}));
    if (r.status === 404) return null;
    if (r.ok && d?.session) return d.session as Record<string, unknown>;
    if (d?.code === 'locked') {
        const mins = Math.max(1, Math.ceil((Number(d?.wait) || 0) / 60));
        throw new Error(t('auth.err.locked').replace('{n}', String(mins)));
    }
    if (d?.code === 'busy') throw new Error(t('auth.err.busy_login'));
    throw new Error(arError(String(d?.error_code || ''), String(d?.msg || d?.error || ''), r.status));
}

export async function signIn(email: string, password: string, captchaToken = ''): Promise<AuthUser> {
    const viaWorker = await signInViaWorker(email, password, captchaToken);
    /* The captcha token travels the way Supabase expects it on the direct path,
       for the one case where the Worker cannot be reached at all. */
    const direct = { email, password, ...(captchaToken ? { gotrue_meta_security: { captcha_token: captchaToken } } : {}) };
    const data = (viaWorker || await api('/auth/v1/token?grant_type=password', direct)) as {
        access_token: string; refresh_token: string;
        user: { id: string; email?: string; user_metadata?: Record<string, unknown> };
    };
    const u = await loadProfile(data.access_token, data.user);
    setSession({ access_token: data.access_token, refresh_token: data.refresh_token, user: u });
    resumeAfterSignIn();
    /* The sign-in log is written by the database itself (trigger on auth.sessions),
       so the frontend no longer reports sign-ins. */
    return u;
}

/* Returns 'in' when email confirmation is off (session issued right away),
   'confirm' when the project requires confirming the email first. */
/* Sign-up, password set, password reset and the confirmation resend all go through the
   Worker first: that is where the leaked-password check runs on the server, and where
   the captcha token is added when the project has captcha on. Each one falls back to the
   direct address only when the Worker is unreachable or an older deployment does not
   know the route yet, so a Worker that is down never blocks a student. */
async function authPost(workerPath: string, body: Record<string, unknown>, direct: () => Promise<Record<string, unknown>>): Promise<Record<string, unknown>> {
    let status = 0;
    let d: Record<string, unknown> | null = null;
    try {
        const r = await fetchT(`${WORKER_BASE}${workerPath}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        });
        if (r.status !== 404) { status = r.status; d = await r.json().catch(() => ({})); }
    } catch { /* offline: the direct address below decides */ }
    if (d === null) return direct();
    if (status >= 200 && status < 300) return d || {};
    throw apiError(d || {}, status);
}

async function authWrite(workerPath: string, directPath: string, method: 'PUT' | 'POST', body: Record<string, unknown>, token: string): Promise<void> {
    let status = 0;
    let d: Record<string, unknown> | null = null;
    try {
        const r = await fetch(`${WORKER_BASE}${workerPath}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify(body),
        });
        if (r.status !== 404) { status = r.status; d = await r.json().catch(() => ({})); }
    } catch { /* offline: the direct address below decides */ }
    if (d === null) {
        let r: Response;
        try {
            r = await fetch(`${SUPA_URL}${directPath}`, {
                method,
                headers: { apikey: SUPA_KEY, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
            });
        } catch { throw new Error(t('auth.err.offline')); }
        status = r.status;
        d = await r.json().catch(() => ({}));
    }
    if (status >= 200 && status < 300) return;
    const err = apiError(d || {}, status);
    /* "Secure password change" refuses a session older than 24 hours until the user
       proves it is them again; the screen offers the way through for this one. */
    if (String(d?.error_code || '') === 'reauthentication_needed' || /requires reauthentication/i.test(String(d?.msg || d?.message || ''))) err.code = 'reauth';
    throw err;
}

export async function signUp(fullName: string, email: string, password: string, acad?: SignupAcad, captchaToken = ''): Promise<'in' | 'confirm' | 'exists'> {
    /* account_type: الماهية الستة اللي الشخص بيختارها عند التسجيل (طالب أزهري، طالب بره،
       خريج أزهري، خريج بره، ولي أمر، أستاذ). مفيش فرق في الصلاحيات — بتتسجل للإحصاء
       ولبيانات الخريجين بس. account_kind بيفضل زي ما هو عشان أي كود قديم بيعتمد عليه. */
    const profile = {
        full_name: fullName,
        account_kind: acad?.kind === 'alumni' ? 'alumni' : 'student',
        account_type: acad?.type || (acad?.kind === 'alumni' ? 'alumni_azhar' : 'student_azhar'),
        ...(acad && acad.faculty ? { acad_faculty: acad.faculty, acad_dept: acad.dept, acad_year: acad.year, acad_track: acad.track } : {}),
        /* The year a graduate finished, kept beside the study year (fixed at 4) rather than
           replacing it: the study year is what the bylaw and the level rules read. */
        ...(acad?.gradYear ? { acad_grad_year: acad.gradYear } : {}),
        /* أستاذ جامعي: التخصص والدرجة بيتحفظوا مع بيانات التسجيل، والدالة handle_new_user بتنقلهم للبروفايل. */
        ...(acad?.type === 'professor' && acad.specialty ? { prof_specialty: acad.specialty } : {}),
        ...(acad?.type === 'professor' && acad.rank ? { prof_rank: acad.rank } : {}),
    };
    const data = await authPost(
        `/auth/signup${REDIRECT_Q}`,
        { email, password, data: profile, ...(captchaToken ? { captcha_token: captchaToken } : {}) },
        () => api(`/auth/v1/signup${REDIRECT_Q}`, {
            email, password, data: profile,
            ...(captchaToken ? { gotrue_meta_security: { captcha_token: captchaToken } } : {}),
        }),
    );
    if (data.access_token) {
        const u = await loadProfile(String(data.access_token), data.user as { id: string; email?: string; user_metadata?: Record<string, unknown> });
        setSession({ access_token: String(data.access_token), refresh_token: String(data.refresh_token || ''), user: u });
        return 'in';
    }
    /* For an email that already has a confirmed account Supabase returns a fake user with no identities
       and sends no email. Checked live on 2026-11-30. */
    if (Array.isArray(data.identities) && data.identities.length === 0) return 'exists';
    return 'confirm';
}

export async function refreshSession(): Promise<void> {
    const started = session;
    if (!started) return;
    try {
        const data = await refreshTokens(started.refresh_token);
        const u = await loadProfile(String(data.access_token), data.user as { id: string; email?: string; user_metadata?: Record<string, unknown> });
        setSession({ access_token: String(data.access_token), refresh_token: String(data.refresh_token), user: u });
    } catch (e) { if (tokenRejected(e)) clearSessionIfCurrent(started.refresh_token); }
}

/* Signing out must end the session on the server too: clearing only the browser copy
   leaves a refresh token that keeps working if it was copied. The local session is
   cleared either way, so a failed or slow request never traps the user in. */
export function signOut(): void {
    const s = session;
    setSession(null);
    if (!s?.access_token) return;
    void fetch(`${SUPA_URL}/auth/v1/logout`, {
        method: 'POST',
        headers: { apikey: SUPA_KEY, Authorization: `Bearer ${s.access_token}` },
    }).catch(() => { /* offline: the local session is already gone */ });
}

/* A 401 means the server no longer accepts the token even though the JWT says it is
   still valid (revoked, password changed elsewhere, clock skew). Renew once and retry. */
export async function forceNewToken(rejectedToken?: string): Promise<string> {
    /* ٢٨ ديسمبر: ده كان جذر عاصفة التجديد. كل طلب راجع 401 كان بينداء تجديد لوحده،
       فلو عشر طلبات وقعت في نفس اللحظة (وكلها بتحصل مع بعض في اللوحة) بيبقى فيه عشر
       تجديدات متوازية، وكل تجديد بيدوّر الـrefresh token فيفشل اللي بعده وتخرج الجلسة. */
    const s = session;
    if (!s) throw new Error(t('auth.err.session_expired'));
    /* أهم سطر في العاصفة: لو التوكن اللي اترفض بقى قديم — يعني تاب تاني أو طلب موازي
       جدّد قبله — مفيش أي داعي لطلب شبكة، نرجّع التوكن الجديد اللي في الإيد. */
    if (rejectedToken && s.access_token && s.access_token !== rejectedToken) return s.access_token;
    if (refreshing) return refreshing;
    /* Backoff: تجديدين فاشلين ورا بعض في دقيقة = السيرفر رافض الـrefresh token.
       التكرار مش بيصلّح حاجة، بيزوّد الضغط وبيطوّل العاصفة. */
    if (recentRefreshFailures() >= 2) {
        if (adoptStoredSession(s.refresh_token)) return forceNewToken();
        clearSessionIfCurrent(s.refresh_token);
        throw new Error(t('auth.err.session_expired'));
    }
    refreshing = (async () => {
        /* قفل بين التابات: تاب واحد بس بيجدد، والباقي بيستنى النسخة الجديدة بدل ما يضرب السيرفر. */
        const other = await waitForOtherTabRefresh(s.access_token);
        if (other) return other;
        const gap = refreshGapLeft();
        if (gap > 0) await new Promise((res) => setTimeout(res, gap));
        /* jitter: ٣ تابات بتفيق في نفس اللحظة مش لازم يضربوا السيرفر في نفس الميلي ثانية. */
        await new Promise((res) => setTimeout(res, 40 + Math.random() * 350));
        markRefresh();
        try {
            const data = await refreshTokens(s.refresh_token);
            const u = await loadProfile(String(data.access_token), data.user as { id: string; email?: string; user_metadata?: Record<string, unknown> });
            setSession({ access_token: String(data.access_token), refresh_token: String(data.refresh_token), user: u });
            markRefresh();
            markRefreshOk();
            return String(data.access_token);
        } catch (e) {
            markRefreshFail();
            throw e;
        }
    })().finally(() => { refreshing = null; });
    return refreshing;
}

/* ===== قفل التجديد بين التابات (٢٨ ديسمبر) =====
   القفل في localStorage لأنه بيبان لكل تابات نفس الموقع، ومعاه عدّاد فشل بيوقف
   المحاولات المتكررة اللي بتطوّل العاصفة. */
const REFRESH_LOCK_KEY = 'azu_refresh_lock_v1';
const REFRESH_FAIL_KEY = 'azu_refresh_fail_v1';
const LOCK_STALE_MS = 8000;
const TAB_ID = Math.random().toString(36).slice(2) + Date.now().toString(36);

function lockOwner(): { id: string; at: number } | null {
    try {
        const raw = localStorage.getItem(REFRESH_LOCK_KEY);
        if (!raw) return null;
        const v = JSON.parse(raw) as { id?: string; at?: number };
        if (!v || !v.id || !v.at) return null;
        return { id: String(v.id), at: Number(v.at) };
    } catch { return null; }
}

function tryLock(): void {
    try { localStorage.setItem(REFRESH_LOCK_KEY, JSON.stringify({ id: TAB_ID, at: Date.now() })); } catch { /* storage blocked */ }
}

function recentRefreshFailures(): number {
    try {
        const raw = localStorage.getItem(REFRESH_FAIL_KEY);
        if (!raw) return 0;
        const v = JSON.parse(raw) as { at?: number; count?: number };
        if (!v || !v.at || !v.count) return 0;
        return Date.now() - Number(v.at) < 60000 ? Number(v.count) : 0;
    } catch { return 0; }
}

function markRefreshFail(): void {
    try {
        const n = recentRefreshFailures();
        localStorage.setItem(REFRESH_FAIL_KEY, JSON.stringify({ at: Date.now(), count: n + 1 }));
    } catch { /* storage blocked */ }
}

function markRefreshOk(): void {
    try { localStorage.removeItem(REFRESH_FAIL_KEY); } catch { /* storage blocked */ }
}

/* تاب تاني ماسك القفل؟ نستنى لحد ما يحفظ التوكن الجديد (الـstorage listener بيحدّث
   الجلسة عندنا) بدل ما نعمل تجديد تاني بيفشل. لو مفيش نتيجة في ٦ ثواني بنكمّل بنفسنا. */
async function waitForOtherTabRefresh(token: string): Promise<string> {
    const own = lockOwner();
    if (own && own.id !== TAB_ID && Date.now() - own.at < LOCK_STALE_MS) {
        const deadline = Date.now() + 6000;
        while (Date.now() < deadline) {
            await new Promise((res) => setTimeout(res, 150));
            const cur = session;
            if (cur && cur.access_token && cur.access_token !== token) return cur.access_token;
            const l = lockOwner();
            if (!l || Date.now() - l.at >= LOCK_STALE_MS) break;
        }
    }
    tryLock();
    return '';
}

/* Access tokens live about an hour. Every API call goes through
   ensureFreshToken: it reads the JWT exp, renews with the refresh token when
   expired or within a minute of expiring, dedupes concurrent renewals, and
   drops the session cleanly (back to sign-in) when renewal fails. */
function tokenExp(at: string): number {
    try {
        const p = JSON.parse(atob(at.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
        return typeof p.exp === 'number' ? p.exp : 0;
    } catch { return 0; }
}

let refreshing: Promise<string> | null = null;

/* The server refusing a refresh token for good (as opposed to a network hiccup). Only this
   kind of failure ends the session; anything else keeps it and is retried later. */
function tokenRejected(e: unknown): boolean {
    const err = e as Error & { status?: number; code?: string };
    if (err?.status === 400 || err?.status === 401 || err?.status === 403) return true;
    return /invalid_grant|refresh_token_not_found|already used|invalid refresh token|token has been revoked/i.test(`${err?.code || ''} ${err?.message || ''}`);
}

/* A failed refresh must only end the session it started from. If the token changed
   while the request was in flight (another tab or a parallel call rotated it), the
   current session is newer and has to stay: clearing it here is what dropped a
   student back to the guest page right after signing in. */
function clearSessionIfCurrent(refreshToken: string | undefined) {
    if (session && refreshToken && session.refresh_token === refreshToken) {
        /* السبب لازم يبان في الكونسول: من غيره الخروج الصامت مش بيتشخص. */
        console.warn('[auth] session cleared: the server rejected the refresh token');
        /* ٢٩ ديسمبر: مسار «السيرفر رفض توكن التحديث» كان بيمسح الجلسة في صمت،
           فالطالب بيقع على صفحة الزائر من غير رسالة. SessionExpired.tsx بيسمع
           للحدث ده، وكان بيتبعت من api.ts على 401 بس. */
        try { window.dispatchEvent(new Event('azu:session-expired')); } catch { /* بيئة من غير window */ }
        /* ولو الإمساك حصل وقت التحميل، الشريط لسه مش متحمّل فمش هيسمع الحدث.
           بنسجّل العلم عشان SessionExpired يقراه أول ما يتركّب. */
        try { sessionStorage.setItem('azu_session_expired', '1'); } catch { /* تخزين مقفول */ }
        setSession(null);
    }
}

/* تاب تاني أو نسخة تانية من الموقع ممكن تكون جدّدت التوكن، فالملف المحفوظ بيبقى أحدث
   من اللي في الذاكرة. قبل ما نخرج المستخدم بنقرا المحفوظ: لو فيه توكن مختلف بنتبنّاه
   بدل ما نمسح الجلسة. اللي مرفوض من السيرفر مش بنستخدمه أبدًا — بنستخدم بس اللي
   السيرفر نفسه كتبه بعد تجديد ناجح. */
function adoptStoredSession(usedRefreshToken?: string): boolean {
    try {
        const raw = localStorage.getItem(LS_KEY);
        if (!raw) return false;
        const next = JSON.parse(raw) as AuthSession;
        if (!next || !next.access_token || !next.refresh_token) return false;
        if (next.refresh_token === usedRefreshToken) return false;
        if (next.refresh_token === session?.refresh_token) return false;
        session = next;
        emit();
        return true;
    } catch { return false; }
}

/* ٢٧ ديسمبر: عاصفة تجديد — اتسجّل ٣١٦ تجديد توكن في ثانية واحدة لحساب واحد،
   فـGoTrue حدّ الطلبات ورجّع 5xx وظهر «الخدمة مشغولة» في خطوة الأوثنتيكيتور.
   القفل هنا مشترك بين التابات (localStorage) وبيمنع أي تجديدين أقل من ٥ ثواني. */
const REFRESH_AT_KEY = 'azu_refresh_at_v1';
const MIN_REFRESH_GAP_MS = 5000;
function refreshGapLeft(): number {
    try {
        const at = Number(localStorage.getItem(REFRESH_AT_KEY) || 0);
        if (!Number.isFinite(at) || at <= 0) return 0;
        return Math.max(0, MIN_REFRESH_GAP_MS - (Date.now() - at));
    } catch { return 0; }
}
function markRefresh(): void {
    try { localStorage.setItem(REFRESH_AT_KEY, String(Date.now())); } catch { /* storage blocked */ }
}

export async function ensureFreshToken(): Promise<string> {
    const s = session;
    if (!s) throw new Error(t('auth.err.session_expired'));
    const exp = tokenExp(s.access_token);
    if (exp && exp - Date.now() / 1000 > 60) return s.access_token;
    if (!refreshing) {
        refreshing = (async () => {
            /* المسافة الإلزامية: لو تاب تاني جدّد قبلنا بلحظات، نستنى الدور بدل ما نضرب السيرفر. */
            const gap = refreshGapLeft();
            if (gap > 0) await new Promise((res) => setTimeout(res, gap));
            markRefresh();
            let lastErr: unknown = null;
            /* Two attempts: a dropped connection on mobile data must not end the session. */
            for (let attempt = 1; attempt <= 2; attempt++) {
                try {
                    const data = await refreshTokens(s.refresh_token);
                    const u = await loadProfile(String(data.access_token), data.user as { id: string; email?: string; user_metadata?: Record<string, unknown> });
                    /* Another tab may have rotated the token while this one was waiting:
                       keep whichever copy is newer instead of overwriting it. */
                    const now = session;
                    if (now && now.refresh_token && now.refresh_token !== s.refresh_token && tokenExp(now.access_token) > tokenExp(String(data.access_token))) {
                        return now.access_token;
                    }
                    setSession({ access_token: String(data.access_token), refresh_token: String(data.refresh_token), user: u });
                    markRefresh();
                    return String(data.access_token);
                } catch (e) {
                    lastErr = e;
                    if (tokenRejected(e)) break;
                    if (attempt < 2) await new Promise((res) => setTimeout(res, 900));
                }
            }
            if (tokenRejected(lastErr)) {
                /* قبل الخروج: لو تاب تاني جدّد التوكن، نستخدم اللي حفظه ونجرّب مرة واحدة. */
                if (adoptStoredSession(s.refresh_token)) return ensureFreshToken();
                clearSessionIfCurrent(s.refresh_token);
                throw new Error(t('auth.err.session_expired'));
            }
            /* Offline or a slow server: the session stays, the call fails, the next one retries. */
            throw new Error(t('auth.err.offline'));
        })().finally(() => { refreshing = null; });
    }
    return refreshing;
}

/* Two tabs (or a tab and the installed app) share one stored session. Without this,
   the second tab keeps an old refresh token and, once rotation invalidates it, ends
   up signing the whole browser out. Adopt whatever the other tab saved. */
if (typeof window !== 'undefined') {
    window.addEventListener('storage', (ev) => {
        if (ev.key !== LS_KEY) return;
        try {
            const next = ev.newValue ? JSON.parse(ev.newValue) as AuthSession : null;
            if (!next) { if (session) { session = null; emit(); } return; }
            if (next.refresh_token && next.refresh_token !== session?.refresh_token) { session = next; emit(); }
        } catch { /* a malformed value is ignored; the next write fixes it */ }
    });
    /* Renew in the background before the token is needed: every ten minutes while the
       page is open, and again whenever the tab comes back to the front, so a tab left
       in the background overnight is never the one holding a stale token. */
    const renewIfDue = () => {
        const s = session;
        if (!s) return;
        const exp = tokenExp(s.access_token);
        if (exp && exp - Date.now() / 1000 < 900) ensureFreshToken().catch(() => { /* keeps the session */ });
    };
    window.setInterval(renewIfDue, 10 * 60 * 1000);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') renewIfDue(); });
}

/* ---------- Profile avatar (Supabase Storage, private bucket) ----------
   Bucket 'avatars' is private with owner-only RLS: a student can read and
   write only <their-uid>/ inside it. Reads therefore need the session token;
   photos are never reachable by link. */

const AVATAR_BUCKET = 'avatars';

export async function uploadAvatar(blob: Blob): Promise<string> {
    if (!session) throw new Error(t('auth.err.session_expired'));
    const path = `${session.user.id}/avatar.webp`;
    const at = await ensureFreshToken();
    const r = await fetch(`${SUPA_URL}/storage/v1/object/${AVATAR_BUCKET}/${path}`, {
        method: 'POST',
        headers: { apikey: SUPA_KEY, Authorization: `Bearer ${at}`, 'Content-Type': 'image/webp', 'x-upsert': 'true' },
        body: blob,
    });
    if (!r.ok) {
        /* Say why, in words a student can act on, instead of one vague sentence.
           The UI turns these codes into bilingual text. */
        const body = await r.json().catch(() => null) as { code?: string; message?: string } | null;
        const code = body?.code || '';
        const msg = body?.message || '';
        if (code === 'NoSuchBucket' || /bucket not found/i.test(msg)) throw new Error('AVATAR_STORAGE_DOWN');
        if (r.status === 413 || /exceeded the maximum allowed size/i.test(msg)) throw new Error('AVATAR_TOO_BIG');
        if (r.status === 415 || /mime/i.test(msg)) throw new Error('AVATAR_TYPE');
        if (r.status === 401 || r.status === 403 || code === 'AccessDenied') throw new Error('AVATAR_AUTH');
        throw new Error('AVATAR_FAILED');
    }
    if (session.user.avatarPath && session.user.avatarPath !== path) dropAvatarUrl(session.user.avatarPath);
    dropAvatarUrl(path);
    await saveAvatarPath(path);
    return path;
}

export async function removeAvatar(): Promise<void> {
    if (!session || !session.user.avatarPath) return;
    const path = session.user.avatarPath;
    dropAvatarUrl(path);
    const at = await ensureFreshToken();
    await fetch(`${SUPA_URL}/storage/v1/object/${AVATAR_BUCKET}/${path}`, {
        method: 'DELETE',
        headers: { apikey: SUPA_KEY, Authorization: `Bearer ${at}` },
    }).catch(() => {});
    await saveAvatarPath(null);
}

async function saveAvatarPath(path: string | null): Promise<void> {
    if (!session) return;
    const row = path ? await profileSave({ p_avatar_path: path }) : await profileSave({}, ['avatar_path']);
    if (!session) return;
    setSession({ ...session, user: { ...session.user, avatarPath: row.avatar_path } });
}

/* The account language is a profile field like any other. */
export async function saveProfileLang(lang: 'ar' | 'en'): Promise<void> {
    if (!session) return;
    await profileSave({ p_lang: lang });
}

/* Object URLs hold the decoded image in memory until they are revoked. The map used to
   grow forever, so every avatar ever opened stayed in memory for the life of the tab. */
const avatarCache = new Map<string, string>();
const AVATAR_CACHE_MAX = 24;

function dropAvatarUrl(path: string) {
    const old = avatarCache.get(path);
    if (!old) return;
    avatarCache.delete(path);
    try { URL.revokeObjectURL(old); } catch { /* already revoked */ }
}

function keepAvatarUrl(path: string, url: string) {
    dropAvatarUrl(path);
    avatarCache.set(path, url);
    if (avatarCache.size <= AVATAR_CACHE_MAX) return;
    const oldest = avatarCache.keys().next();
    if (!oldest.done) dropAvatarUrl(oldest.value);
}

export async function fetchAvatarUrl(path: string): Promise<string | null> {
    if (!session) return null;
    const key = `${path}`;
    const hit = avatarCache.get(key);
    if (hit) return hit;
    try {
        const at = await ensureFreshToken();
        const r = await fetch(`${SUPA_URL}/storage/v1/object/${AVATAR_BUCKET}/${path}`, {
            headers: { apikey: SUPA_KEY, Authorization: `Bearer ${at}` },
        });
        if (!r.ok) return null;
        const url = URL.createObjectURL(await r.blob());
        keepAvatarUrl(key, url);
        return url;
    } catch { return null; }
}

/* Resend the signup confirmation email (current account model keeps email
   confirmation until the reference-list model is decided). */
export async function resendConfirmation(email: string, captchaToken = ''): Promise<void> {
    await authPost(
        '/auth/resend',
        { type: 'signup', email, ...(captchaToken ? { captcha_token: captchaToken } : {}) },
        () => api(`/auth/v1/resend${REDIRECT_Q}`, { type: 'signup', email, ...(captchaToken ? { gotrue_meta_security: { captcha_token: captchaToken } } : {}) }),
    );
}

/* Confirm a new account with the numeric code from the signup email. On
   success Supabase returns a session, so the student is signed in at once. */
export async function verifyCode(email: string, code: string): Promise<AuthUser> {
    const data = await api('/auth/v1/verify', { type: 'signup', email, token: code.replace(/\s+/g, '') });
    const u = await loadProfile(data.access_token, data.user);
    setSession({ access_token: data.access_token, refresh_token: data.refresh_token, user: u, justConfirmed: true });
    return u;
}

/* ---------- Proving the address after sign-up ----------
   Sign-up does not wait for an email any more, so the address is proven later.
   Both calls go through the Worker: the first asks Supabase for the code (it
   travels on whatever sender the project has configured), the second records in
   our own row that the code was accepted, so the notice goes away on every
   device. Neither call can block an account. */
export async function sendVerifyCode(captchaToken = ''): Promise<void> {
    if (!session) throw new Error('no session');
    const at = await ensureFreshToken();
    const r = await fetch(`${WORKER_BASE}/auth/verify/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${at}` },
        body: JSON.stringify({ captcha_token: captchaToken }),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) {
        const e = apiError(d || {}, r.status) as Error & { wait?: number };
        if (d && typeof d.wait === 'number') e.wait = d.wait;
        throw e;
    }
    if (d && d.ok === false) {
        const e = apiError({ error_code: String(d.code || 'send_failed') }, 429) as Error & { wait?: number };
        if (typeof d.wait === 'number') e.wait = d.wait;
        throw e;
    }
}

export async function verifyEmailCode(code: string): Promise<void> {
    const s = session;
    if (!s) throw new Error('no session');
    const d = await api('/auth/v1/verify', { type: 'email', email: s.user.email, token: code.replace(/\s+/g, '') });
    const token = String(d?.access_token || '');
    if (token) {
        const u = await loadProfile(token, d.user as { id: string; email?: string; user_metadata?: Record<string, unknown> });
        setSession({ access_token: token, refresh_token: String(d?.refresh_token || ''), user: { ...u, emailVerified: true } });
    }
    try {
        await fetch(`${WORKER_BASE}/auth/verify/mark`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${token || (await ensureFreshToken())}` },
        });
    } catch { /* the code was already accepted; the flag is only the notice */ }
    const cur = session;
    if (cur && cur.user.emailVerified !== true) setSession({ ...cur, user: { ...cur.user, emailVerified: true } });
}

/* ---------- Profile writes ----------
   Every student profile write goes through the database function public.profile_save.
   Identity comes from the session inside the database, every field is validated there,
   and the saved row comes back so the screen follows the database instead of guessing.
   There is no direct PATCH fallback: if the function is missing, saving fails and says so. */
export interface SavedProfile {
    id: string; full_name: string | null; faculty: string | null; department: string | null;
    year: number | null; track: string | null; lang: string | null; avatar_path: string | null;
}

const PROFILE_MSG: Record<string, [string, string]> = {
    'سجّل دخولك أولًا': ['Your session expired. Sign in again.', 'جلستك انتهت. سجّل دخولك تاني.'],
    'الحساب غير متاح': ['This account is not available right now. Contact the platform team.', 'الحساب ده مش متاح دلوقتي. كلّم فريق المنصة.'],
    'الاسم غير مقبول': ['Enter your full name in 2 to 80 characters, without links or symbols.', 'اكتب اسمك الكامل من حرفين لـ80 حرف، بدون روابط أو رموز.'],
    'بيانات الكلية غير مقبولة': ['The faculty value is not accepted. Choose it again from the list.', 'بيانات الكلية مش مقبولة. اختارها تاني من القايمة.'],
    'بيانات القسم غير مقبولة': ['The department value is not accepted. Choose it again from the list.', 'بيانات القسم مش مقبولة. اختارها تاني من القايمة.'],
    'بيانات الشعبة غير مقبولة': ['The track value is not accepted. Choose it again from the list.', 'بيانات الشعبة مش مقبولة. اختارها تاني من القايمة.'],
    'اللغة غير مقبولة': ['That language is not supported.', 'اللغة دي مش مدعومة.'],
    'السنة غير مقبولة': ['Choose the academic year from 1 to 4.', 'اختار السنة الدراسية من 1 لـ4.'],
    'مسار الصورة غير مقبول': ['Could not save the photo. Try uploading it again.', 'مش قادرين نحفظ الصورة. جرّب ترفعها تاني.'],
    'طلب غير صالح': ['Could not save. Refresh the page and try again.', 'مش قادرين نحفظ. اعمل تحديث للصفحة وجرّب تاني.'],
};

function profileErr(raw: string): string {
    const ar = readLang() === 'ar';
    const hit = PROFILE_MSG[raw.trim()];
    if (hit) return ar ? hit[1] : hit[0];
    return ar ? 'مش قادرين نحفظ بياناتك دلوقتي. جرّب تاني.' : 'Could not save your details right now. Try again.';
}

async function profileSave(args: Record<string, unknown>, clear: string[] = []): Promise<SavedProfile> {
    if (!session) throw new Error(profileErr('سجّل دخولك أولًا'));
    const at = await ensureFreshToken();
    let r: Response;
    try {
        r = await fetch(`${SUPA_URL}/rest/v1/rpc/profile_save`, {
            method: 'POST',
            headers: { apikey: SUPA_KEY, Authorization: `Bearer ${at}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...args, p_clear: clear }),
        });
    } catch {
        throw new Error(readLang() === 'ar'
            ? 'مش قادرين نوصل للسيرفر. اتأكد من النت وجرّب تاني.'
            : t('auth.err.offline'));
    }
    if (!r.ok) {
        const body = await r.json().catch(() => ({} as Record<string, unknown>));
        const msg = String((body as Record<string, unknown>).message || (body as Record<string, unknown>).details || (body as Record<string, unknown>).hint || '');
        throw new Error(profileErr(msg));
    }
    return r.json();
}

/* Account page: save name and academic data on the student's own profile row. */
export async function updateProfile(fields: { fullName?: string; faculty?: string | null; department?: string | null; year?: number | null; track?: string | null }): Promise<void> {
    if (!session) throw new Error(profileErr('سجّل دخولك أولًا'));
    const args: Record<string, unknown> = {};
    const clear: string[] = [];
    if (fields.fullName !== undefined) args.p_full_name = fields.fullName;
    if (fields.faculty !== undefined) { if (fields.faculty === null) clear.push('faculty'); else args.p_faculty = fields.faculty; }
    if (fields.department !== undefined) { if (fields.department === null) clear.push('department'); else args.p_department = fields.department; }
    if (fields.year !== undefined) { if (fields.year === null) clear.push('year'); else args.p_year = fields.year; }
    if (fields.track !== undefined) { if (fields.track === null) clear.push('track'); else args.p_track = fields.track; }
    const row = await profileSave(args, clear);
    if (!session) return;
    setSession({
        ...session,
        user: {
            ...session.user,
            fullName: row.full_name || '',
            faculty: row.faculty,
            department: row.department,
            year: row.year,
            track: row.track,
            avatarPath: row.avatar_path,
        },
    });
}

export async function changePassword(newPassword: string, currentPassword?: string): Promise<void> {
    if (!session) throw new Error(t('auth.err.session_expired'));
    const at = await ensureFreshToken();
    await authWrite(
        '/auth/password',
        '/auth/v1/user',
        'PUT',
        currentPassword ? { password: newPassword, current_password: currentPassword } : { password: newPassword },
        at,
    );
}

/* True when the password change was refused only because the session is old. */
export function isReauthError(e: unknown): boolean {
    return !!e && typeof e === 'object' && (e as { code?: string }).code === 'reauth';
}

/* ---------- Mandatory TOTP step for the super admin ----------
   The database only treats a session as super when its token is aal2 and the
   authenticator code was verified within the last hour (see is_super() in
   db/2026-11-28-super-mfa.sql). These helpers drive the UI side of that. */
const MFA_WINDOW_S = 3600;
const MFA_TAB_KEY = LANE === 'test' ? 'azu_test_mfa_tab' : 'azu_mfa_tab';

function claims(at: string): any {
    try { return JSON.parse(atob(at.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))); } catch { return {}; }
}
function totpTime(at: string): number {
    const c = claims(at);
    if (c.aal !== 'aal2' || !Array.isArray(c.amr)) return 0;
    const t = c.amr.filter((a: any) => a?.method === 'totp').map((a: any) => Number(a.timestamp) || 0);
    return t.length ? Math.max(...t) : 0;
}
/* True when this admin must still enter an authenticator code now. A new
   browser tab or window always asks again, even inside the hour. */
/* مستوى تأكيد الجلسة الحالية: 'aal2' لو اتأكدت بخطوتين، 'aal1' لو لسه. */
export function sessionAal(): string {
    return session ? String(claims(session.access_token).aal || '') : '';
}

export function needsMfa(s: AuthSession | null): boolean {
    if (!s || s.user.role !== 'admin') return false;
    /* جلسة منتهية = مفيش تحقق ممكن. البوابة كانت بتظهر في الحالة دي فوق صفحة الدخول
       برسالة متناقضة («اكتب الكود» و«الكود مش هيتحقق»)، والمطلوب إنه يسجّل دخول. */
    const c = claims(s.access_token);
    const exp = Number(c.exp) || 0;
    if (!exp || exp * 1000 <= Date.now() + 5000) return false;
    const t = totpTime(s.access_token);
    if (!t || Date.now() / 1000 - t > MFA_WINDOW_S) return true;
    try { return sessionStorage.getItem(MFA_TAB_KEY) !== String(t); } catch { return true; }
}
function markTabVerified(at: string) {
    try { sessionStorage.setItem(MFA_TAB_KEY, String(totpTime(at))); } catch { /* private mode */ }
    emit();
}
export interface MfaState { factorId: string | null; }
export async function mfaStatus(): Promise<MfaState> {
    const s = session; if (!s) throw new Error(t('auth.err.session_expired'));
    const u = await api('/auth/v1/user', undefined, s.access_token);
    const f = (u.factors || []).find((x: any) => x.factor_type === 'totp' && x.status === 'verified');
    return { factorId: f ? f.id : null };
}
export async function mfaEnroll(): Promise<{ id: string; qr: string; secret: string }> {
    const s = session; if (!s) throw new Error(t('auth.err.session_expired'));
    const d = await api('/auth/v1/factors', { factor_type: 'totp', friendly_name: `azu-${Date.now()}` }, s.access_token);
    /* Supabase returns the QR as an unencoded svg data URI, which some browsers
       (Brave on Android) refuse to draw. Re-encode the svg safely. */
    let qr = String(d.totp?.qr_code || '');
    const i = qr.indexOf('<svg');
    if (i >= 0) qr = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(qr.slice(i));
    return { id: d.id, qr, secret: d.totp?.secret || '' };
}
export async function mfaVerify(factorId: string, code: string, opts?: { signIn?: boolean }): Promise<void> {
    const s = session; if (!s) throw new Error(t('auth.err.session_expired'));
    const ch = await api(`/auth/v1/factors/${factorId}/challenge`, {}, s.access_token);
    let d: any;
    try { d = await api(`/auth/v1/factors/${factorId}/verify`, { challenge_id: ch.id, code: code.trim() }, s.access_token); }
    catch (e: any) {
        if (/invalid|mfa_verification/i.test(String(e.code || ''))) throw new Error('The code is wrong or has expired. Enter the current code from your authenticator app.');
        throw e;
    }
    const u = await loadProfile(d.access_token, d.user || (await api('/auth/v1/user', undefined, d.access_token)));
    setSession({ access_token: d.access_token, refresh_token: d.refresh_token, user: u });
    markTabVerified(d.access_token);
}

/* ---------- Forgot password (code by email, same style as the signup code) ---------- */
/* Supabase answers the same way whether or not the email has an account. */
export async function requestPasswordReset(email: string, captchaToken = ''): Promise<void> {
    await authPost(
        '/auth/recover',
        { email, ...(captchaToken ? { captcha_token: captchaToken } : {}) },
        () => api(`/auth/v1/recover${REDIRECT_Q}`, { email, ...(captchaToken ? { gotrue_meta_security: { captcha_token: captchaToken } } : {}) }),
    );
}
/* Checks the emailed code. Returns a short-lived token and does NOT sign the visitor in yet:
   the new password is set first, so a rejected password does not burn the code. */
export async function verifyResetCode(email: string, code: string): Promise<{ at: string; rt: string }> {
    const data = await api('/auth/v1/verify', { type: 'recovery', email, token: code.replace(/\s+/g, '') });
    return { at: data.access_token as string, rt: data.refresh_token as string };
}
export async function setNewPasswordWithToken(tk: { at: string; rt: string }, newPassword: string): Promise<AuthUser> {
    const token = tk.at;
    /* الحفظ الأول: ده الطلب اللي بيهم الطالب. قبل كده كان فيه GET زيادة بالتوكن،
       ولو الـGET اترفض بـ401 كانت الصفحة تقول «الجلسة انتهت» من غير ما نعرف
       هو الرفض من الـGET ولا من الحفظ نفسه. */
    await authWrite('/auth/password', '/auth/v1/user', 'PUT', { password: newPassword }, token);
    const u = await api('/auth/v1/user', undefined, token);
    const prof = await loadProfile(token, u);
    setSession({ access_token: token, refresh_token: tk.rt, user: prof });
    return prof;
}
/* After a password change, end the sessions on every other device so an old session
   cannot keep working with the old password. Best effort: the password is already
   changed, so a failure here must not be shown as a failed reset. */
export async function signOutOtherDevices(accessToken: string): Promise<boolean> {
    try {
        const r = await fetch(`${SUPA_URL}/auth/v1/logout?scope=others`, { method: 'POST', headers: { apikey: SUPA_KEY, Authorization: `Bearer ${accessToken}` } });
        return r.ok;
    } catch { return false; }
}

/* Ends every session on the account, this browser included: the server revokes all
   refresh tokens, and the local copy is cleared either way so the page cannot stay
   signed in on a token the server no longer honours. */
export async function signOutAllDevices(): Promise<boolean> {
    const s = session;
    if (!s?.access_token) return false;
    let ok = false;
    try {
        const r = await fetch(`${SUPA_URL}/auth/v1/logout?scope=global`, {
            method: 'POST',
            headers: { apikey: SUPA_KEY, Authorization: `Bearer ${s.access_token}` },
        });
        ok = r.ok;
    } catch { ok = false; }
    setSession(null);
    return ok;
}
