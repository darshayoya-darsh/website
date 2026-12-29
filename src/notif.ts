import { ensureFreshToken, SUPA_URL, SUPA_KEY, LANE } from './auth';
import { swScriptUrl } from './pwa';
import { pickLang } from './labels';
import { readLang } from './i18n';
import { NTF_AR, NOTIF_EVENT_AR } from './ar3';
import { rest } from './api';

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
export const NOTIF_EVENT_LABEL: Record<string, string> = {
    file: 'New file',
    schedule: 'New schedule',
    schedule_change: 'Schedule change',
    exam: 'Exam reminder',
    scholarship: 'Scholarship',
    opportunity: 'Opportunity',
    news: 'News',
    research: 'Research source',
    lab: 'Lab simulation',
    course: 'Course',
    program_open: 'Programme open',
    manual: 'Message from admin',
    digest: 'Weekly digest',
    'weekly.fixed': 'Weekly reminder',
    suggestion: 'Update on your suggestion',
    'alumni.contact': 'Contact request',
    'alumni.signup': 'New graduate',
    'quiz.daily': 'Term of the day',
};

/* النصوص المولّدة: بتتحسب وقت العرض من مفتاح الإشعار، مش وقت الإنشاء،
   عشان الإشعار القديم يتبع لغة الواجهة الحالية. */
const NOTIF_TEXT: Record<string, { en: { title: string; body: string }; ar: { title: string; body: string } }> = {
    'quiz.daily': {
        en: {
            title: 'Term of the day from the dictionary',
            body: 'A term from your department is waiting. Open the dictionary and answer — points count on the leaderboard.',
        },
        ar: {
            title: 'سؤال النهارده من المعجم',
            body: 'عندك مصطلح من قسمك مستني إجابة. افتح المعجم وجاوب — النقط بتتحسب في لوحة الصدارة.',
        },
    },
};

export function notifText(k: string | null, field: 'title' | 'body', fallback: string): string {
    const row = k ? NOTIF_TEXT[k] : undefined;
    return row ? pickLang(row.en[field], row.ar[field]) : fallback;
}

export function notifEventAr(k: string | null): string {
    const en = (k && NOTIF_EVENT_LABEL[k]) || 'Notification';
    const ar = (k && NOTIF_EVENT_AR[k]) || NTF_AR.eventFallback;
    return pickLang(en, ar);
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


/* عدد الحسابات اللي هتستقبل الإشعار بالنطاق المختار (بند ٣: ملخص أثر قبل الإرسال). */
export async function notifAudience(faculty: string | null, department: string | null, year: number | null): Promise<number> {
    const r = await rest('/rpc/notif_audience_count', { method: 'POST', body: JSON.stringify({ p_faculty: faculty, p_department: department, p_year: year }) }, true);
    const j = await r.json().catch(() => 0);
    return Number(j || 0);
}

export async function notifSettingsGet(): Promise<NotifSettings> {
    const r = await rest('/notify_settings?select=daily_cap,digest_enabled&id=eq.true');
    const rows = await r.json();
    return rows[0] || { daily_cap: 5, digest_enabled: true };
}

export async function notifSettingsSave(p: Partial<NotifSettings>): Promise<void> {
    await rest('/notify_settings?id=eq.true', { method: 'PATCH', body: JSON.stringify(p), headers: { Prefer: 'return=minimal' } });
}

export interface WeeklyNotice { enabled: boolean; weekday: number; at_time: string; tz: string; title: string; body: string; first_at: string }
export async function weeklyGet(): Promise<WeeklyNotice> {
    const r = await rest('/weekly_notice?id=eq.true&select=enabled,weekday,at_time,tz,title,body,first_at');
    const rows = await r.json();
    if (!rows[0]) throw new Error('Not set up.');
    return rows[0];
}
export async function weeklySave(p: Partial<WeeklyNotice>): Promise<void> {
    await rest('/weekly_notice?id=eq.true', { method: 'PATCH', body: JSON.stringify(p), headers: { Prefer: 'return=minimal' } });
}

/* ---------- إشعارات مجدولة (مرة واحدة، بجمهور ووقت ومنطقة زمنية) ---------- */
export interface ScheduledNotif {
    id: number; created_at: string; title: string; body: string; link: string | null;
    faculty: string | null; department: string | null; year: number | null;
    send_at: string; tz: string; status: 'pending' | 'sent' | 'canceled'; sent_at: string | null;
}
export interface ScheduledInput {
    title: string; body: string; link: string | null;
    faculty: string | null; department: string | null; year: number | null;
    send_at: string; tz: string;
}
export async function schedList(): Promise<ScheduledNotif[]> {
    const r = await rest('/scheduled_notifications?select=id,created_at,title,body,link,faculty,department,year,send_at,tz,status,sent_at&order=send_at.desc&limit=50');
    return r.json();
}
export async function schedCreate(p: ScheduledInput): Promise<number> {
    const r = await rest('/scheduled_notifications', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify(p) });
    const rows = await r.json();
    return rows[0] ? rows[0].id : 0;
}
/* الإلغاء مسموح قبل الإرسال فقط؛ الصف المُرسل يبقى سجل. */
/* بيرجّع عدد الصفوف اللي اتلغت فعلًا. لو الصف اتبعت أو اتلغى قبل كده، شرط status=eq.pending
   مش هيلاقي حاجة؛ الشاشة لازم تقول "مفيش حاجة اتغيرت" بدل ما تدّعي إنه اتلغى. */
export async function schedCancel(id: number): Promise<number> {
    const r = await rest(`/scheduled_notifications?id=eq.${id}&status=eq.pending`, { method: 'PATCH', body: JSON.stringify({ status: 'canceled' }), headers: { Prefer: 'return=representation' } });
    const rows = await r.json();
    return Array.isArray(rows) ? rows.length : 0;
}

/* تعديل ميعاد إشعار مجدول لسه ما اتبعتش (نفس شرط الإلغاء: status=pending بس).
   بيرجّع عدد الصفوف اللي اتغيّرت فعلًا، عشان الشاشة تفرّق بين "اتغيّر" و"مفيش حاجة اتغيرت". */
export async function schedReschedule(id: number, sendAtIso: string, tz: string): Promise<number> {
    const r = await rest(`/scheduled_notifications?id=eq.${id}&status=eq.pending`, {
        method: 'PATCH',
        body: JSON.stringify({ send_at: sendAtIso, tz }),
        headers: { Prefer: 'return=representation' },
    });
    const rows = await r.json();
    return Array.isArray(rows) ? rows.length : 0;
}
/* آخر إشعار أسبوعي اتجدول. ده وقت الجدولة مش وقت الإرسال: عمود pushed_at
   مش متاح للقراءة من المتصفح، فالشاشة لازم تقول "اتجدول" مش "اتبعت". */
export async function weeklyLastScheduled(): Promise<string | null> {
    try {
        const r = await rest('/notifications?event_key=eq.weekly.fixed&status=eq.live&select=created_at&order=created_at.desc&limit=1');
        const rows = await r.json();
        return rows[0] ? rows[0].created_at : null;
    } catch { return null; }
}

/* ---------- إشعارات الموبايل (Web Push) ---------- */
/* المفتاح العام بيخص الـWorker اللي هيبعت: الحي ليه مفتاحه، والتجريبي ليه مفتاح
   منفصل اتولّد ليه لوحده (٢٩ ديسمبر) عشان نقدر نختبر الإشعارات على التجريبي من غير
   ما ننقل مفتاح الحي الخاص لأي مكان تاني. المفتاح العام مش سر. */
export const VAPID_PUBLIC = LANE === 'test'
    ? 'BPo0q_yUs-WWMoCilh1L6tyaXxlg2Bc7eomqs3bOwdh-W3u9yN4AvYhl40qJhrK2TSj7rJlV4_lchPVVc28Ah00'
    : 'BE9iHffFKw1mMrfdcua6-9w8optKVpw0W9mN5PP01pi4FOkzHYxhgfQvAVzE-E0j5iWeqmZpeRwkN61fz32WklE';

export function pushSupported(): boolean {
    return typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

export function isBrave(): boolean {
    const nav = navigator as unknown as { brave?: { isBrave?: () => Promise<boolean> } };
    return !!(nav && nav.brave && typeof nav.brave.isBrave === 'function');
}

export function isIOS(): boolean {
    const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
    return /iPad|iPhone|iPod/.test(ua);
}

export function isStandalone(): boolean {
    if (typeof window === 'undefined') return false;
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || (navigator as unknown as { standalone?: boolean }).standalone === true;
}

function b64ToBytes(b: string): ArrayBuffer {
    const pad = '='.repeat((4 - (b.length % 4)) % 4);
    const raw = atob((b + pad).replace(/-/g, '+').replace(/_/g, '/'));
    const out = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out.buffer;
}

async function swReg(): Promise<ServiceWorkerRegistration> {
    const base = (import.meta as unknown as { env: { BASE_URL: string } }).env.BASE_URL || '/';
    /* نفس اسم النسخة اللي pwa.ts بيسجّل بيه، عشان ما يبقاش فيه تسجيلين لنفس النطاق. */
    const reg = await navigator.serviceWorker.register(swScriptUrl(), { scope: base });
    await navigator.serviceWorker.ready;
    return reg;
}

export async function pushCurrent(): Promise<'off' | 'on' | 'blocked' | 'unsupported'> {
    if (!pushSupported()) return 'unsupported';
    /* حدّث الـ service worker لو فيه نسخة قديمة مسجّلة. */
    navigator.serviceWorker.getRegistration().then((r) => r && r.update()).catch(() => { /* صامت */ });
    if (Notification.permission === 'denied') return 'blocked';
    try {
        const reg = await navigator.serviceWorker.getRegistration();
        const sub = reg ? await reg.pushManager.getSubscription() : null;
        return sub ? 'on' : 'off';
    } catch { return 'off'; }
}

export type PushResult = 'on' | 'blocked' | 'unsupported' | 'noservice' | 'error';
export type PushPhase = 'ask' | 'worker' | 'subscribe' | 'save';

/* أي خطوة في المتصفح ممكن تتعلّق من غير رد (خصوصًا لو خدمة الإشعارات مقفولة)،
   فبنحط سقف زمني وبنرجّع رسالة مفهومة بدل ما الزرار يفضل معلّق. */
function withTimeout<T>(p: Promise<T>, ms: number, label: string): Promise<T> {
    return Promise.race([
        p,
        new Promise<T>((_, reject) => setTimeout(() => reject(new Error('timeout:' + label)), ms)),
    ]);
}

export async function pushOn(onPhase?: (p: PushPhase) => void): Promise<PushResult> {
    if (!pushSupported()) return 'unsupported';
    if (Notification.permission === 'denied') return 'blocked';
    onPhase?.('ask');
    let perm: NotificationPermission;
    try {
        perm = await withTimeout(Notification.requestPermission(), 60000, 'ask');
    } catch { return 'blocked'; }
    if (perm !== 'granted') return 'blocked';
    let sub: PushSubscription;
    try {
        onPhase?.('worker');
        const reg = await withTimeout(swReg(), 15000, 'worker');
        onPhase?.('subscribe');
        sub = await withTimeout(reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(VAPID_PUBLIC) }), 20000, 'subscribe');
    } catch {
        /* أي فشل هنا معناه إن المتصفح/الجهاز مش قادرين يعملوا اشتراك إشعارات
           (Brave بيوقف خدمة الإشعارات افتراضيًا، أو الجهاز بلا خدمات Google، أو إذن مرفوض). */
        return 'noservice';
    }
    const j = sub.toJSON();
    onPhase?.('save');
    try {
        await rest('/push_subscriptions', {
            method: 'POST',
            headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
            body: JSON.stringify([{ endpoint: j.endpoint, p256dh: j.keys?.p256dh, auth_key: j.keys?.auth, user_agent: navigator.userAgent.slice(0, 180) }]),
        });
    } catch {
        /* الاشتراك في المتصفح اتكوّن لكن السيرفر ما اتعرفش عليه. لو سيبناها، الشاشة
           هتقول "مفعّل" والمستخدم مش هيوصله إشعار. بنلغي الاشتراك المحلي. */
        await sub.unsubscribe().catch(() => { /* صامت */ });
        return 'error';
    }
    return 'on';
}

export async function pushOff(): Promise<void> {
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = reg ? await reg.pushManager.getSubscription() : null;
    if (!sub) return;
    const endpoint = sub.endpoint;
    await sub.unsubscribe().catch(() => { /* صامت */ });
    await rest('/push_subscriptions?endpoint=eq.' + encodeURIComponent(endpoint), { method: 'DELETE', headers: { Prefer: 'return=minimal' } }).catch(() => { /* صامت */ });
}

/* Readable date and relative time, English. */
export function notifWhen(iso: string): string {
    const d = new Date(iso);
    const now = Date.now();
    const diff = Math.max(0, now - d.getTime());
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return pickLang('Just now', NTF_AR.justNow);
    if (mins < 60) return pickLang(`${mins} minute${mins === 1 ? '' : 's'} ago`, NTF_AR.mins.replace('{n}', String(mins)));
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return pickLang(`${hrs} hour${hrs === 1 ? '' : 's'} ago`, NTF_AR.hours.replace('{n}', String(hrs)));
    const days = Math.floor(hrs / 24);
    if (days < 7) return pickLang(`${days} day${days === 1 ? '' : 's'} ago`, NTF_AR.days.replace('{n}', String(days)));
    try {
        return d.toLocaleDateString(readLang() === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { year: 'numeric', month: 'long', day: 'numeric' });
    } catch {
        return d.toISOString().slice(0, 10);
    }
}
