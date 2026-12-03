import { ensureFreshToken, SUPA_URL, SUPA_KEY } from './auth';

/* الإشعارات — طبقة الاتصال بالخادم.
   القراءة والتحديد عبر دوال قاعدة البيانات، والإرسال اليدوي للسوبر أدمن فقط. */

/* حدث داخلي: تغيّر عدد غير المقروء (يحدّث الجرس فورًا). */
export const NOTIF_CHANGED = 'azu-notif-changed';
export function notifChanged() { try { window.dispatchEvent(new Event(NOTIF_CHANGED)); } catch { /* بيئة بلا window */ } }

export interface NotifRow {
    id: number;
    created_at: string;
    source: string;
    event_key: string | null;
    title: string;
    body: string;
    link: string | null;
    is_read: boolean;
}

export interface NotifSettings { daily_cap: number; digest_enabled: boolean }

/* أسماء الأحداث كما تظهر للطالب. */
export const NOTIF_EVENT_AR: Record<string, string> = {
    file: 'ملف جديد',
    schedule: 'جدول جديد',
    schedule_change: 'تعديل في الجدول',
    scholarship: 'منحة دراسية',
    opportunity: 'فرصة',
    news: 'خبر',
    research: 'مصدر بحثي',
    lab: 'محاكاة معملية',
    course: 'مقرر دراسي',
    program_open: 'فتح البرنامج',
    manual: 'إشعار من الإدارة',
    digest: 'ملخص أسبوعي',
};

export function notifEventAr(k: string | null): string {
    return (k && NOTIF_EVENT_AR[k]) || 'إشعار';
}

async function rest(path: string, init?: RequestInit, authed = true): Promise<Response> {
    const token = authed ? await ensureFreshToken() : SUPA_KEY;
    const r = await fetch(`${SUPA_URL}/rest/v1${path}`, {
        ...init,
        headers: { apikey: SUPA_KEY, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...((init && init.headers) || {}) },
    });
    if (!r.ok) {
        const d = await r.json().catch(() => ({}));
        throw new Error(d.message || 'حدث خطأ. أعد المحاولة.');
    }
    return r;
}

export async function notifFeed(limit = 50): Promise<NotifRow[]> {
    const r = await rest('/rpc/notif_feed', { method: 'POST', body: JSON.stringify({ p_limit: limit }) });
    return r.json();
}

export async function notifUnread(): Promise<number> {
    const r = await rest('/rpc/notif_unread', { method: 'POST', body: '{}' });
    return r.json();
}

export async function notifMarkRead(ids: number[]): Promise<number> {
    if (!ids.length) return 0;
    const r = await rest('/rpc/notif_mark_read', { method: 'POST', body: JSON.stringify({ p_ids: ids }) });
    return r.json();
}

/* إرسال يدوي — مقبول من السوبر أدمن فقط (تتحقق منه قاعدة البيانات). */
export async function notifSend(f: { title: string; body: string; link: string | null; faculty: string | null; department: string | null; year: number | null }): Promise<number> {
    const r = await rest('/rpc/notif_send', {
        method: 'POST',
        body: JSON.stringify({ p_title: f.title, p_body: f.body, p_link: f.link, p_faculty: f.faculty, p_department: f.department, p_year: f.year }),
    });
    return r.json();
}

export async function notifSettingsGet(): Promise<NotifSettings> {
    const r = await rest('/notify_settings?select=daily_cap,digest_enabled&id=eq.true');
    const rows = await r.json();
    return rows[0] || { daily_cap: 5, digest_enabled: true };
}

export async function notifSettingsSave(p: Partial<NotifSettings>): Promise<void> {
    await rest('/notify_settings?id=eq.true', { method: 'PATCH', body: JSON.stringify(p), headers: { Prefer: 'return=minimal' } });
}

/* تاريخ مقروء بالعربية. */
export function notifWhen(iso: string): string {
    const d = new Date(iso);
    const now = Date.now();
    const diff = Math.max(0, now - d.getTime());
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'الآن';
    if (mins < 60) return `قبل ${mins} دقيقة`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `قبل ${hrs} ساعة`;
    const days = Math.floor(hrs / 24);
    if (days < 7) return `قبل ${days} يوم`;
    try {
        return d.toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });
    } catch {
        return d.toISOString().slice(0, 10);
    }
}
