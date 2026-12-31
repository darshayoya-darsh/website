import { ensureFreshToken, SUPA_URL, SUPA_KEY } from './auth';
import { FACULTIES, DEPARTMENTS, PROGRAMS, YEAR_NAMES } from './data';
import { pickLang } from './labels';
import { COMMITTEES } from './newtabs';

/* إشعارات لوحة الإشراف — طبقة الاتصال بالخادم.
   القائمة بتتحسب في قاعدة البيانات بصلاحيات كل أدمن (admin_notif_feed)،
   وعلامة القراءة بتتخزن لكل أدمن لوحده (admin_notif_reads).
   مفيش أي إشعار بيتبعت لحد مش من حقه: النطاق بيتحدد في القاعدة نفسها. */

export const ADMIN_NOTIF_CHANGED = 'azu-admin-notif-changed';
export function adminNotifChanged() { try { window.dispatchEvent(new Event(ADMIN_NOTIF_CHANGED)); } catch { /* بيئة بلا window */ } }

export interface AdminNotifRow {
    notif_key: string;
    kind: string;
    tab: string;
    meta: Record<string, unknown>;
    created_at: string;
    is_read: boolean;
}

export interface AdminNotifState { is_admin: boolean; unread: number }

async function rpc<T>(name: string, body: Record<string, unknown> = {}): Promise<T> {
    const token = await ensureFreshToken();
    const r = await fetch(`${SUPA_URL}/rest/v1/rpc/${name}`, {
        method: 'POST',
        headers: { apikey: SUPA_KEY, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
    });
    if (!r.ok) {
        const d = await r.json().catch(() => ({}));
        throw new Error(typeof d.message === 'string' ? d.message : 'Something went wrong. Try again.');
    }
    return r.json();
}

export function adminNotifState(): Promise<AdminNotifState> {
    return rpc<AdminNotifState>('admin_notif_state');
}

export function adminNotifFeed(limit = 40): Promise<AdminNotifRow[]> {
    return rpc<AdminNotifRow[]>('admin_notif_feed', { p_limit: limit });
}

export function adminNotifMarkRead(keys: string[]): Promise<number> {
    if (!keys.length) return Promise.resolve(0);
    return rpc<number>('admin_notif_mark_read', { p_keys: keys });
}

export function adminNotifMarkAll(): Promise<number> {
    return rpc<number>('admin_notif_mark_all_read');
}

/* ---------- ذاكرة سريعة: هل الحساب ده أدمن؟ ----------
   عشان الجرس يظهر فورًا مع أول رسم للصفحة، بنحتفظ بالإجابة لكل حساب في المتصفح
   وبنجددها من القاعدة في الخلفية. */
const flagKey = (uid: string) => `azu_admin_flag_${uid}`;

export function cachedAdminFlag(uid: string | undefined | null): boolean | null {
    if (!uid) return null;
    try {
        const v = localStorage.getItem(flagKey(uid));
        return v === '1' ? true : v === '0' ? false : null;
    } catch { return null; }
}

export function rememberAdminFlag(uid: string | undefined | null, isAdmin: boolean): void {
    if (!uid) return;
    try { localStorage.setItem(flagKey(uid), isAdmin ? '1' : '0'); } catch { /* وضع خاص */ }
}

/* ---------- النصوص ----------
   أسماء الكليات والأقسام من نفس مصدر بيانات الموقع، واللغة تتبع سويتش الموقع. */

const facLabel = (id?: unknown): string => {
    const f = FACULTIES.find((x) => x.id === id);
    return f ? pickLang(`${f.en} — ${f.city}`, `${f.ar} — ${f.city === 'Cairo' ? 'القاهرة' : 'أسيوط'}`) : (typeof id === 'string' && id ? id : '—');
};

const deptLabel = (id?: unknown): string => {
    const d = DEPARTMENTS.find((x) => x.id === id) || PROGRAMS.find((x) => x.id === id);
    return d ? pickLang(d.en, d.ar) : (typeof id === 'string' && id ? id : '—');
};

const yearLabel = (y?: unknown): string => (typeof y === 'number' && YEAR_NAMES[y] ? YEAR_NAMES[y] : '—');

const str = (v: unknown): string => (typeof v === 'string' ? v : v === null || v === undefined ? '' : String(v));

export interface AdminNotifText { icon: string; tag: string; title: string; body: string }

export function adminNotifText(r: AdminNotifRow): AdminNotifText {
    const m = r.meta || {};
    switch (r.kind) {
        case 'grant_request': {
            const add = str(m.action) === 'add';
            return {
                icon: 'shield',
                tag: pickLang('Approval request', 'طلب موافقة'),
                title: add ? pickLang('Appoint a supervisor', 'تعيين مشرف') : pickLang('Remove a supervisor', 'إزالة مشرف'),
                body: [
                    str(m.target_email),
                    facLabel(m.faculty),
                    m.track ? deptLabel(m.track) : '',
                    m.year ? yearLabel(m.year) : '',
                    str(m.requester) ? pickLang(`from ${str(m.requester)}`, `من ${str(m.requester)}`) : '',
                ].filter(Boolean).join(' · '),
            };
        }
        case 'grant_result': {
            const ok = str(m.status) === 'approved';
            return {
                icon: ok ? 'check' : 'close',
                tag: pickLang('Request result', 'نتيجة طلب'),
                title: ok ? pickLang('Your request was approved', 'طلبك اتوافق عليه') : pickLang('Your request was rejected', 'طلبك اترفض'),
                body: [str(m.target_email), facLabel(m.faculty), m.track ? deptLabel(m.track) : ''].filter(Boolean).join(' · '),
            };
        }
        case 'change_request': {
            const from = [facLabel(m.faculty), deptLabel(m.department), yearLabel(m.year)].filter(Boolean).join(' · ');
            const to = [
                m.req_faculty ? facLabel(m.req_faculty) : '',
                m.req_department ? deptLabel(m.req_department) : '',
                m.req_year ? yearLabel(m.req_year) : '',
            ].filter(Boolean).join(' · ');
            return {
                icon: 'cap',
                tag: pickLang('Data change', 'تعديل بيانات'),
                title: str(m.student) || str(m.email) || pickLang('A student', 'طالب'),
                body: to ? `${from} → ${to}` : from,
            };
        }
        case 'inbox': {
            const k = str(m.kind);
            const tag = k === 'report' ? pickLang('Report', 'بلاغ') : k === 'suggestion' ? pickLang('Suggestion', 'اقتراح') : pickLang('Message', 'رسالة');
            return {
                icon: 'mail',
                tag,
                title: str(m.name) || pickLang('New message', 'رسالة جديدة'),
                body: str(m.subject) || '',
            };
        }
        case 'suggestion':
            return {
                icon: 'megaphone',
                tag: pickLang('Suggestion', 'اقتراح'),
                title: str(m.title) || pickLang('New suggestion', 'اقتراح جديد'),
                body: str(m.ref),
            };
        case 'comment_report':
            return {
                icon: 'users',
                tag: pickLang('Reported comment', 'تعليق عليه بلاغ'),
                title: str(m.body) || '',
                body: pickLang(
                    `${Number(m.reports) || 1} report${Number(m.reports) === 1 ? '' : 's'}`,
                    `${Number(m.reports) || 1} بلاغ`,
                ),
            };
        case 'activity_review': {
            /* ٣١ ديسمبر: النشاط اللي اتبعت للمراجعة — الضغط عليه بيفتح تاب
               الأنشطة على النشاط نفسه (meta.activity_id). */
            const com = COMMITTEES.find((c) => c.id === str(m.committee));
            return {
                icon: 'megaphone',
                tag: pickLang('Activity review', 'مراجعة نشاط'),
                title: pickLang('An activity is waiting for your review', 'نشاط مستني مراجعتك'),
                body: [
                    /* ٣١ ديسمبر: عنوان النشاط بلغة الواجهة — meta فيها الاتنين. */
                    pickLang(str(m.title_en) || str(m.title), str(m.title_ar) || str(m.title)),
                    com ? pickLang(com.en, com.ar) : '',
                    str(m.owner) ? pickLang(`from ${str(m.owner)}`, `من ${str(m.owner)}`) : '',
                ].filter(Boolean).join(' · '),
            };
        }
        case 'feedback_down':
            return {
                icon: 'spark',
                tag: pickLang('Assistant feedback', 'تقييم المساعد'),
                title: str(m.question) || '',
                body: str(m.comment) || '',
            };
        default:
            return { icon: 'bell', tag: pickLang('Admin notice', 'تنبيه إداري'), title: pickLang('Something needs your review', 'فيه حاجة محتاجة مراجعتك'), body: '' };
    }
}
