import { ensureFreshToken, SUPA_URL, SUPA_KEY, WORKER_BASE, currentAccessToken } from './auth';
import { rest, rpc } from './api';
import { currentLang } from './labels';

/* Admin portal API: scoped admins manage course files; the super admin also
   manages the grants themselves. Metadata calls go to PostgREST under the
   caller's own JWT so Row Level Security enforces scope server-side; the
   binary itself moves through the Cloudflare Worker, which owns the B2 key. */

const WORKER = WORKER_BASE;

/* 'section' = مشرف قسم (أكاديمك/ريسرش/سكولارشيبس/اكتيفيتيز/خريجين/تولز). الصلاحيات القديمة زي ما هي.
   Scope = المستويات اللي شاشة «إضافة مشرف» بتعرضها، وده مفتاح LEVEL_INFO في AdminPage.
   GrantScope = كل قيمة ممكن ترجع في عمود scope من قاعدة البيانات، وبتزيد:
   'committee' (منصب أنشطة/أمين لجنة، بيتكتب من شاشة المراقبين ومسار family_officer)،
   و'item' و'all' (عنصر جوه قسم، ومنصب على كل الأقسام). النوع القديم كان بيدّعي إن
   الأربعة دول بس، فـtsc كان بيرفض مقارنة scope === 'committee' في AdminPage —
   وأي «إصلاح» بحذف المقارنة بيرجّع عيب اختفاء مناصب الأنشطة من قايمة المشرفين. */
export type Scope = 'cohort' | 'track' | 'faculty' | 'section';
export type GrantScope = Scope | 'committee' | 'item' | 'all';

/* هل قاعدة البيانات دي فيها عمود can_publish؟ */
export let publishColumn = true;
export const canPublishColumn = () => publishColumn;

export interface Grant {
    id: number;
    email: string;
    scope: GrantScope;
    faculty: string;
    category: 'basic' | 'special';
    track: string | null;
    year: number | null;
    perms: 'full' | 'upload_only';
    /* ٢٧ ديسمبر: حذف منفصل عن النشر. العمود موجود على التجريبي؛ على الحي لسه،
       والقراءة بتتعامل مع غيابه زي can_publish. */
    can_publish?: boolean;
    /* القسم والعنصر جوه القسم لمشرفي الأقسام الجديدة. */
    section?: string | null;
    item?: string | null;
    /* تابات اللوحة المسموحة له. null = مفيش تحديد = كل التابات زي الأصل. */
    tabs?: string[] | null;
    /* ٢٨ ديسمبر: نوع التعيين ولجنته (مناصب الأنشطة). قاعدة قديمة مفيهاش
       الأعمدة دي → القيمة undefined وكل الحسابات القديمة زي ما هي. */
    kind?: string | null;
    committee?: string | null;
    /* ٢٩ ديسمبر: الصلاحيات اللي المنصب بيحددها (الأنشطة). */
    can_create?: boolean;
    can_delete?: boolean;
    can_review?: boolean;
}

export interface FileRow {
    id: number;
    faculty: string;
    category: 'basic' | 'special';
    department: string;
    year: number;
    course_code: string;
    title: string;
    kind: string;
    size_bytes: number;
    status: string;
    created_at: string;
    ext?: string | null;
    sort_order?: number;
}

/* بند ٩: أرقام نظرة عامة من القاعدة (مش من أول ٣٠٠ ملف). */
export type OverviewCounts = { files_scope: number; files_week: number; team: number; pending: number; by_kind: { kind: string; n: number }[]; by_faculty: { faculty: string; n: number }[] };
/* لوحة الأرقام: بنقرا الحسابات مرة واحدة ونجمّعها في المتصفح، فالأرقام دايمة
   متطابقة مع profiles من غير ما نحتاج RPC جديد على قاعدة الحي. */
export type StatRow = { account_type: string | null; faculty: string | null; department: string | null };
export async function adminStats(): Promise<StatRow[]> {
    /* prof_rank is not a column of profiles (it lives in the auth metadata), and one
       unknown column makes PostgREST refuse the whole request, so this tab used to
       fail with "the numbers could not be loaded" every time. */
    const r = await rest('/profiles?select=account_type,faculty,department&limit=5000');
    if (!r.ok) throw new Error('stats');
    return r.json();
}

/* مقياس التقديرات: القراءة للكل، والحفظ للسوبر أدمن (RLS). */
export type GradeRow = { letter: string; label_en: string | null; label_ar: string | null; pts: number; min_pct: number; pos: number };
export async function listGradeScale(): Promise<GradeRow[]> {
    /* الأعمدة الحقيقية في الجدول: points و min_percent. الأسماء القديمة (pts / min_pct / pos)
       كانت بترجع 400 على الحي، فالمقياس الموجود في القاعدة عمره ما اتطبق. */
    /* ٢٧ ديسمبر: قاعدة التجريبي لسه بأسماء الأعمدة القديمة (pts / min_pct)، فطلب
       points بيرجّع 400 ويفضّل المقياس فاضي. بنجرّب الأسماء الجديدة الأول، ولو
       فشلت نقرا القديمة — الاتنين بيشتغلوا من غير ما نغيّر قاعدة. */
    type RawGrade = { letter: string; label_en: string | null; label_ar: string | null; points?: number | string; pts?: number | string; min_percent?: number | string; min_pct?: number | string };
    let raw: RawGrade[] = [];
    try {
        const r = await rest('/grade_scale?select=letter,label_en,label_ar,points,min_percent&order=min_percent.desc&limit=200');
        raw = await r.json() as RawGrade[];
    } catch {
        try {
            const r2 = await rest('/grade_scale?select=letter,label_en,label_ar,pts,min_pct&order=min_pct.desc&limit=200');
            raw = await r2.json() as RawGrade[];
        } catch { return []; }
    }
    return raw.map((x, i) => ({
        letter: x.letter, label_en: x.label_en, label_ar: x.label_ar,
        pts: Number(x.points ?? x.pts ?? 0), min_pct: Number(x.min_percent ?? x.min_pct ?? 0), pos: i,
    }));
}
export async function saveGradeScale(rows: { letter: string; pts: number; min_pct: number }[]): Promise<void> {
    for (const row of rows) {
        await rest(`/grade_scale?letter=eq.${encodeURIComponent(row.letter)}`, {
            method: 'PATCH',
            body: JSON.stringify({ points: row.pts, min_percent: row.min_pct }),
            headers: { Prefer: 'return=minimal' },
        });
    }
}

/* تقرير البحث من غير نتيجة: آخر 500 تسجيل، والتجميع في المتصفح. */
export type SearchMissRow = { term: string; lang: string | null; faculty: string | null; created_at: string };
export interface WeeklyMiss { week_start: string; total: number; top: { term: string; n: number }[]; created_at: string }
export async function weeklyMissReport(): Promise<WeeklyMiss | null> {
    try {
        const rows = await rpc<WeeklyMiss[]>('search_misses_weekly_last', {});
        return Array.isArray(rows) && rows[0] ? rows[0] : null;
    } catch { return null; }
}
export async function listSearchMisses(): Promise<SearchMissRow[]> {
    /* نفس بوابة التقرير الأسبوعي (search_misses_list → is_super)، عشان العدّاد والتقرير
       مايتناقضوش زي ما حصل: القايمة كانت بترجع ٠ من تحت RLS والتقرير يقول ١. */
    const r = await rest('/rpc/search_misses_list', { method: 'POST', body: '{}' });
    const d = await r.json();
    return (Array.isArray(d) ? d : []) as SearchMissRow[];
}

export async function adminOverview(): Promise<OverviewCounts> {
    const r = await rest('/rpc/admin_overview', { method: 'POST', body: '{}' });
    if (!r.ok) throw new Error('overview');
    return r.json();
}

/* The Arabic column used to hold the English words, so every Arabic screen showed
   "Past exam" and "Lecture". Both names are kept and the screen picks by language. */
export const FILE_KINDS: { id: string; en: string; ar: string }[] = [
    { id: 'exam', en: 'Past exam', ar: 'امتحان سابق' },
    { id: 'lecture', en: 'Lecture', ar: 'محاضرة' },
    { id: 'slides', en: "Doctor's slides", ar: 'سلايدات الدكتور' },
    { id: 'book', en: 'Faculty book', ar: 'كتاب الكلية' },
    { id: 'other', en: 'Other', ar: 'أخرى' },
];

/* The four buttons inside every course page; file kind ids map to them. */
export const COURSE_BUTTONS: { kind: string; res: string; en: string; ar: string }[] = [
    { kind: 'exam', res: 'exams', en: 'Past exams', ar: 'امتحانات سابقة' },
    { kind: 'lecture', res: 'lectures', en: 'Lectures', ar: 'المحاضرات' },
    { kind: 'slides', res: 'slides', en: "Doctor's slides", ar: 'سلايدات الدكتور' },
    { kind: 'book', res: 'book', en: 'Faculty book', ar: 'كتاب الكلية' },
];

export const courseLabel = (c: [string, string]) => (c[0] ? `${c[0]} ${c[1]}` : c[1]);


const ACCEPT_EXT = /\.(pdf|docx?|pptx?|xlsx?|jpe?g|png|webp)$/i;

/* Every call renews the access token first (ensureFreshToken); a 401 after a
   fresh token means the session is truly dead — the auth layer has already
   dropped it and the app returns to sign-in. */
/* RLS returns the caller's own grants; the super admin sees all of them. */
export async function myGrants(): Promise<Grant[]> {
    /* بند ٦: عمود can_publish موجود على التجربة بس لحد ما يتشغّل على الحي.
       لو القاعدة مش فيها العمود، الطلب بيرجع خطأ — بنمسك الخطأ هنا ونقرا من غيره،
       وبنعتبر النشر متاح زي الأصل. (rest() بيرمي استثناء على أي رد مش ناجح،
       فالفallback لازم يكون try/catch، مش فحص r.ok.) */
    const cols = 'id,email,scope,faculty,category,track,year,perms';
    /* عمود tabs زي can_publish: موجود على التجريبي، ولو مش موجود على القاعدة بنقرا من غيره. */
    const q = (withPub: boolean, withSection = true, withTabs = false, withPost = false) => `/admin_grants?select=${cols}${withPost ? ',kind,committee' : ''}${withPub ? ',can_publish' : ''}${withSection ? ',section,item' : ''}${withTabs ? ',tabs' : ''}&order=created_at.desc&limit=500`;
    if (publishColumn) {
        try {
            const r = await rest(q(true, true, true, true));
            return (await r.json()) as Grant[];
        } catch { /* kind/committee أو tabs مش موجودين على القاعدة دي */ }
        try {
            const r = await rest(q(true, true, true));
            return (await r.json()) as Grant[];
        } catch { /* عمود tabs مش موجود على القاعدة دي */ }
    }
    if (publishColumn) {
        try {
            const r = await rest(q(true));
            return (await r.json()) as Grant[];
        } catch { /* section/item أو can_publish مش موجودين على القاعدة دي */ }
        try {
            const r = await rest(q(true, false));
            return (await r.json()) as Grant[];
        } catch {
            /* العمود مش موجود على القاعدة دي — من غير ما نعرض رسالة الخطأ للمستخدم. */
            publishColumn = false;
        }
    }
    try {
        const r = await rest(q(false, false));
        const rows = (await r.json()) as Grant[];
        return rows.map((x) => ({ ...x, can_publish: true }));
    } catch {
        throw new Error('grants');
    }
}

/* بند ١٤ (٢٩ ديسمبر): بوابة الأدوات في مكان واحد.
   بترجّع null معناها «كل الأدوات»، أو قايمة معرّفات الأدوات المسموحة.
   قاعدة عدم الكسر: صف قسمه 'tools' من غير أداة محددة (أو مشرف مالوش صف أدوات أصلاً)
   بياخد كل الأدوات — مفيش حد وصوله بيقل. */
export function toolAccess(grants: Grant[]): string[] | null {
    const rows = grants.filter((x) => x.section === 'tools');
    if (!rows.length) return null;
    if (rows.some((x) => !x.item)) return null;
    return Array.from(new Set(rows.map((x) => String(x.item))));
}

export async function addGrant(g: Omit<Grant, 'id'>): Promise<void> {
    await rest('/admin_grants', { method: 'POST', body: JSON.stringify(g) });
}
/* ٢٨ ديسمبر: منصب الأنشطة بتاع المستخدم الحالي. أمين اللجنة بيشوف لجنته بس،
   ومقرر الأسرة بيشوف كل اللجان. قراءة منفصلة عن myGrants عشان أي قاعدة لسه
   مفيهاش أعمدة kind/committee متكسرش اللوحة كلها. */
export interface ActivityPost {
    faculty: string | null;
    position?: string | null;
    /* null = كل لجان الكلية (مقرر/مقرر مساعد الأسرة). */
    committee: string | null;
    scope: 'faculty' | 'committee';
    create: boolean;
    publish: boolean;
    review: boolean;
    remove: boolean;
}

export async function myActivityPost(myEmail?: string | null): Promise<ActivityPost | null> {
    const me = (myEmail || '').trim().toLowerCase();
    if (!me) return null;
    try {
        /* ٣١ ديسمبر: can_delete وposition بقوا أعمدة حقيقية (هجرة 2026-12-31).
           لو القاعدة لسه مفيهاش العمود، بنقرا من غيره بدل ما الصفحة تتكسر. */
        const sel = 'email,kind,scope,faculty,committee,can_create,can_publish,can_review,can_delete,position';
        let r = await rest(`/admin_grants?select=${sel}&order=created_at.desc&limit=50`);
        if (!r.ok) r = await rest('/admin_grants?select=email,kind,scope,faculty,committee,can_create,can_publish,can_review&order=created_at.desc&limit=50');
        const rows = (await r.json()) as { email?: string; kind?: string; scope?: string; faculty?: string | null; committee?: string | null; can_create?: boolean; can_publish?: boolean; can_review?: boolean; can_delete?: boolean; position?: string | null }[];
        /* السوبر أدمن بيقرا كل الصفوف، فالفلترة بالإيميل مش اختيارية. */
        const mine = (Array.isArray(rows) ? rows : []).filter((x) => x.kind === 'family_officer' && (x.email || '').toLowerCase() === me);
        if (!mine.length) return null;
        const head = mine.find((x) => x.scope === 'faculty') || mine.find((x) => x.scope === 'committee');
        if (!head) return null;
        return {
            faculty: head.faculty || null,
            committee: head.scope === 'faculty' ? null : (head.committee || null),
            scope: head.scope === 'faculty' ? 'faculty' : 'committee',
            create: mine.some((x) => !!x.can_create),
            publish: mine.some((x) => !!x.can_publish),
            review: mine.some((x) => !!x.can_review),
            /* ٣١ ديسمبر: الحذف بقى من can_delete نفسه، ولو العمود لسه مش موجود
               (قاعدة قديمة) بنرجع لسلوك النشر القديم. */
            remove: mine.some((x) => (x.can_delete === undefined ? !!x.can_publish : !!x.can_delete)),
            position: (head.position as string | null) || null,
        };
    } catch { return null; }
}

/* تابات اللوحة لمشرف: null = كل التابات زي الأصل. السوبر أدمن بس (RLS على admin_grants). */
export async function setGrantTabs(id: number, tabs: string[] | null): Promise<void> {
    const r = await rest(`/admin_grants?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify({ tabs }), headers: { Prefer: 'return=minimal' } });
    if (!r.ok) throw new Error('tabs');
}

/* بند ٦: صلاحية النشر منفصلة عن التعديل. السوبر أدمن بس (RLS على admin_grants). */
/* ٢٨ ديسمبر (بند ١٦): تعديل صلاحية منصب موجود من غير مسح وإعادة إضافة.
   بيحدّث العلمين اللي الموديل بيعتمد عليهم للمناصب: النشر والاعتماد. */
export async function setGrantActivityFlags(id: number, flags: { publish?: boolean; review?: boolean }): Promise<void> {
    const body: Record<string, unknown> = {};
    if (typeof flags.publish === 'boolean') body.can_publish = flags.publish;
    if (typeof flags.review === 'boolean') body.can_review = flags.review;
    if (!Object.keys(body).length) return;
    await rest(`/admin_grants?id=eq.${id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(body) });
}

/* ٢٩ ديسمبر (بند ١٦): تعديل منصب أنشطة بعد الإنشاء — الصلاحيات واللجنة.
   السوبر أدمن بس (RLS على admin_grants)، ومش بيلمس التابات ولا الإيميل. */
export interface GrantPositionPatch {
    scope?: 'faculty' | 'committee';
    committee?: string | null;
    position?: string | null;
    can_create?: boolean;
    can_publish?: boolean;
    can_review?: boolean;
    can_delete?: boolean;
}
export async function setGrantPosition(id: number, patch: GrantPositionPatch): Promise<void> {
    /* ٣١ ديسمبر: كان بيرجع 204 حتى لما مفيش ولا صف اتغير، فالصفحة تقول «اتحدث»
       والصف زي ما هو. دلوقتي بنطلب الصف بعد التعديل ونتأكد إنه رجع فعلاً. */
    const r = await rest(`/admin_grants?id=eq.${id}`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify(patch) });
    if (!r.ok) throw new Error('position');
    const rows = await r.json().catch(() => []);
    if (Array.isArray(rows) && rows.length === 0) throw new Error('position');
}

export async function setGrantPublish(id: number, canPublish: boolean): Promise<void> {
    const r = await rest(`/admin_grants?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify({ can_publish: canPublish }), headers: { Prefer: 'return=minimal' } });
    if (!r.ok) throw new Error('publish');
}

/* Atomic promote (cohort -> dept -> faculty): one DB transaction, super admin only. */
export async function promoteGrant(id: number): Promise<void> {
    await rest('/rpc/promote_grant', { method: 'POST', body: JSON.stringify({ p_grant_id: id }) });
}

/* ٣١ ديسمبر: الحذف كان بيقول «اتشال» من غير ما يبص على الرد. لما القاعدة ترفض
   الحذف أو تفلتر الصف بصمت، الصفحة كانت بتعلن نجاح والحساب بيفضل شايف لوحة
   الإشراف. دلوقتي بنطلب الصفوف اللي اتحذفت فعلاً، ولو مفيش ولا صف بنرمي خطأ. */
export async function removeGrant(id: number): Promise<void> {
    const r = await rest(`/admin_grants?id=eq.${id}`, { method: 'DELETE', headers: { Prefer: 'return=representation' } });
    /* بند ٢: RLS بترفض المسح لغير الجذر وبترجع 200 مع مصفوفة فاضية، فالصفحة كانت
       بتقول «تم» من غير ما يتمسح حاجة. الرسالة دي بتفرّق بين الرفض وبين خطأ شبكة. */
    if (!r.ok) throw new Error('deletion_forbidden');
    const gone = await r.json().catch(() => []);
    if (Array.isArray(gone) && gone.length === 0) throw new Error('deletion_forbidden');
}

/* Faculty admins do not write grants; they send a request that the super
   admin approves. The database functions enforce this, not the page. */
export interface AdminRequest {
    id: number;
    action: 'add' | 'remove';
    target_email: string;
    scope: Scope | null;
    faculty: string;
    category: 'basic' | 'special';
    track: string | null;
    year: number | null;
    perms: 'full' | 'upload_only';
    status: 'pending' | 'approved' | 'rejected';
    requested_by: string;
    note: string | null;
    created_at: string;
}

export async function listRequests(): Promise<AdminRequest[]> {
    const r = await rest('/admin_requests?select=id,action,target_email,scope,faculty,category,track,year,perms,status,requested_by,note,created_at&order=created_at.desc&limit=200');
    return r.json();
}

export async function requestAdd(g: { email: string; scope: Scope; faculty: string; category: string; track: string | null; year: number | null; perms: string }): Promise<void> {
    await rest('/rpc/request_grant_add', {
        method: 'POST',
        body: JSON.stringify({ p_email: g.email, p_scope: g.scope, p_faculty: g.faculty, p_category: g.category, p_track: g.track, p_year: g.year, p_perms: g.perms }),
    });
}

export async function requestRemove(grantId: number): Promise<void> {
    await rest('/rpc/request_grant_remove', { method: 'POST', body: JSON.stringify({ p_grant_id: grantId }) });
}

export async function approveRequest(id: number): Promise<void> {
    await rest('/rpc/approve_request', { method: 'POST', body: JSON.stringify({ p_id: id }) });
}

export async function rejectRequest(id: number): Promise<void> {
    await rest('/rpc/reject_request', { method: 'POST', body: JSON.stringify({ p_id: id }) });
}

/* Delete needs full rights; upload-only admins never see the delete button. */
export function canDelete(grants: Grant[], isSuper: boolean, faculty: string, department: string, year: number): boolean {
    if (isSuper) return true;
    return grants.some((g) => g.perms !== 'upload_only' && g.faculty === faculty && (
        g.scope === 'faculty'
        || (g.scope === 'track' && g.track === department)
        || (g.scope === 'cohort' && g.track === department && g.year === year)
    ));
}

export interface AccountRow {
    id: string;
    full_name: string;
    email: string;
    role: string;
    faculty: string | null;
    department: string | null;
    year: number | null;
    created_at: string;
}

/* RLS limits this to the super admin (profiles_select_super policy). */
/* RLS limits this to the super admin (profiles_select_super policy). One page of
   1000; the screen asks for the next page instead of stopping silently at 1000. */
export const ACCOUNTS_PAGE = 1000;
export async function listAccounts(offset = 0): Promise<AccountRow[]> {
    const r = await rest(`/profiles?select=id,full_name,email,role,faculty,department,year,created_at&order=created_at.desc&limit=${ACCOUNTS_PAGE}&offset=${offset}`);
    return r.json();
}

export const FILES_FETCH = 300;
export async function listFiles(offset = 0): Promise<FileRow[]> {
    const r = await rest(`/files?select=id,faculty,category,department,year,course_code,title,kind,size_bytes,status,created_at,ext,sort_order&deleted_at=is.null&order=created_at.desc,id.desc&limit=${FILES_FETCH}&offset=${offset}`);
    return r.json();
}

/* Client-side mirror of the database's can_manage; the database still
   enforces it. Used only to decide which rows show actions. */
export function canManage(grants: Grant[], isSuper: boolean, faculty: string, department: string, year: number): boolean {
    if (isSuper) return true;
    return grants.some((g) => g.faculty === faculty && (
        g.scope === 'faculty'
        || (g.scope === 'track' && g.track === department)
        || (g.scope === 'cohort' && g.track === department && g.year === year)
    ));
}

export interface UploadMeta {
    faculty: string;
    category: 'basic' | 'special';
    department: string;
    year: number;
    course_code: string;
    title: string;
    kind: string;
    sort_order?: number;
}

export function validateUpload(file: File): string {
    if (file.size > 25 * 1024 * 1024) return 'The file is larger than 25 MB. Make it smaller or split it, then try again.';
    if (file.size === 0) return 'The file is empty.';
    if (file.type && !/^(application\/(pdf|msword|vnd\.|)|image\/(jpeg|png|webp))/.test(file.type) && !ACCEPT_EXT.test(file.name)) {
        return 'That file type is not supported. PDF, Office files or images only.';
    }
    return '';
}

/* الرفع المباشر لـB2: الـWorker بيفحص كل حاجة ويدّي تذكرة، المتصفح بيرفع لـB2،
   وبعدين بنأكد عنده عشان يتأكد إن الملف موجود وحجمه مطابق قبل ما يكتب صف. */
export async function uploadCourseFile(meta: UploadMeta, file: File): Promise<FileRow> {
    const ext = ((file.name || '').match(/\.([A-Za-z0-9]+)$/) || [])[1]?.toLowerCase() || '';
    const at = await ensureFreshToken();
    const tk = await fetch(`${WORKER}/upload-ticket`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${at}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
            faculty: meta.faculty, category: meta.category, department: meta.department,
            year: meta.year, course_code: meta.course_code, title: meta.title, kind: meta.kind,
            ext, size: file.size, mime: file.type || '',
        }),
    });
    const t = await tk.json().catch(() => ({}));
    if (!tk.ok) throw new Error(t.error || 'Could not start the upload. Try again.');
    /* البايتات بتعدّي من الـWorker كـstream لحد B2، فمفيش حجز للملف في ذاكرته ومفيش CORS. */
    const up = await fetch(`${WORKER}/upload-raw?ticket=${encodeURIComponent(t.ticket)}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${at}`, 'Content-Type': file.type || 'application/octet-stream' },
        body: file,
    });
    const data = await up.json().catch(() => ({}));
    if (!up.ok) throw new Error(data.error || 'الرفع اتقطع قبل ما يخلص. جرّب تاني.');
    return data.file;
}

export async function deleteFile(id: number): Promise<void> {
    const at = await ensureFreshToken();
    const r = await fetch(`${WORKER}/delete`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${at}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data.error || 'The file could not be deleted. Try again.');
}

/* روابط مشاركة بوقت انتهاء: القاعدة بتولّد التوكن وبتحفظ التاريخ. */
export async function shareCreate(fileId: number, days: number): Promise<{ token: string; expires_at: string }> {
    return rpc('file_share_create', { p_file_id: fileId, p_days: days });
}
export async function shareRevoke(token: string): Promise<void> {
    /* الدالة بترجّع بدون محتوى (204)، فبنستخدم rest مباشرة بدل rpc اللي بيحاول يقرا JSON. */
    await rest('/rpc/file_share_revoke', { method: 'POST', body: JSON.stringify({ p_token: token }) });
}

/* نقل ملف لدفعة تانية: القاعدة بتتحقق من صلاحية النطاق القديم والجديد مع بعض. */
export async function moveFile(id: number, faculty: string, department: string, year: number): Promise<void> {
    await rpc('admin_file_move', { p_id: id, p_faculty: faculty, p_department: department, p_year: year });
}

export async function fileUrl(id: number): Promise<string> {
    const at = await ensureFreshToken();
    const r = await fetch(`${WORKER}/file-url?id=${id}`, {
        headers: { Authorization: `Bearer ${at}` },
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data.error || 'The file could not be opened. Try again.');
    return data.url;
}

/* Opening a file runs a round trip for the signed link, and a tab opened after an
   await no longer counts as a user gesture, so the browser blocks it. The tab is
   therefore opened first, while the tap still counts, and pointed at the link when
   it arrives. If the link fails the tab is closed again and the caller shows its
   own message; if the browser refused the tab outright the file opens in this one
   instead of nothing happening at all. */
export async function openFileTab(id: number): Promise<void> {
    const tab = typeof window !== 'undefined' ? window.open('', '_blank') : null;
    try {
        const url = await fileUrl(id);
        if (tab && !tab.closed) tab.location.href = url;
        else window.location.assign(url);
    } catch (e) {
        try { if (tab && !tab.closed) tab.close(); } catch { /* already gone */ }
        throw e;
    }
}

export function fmtSize(bytes: number): string {
    if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${bytes} ${currentLang() === 'ar' ? 'بايت' : 'bytes'}`;
}

/* Root (original) super admin only. The database enforces it. */
/* تابات اللوحة المسموحة للحساب الحالي، من الداتابيز نفسها (my_admin_tabs) — نفس منطق
   has_tab بالحرف. null = كل التابات، Set فاضية = مفيش تابات. الواجهة ما بتكررش المنطق. */
export async function myAdminTabs(): Promise<Set<string> | null> {
    const r = await rest('/rpc/my_admin_tabs', { method: 'POST', body: '{}' });
    if (!r.ok) throw new Error('tabs');
    const d = await r.json();
    if (d == null) return null;
    return new Set<string>(Array.isArray(d) ? d : []);
}

/* بند ١: أسماء المناصب من كتالوج الداتابيز (position_catalog) مع رجوع لقايمة الكود
   لو الصف مش موجود، فمنصب جديد يتضاف من غير تعديل كود. */
export type PositionName = { id: string; ar: string; en: string; sort: number };
let posCache: Map<string, PositionName> | null = null;
export async function positionNames(): Promise<Map<string, PositionName>> {
    if (posCache) return posCache;
    const m = new Map<string, PositionName>();
    try {
        const r = await rest('/position_catalog?select=id,name_ar,name_en,sort_order&order=sort_order');
        for (const x of (await r.json()) as { id: string; name_ar: string; name_en: string; sort_order: number }[]) {
            m.set(x.id, { id: x.id, ar: x.name_ar, en: x.name_en, sort: x.sort_order });
        }
    } catch { /* الكتالوج مش متاح: نرجع لقايمة الكود */ }
    posCache = m;
    return m;
}

export async function isRoot(): Promise<boolean> {
    try {
        const r = await rest('/rpc/is_root', { method: 'POST', body: '{}' });
        return (await r.json()) === true;
    } catch { return false; }
}

/* سوبر أدمن بصلاحيات محدودة: القاعدة بتعمل صف admin_grants بالتابات المختارة
   (وإلا الحساب هيدخل يلاقي «مالكش نطاق متعيّن»). */
export async function addScopedSuper(p: { email: string; tabs: string[]; canCreate: boolean; canPublish: boolean; canReview: boolean; canDelete: boolean }): Promise<void> {
    const r = await rest('/rpc/add_scoped_super', { method: 'POST', body: JSON.stringify({
        p_email: p.email.trim(), p_tabs: p.tabs,
        p_can_create: p.canCreate, p_can_publish: p.canPublish, p_can_review: p.canReview, p_can_delete: p.canDelete,
    }) });
    if (!r.ok) {
        let m = 'add_scoped_super';
        try { const j = await r.json(); m = j.message || j.hint || j.details || m; } catch { /* ignore */ }
        throw new Error(m);
    }
}

export async function setSuper(email: string, on: boolean): Promise<void> {
    await rest('/rpc/set_super', { method: 'POST', body: JSON.stringify({ p_email: email, p_on: on }) });
}

/* Assistant ratings review. Super admin only (the database checks). */
export type AgentFeedbackRow = { id: number; created_at: string; rating: 'up' | 'down'; question: string; answer: string; comment: string | null; handled_at?: string | null; note?: string | null };
export async function listAgentFeedback(rating: 'up' | 'down' | null, limit = 50): Promise<AgentFeedbackRow[]> {
    const r = await rest('/rpc/list_agent_feedback', { method: 'POST', body: JSON.stringify({ p_rating: rating, p_limit: limit }) });
    if (!r.ok) throw new Error('feedback');
    return r.json();
}
/* متابعة تقييم: تعليم كمُعالج مع ملاحظة داخلية، أو إرجاعه. السوبر أدمن بس (القاعدة بتتحقق). */
export async function handleAgentFeedback(id: number, note: string | null, handled: boolean): Promise<void> {
    const r = await rest('/rpc/agent_feedback_handle', { method: 'POST', body: JSON.stringify({ p_id: id, p_note: note, p_handled: handled }) });
    if (!r.ok) throw new Error('feedback_handle');
}
export async function agentFeedbackCounts(): Promise<{ up: number; down: number; openUp: number; openDown: number }> {
    const r = await rest('/rpc/agent_feedback_counts', { method: 'POST', body: '{}' });
    if (!r.ok) throw new Error('feedback');
    const j = await r.json();
    const row = Array.isArray(j) ? j[0] : j;
    return { up: Number(row?.up || 0), down: Number(row?.down || 0), openUp: Number(row?.open_up || 0), openDown: Number(row?.open_down || 0) };
}

/* باب الكتابة الوحيد للمحتوى (بند ١ / م١): القاعدة بتتحقق من الصلاحية قبل أي كتابة،
   والواجهة مبتحطش صفوف في الجداول مباشرة. لو الدالة رفضت، الخطأ بيطلع زي أي خطأ تاني. */
export async function adminContent(op: string, payload: Record<string, unknown>): Promise<Record<string, unknown>> {
    const r = await rest('/rpc/admin_content', { method: 'POST', body: JSON.stringify({ p_op: op, p_payload: payload }) });
    const d = await r.json().catch(() => ({}));
    return (d && typeof d === 'object') ? d as Record<string, unknown> : {};
}

/* بند ١: نفس الباب لكن للجداول اللي كانت بتتكتب مباشر من المتصفح
   (FAQ، مفاتيح التشغيل، إعدادات البرامج، محاكيات المعمل، مصادر البحث،
   فئات المصادر، القاموس، أسماء العناصر). الدالة بترفض غير السوبر أدمن جوه القاعدة. */
async function adminWrite(op: string, payload: Record<string, unknown>): Promise<Record<string, unknown>> {
    return rpc<Record<string, unknown>>('admin_write', { p_op: op, p_payload: payload });
}

/* Audit log (S4). Readable by the super admin only; the database checks. */
export interface AuditRow { id: number; ts: string; actor_email: string | null; action: string; target: string; detail: Record<string, unknown> }
export async function listAudit(limit = 300): Promise<AuditRow[]> {
    const r = await rest(`/admin_audit?select=id,ts,actor_email,action,target,detail&order=ts.desc&limit=${limit}`);
    return r.json();
}

/* Admin sign-in log. Rows live in admin_audit with action = 'sign_in'; the database
   lets only the super admin read that table, so this is read-only by construction. */
export interface SignInRow { id: number; ts: string; actor_email: string | null; detail: Record<string, any> }
export async function listSignIns(limit = 300): Promise<SignInRow[]> {
    const r = await rest(`/admin_audit?select=id,ts,actor_email,detail&action=eq.sign_in&order=ts.desc&limit=${limit}`);
    return r.json();
}

/* ---------- News (super admin only; enforced by RLS and the worker) ---------- */
import type { NewsRow } from './news';
export const NEWS_CHIPS = ['خبر', 'فرصة تمويل بحثي', 'scholarship', 'إعلان', 'فعالية', 'تنبيه أكاديمي'];
/* The stored values above stay as they are until the English copy is applied to the database
   (db/2026-12-06-news-chips-en.sql). Until then the interface shows the English label. */
export const NEWS_CHIP_EN: Record<string, string> = {
    'خبر': 'News',
    'فرصة تمويل بحثي': 'Research funding opportunity',
    'scholarship': 'Scholarship',
    'إعلان': 'Announcement',
    'فعالية': 'Event',
    'تنبيه أكاديمي': 'Academic notice',
};
export const chipLabel = (c: string) => NEWS_CHIP_EN[c] || c;

/* Arabic label for the stored chip values, so the admin selects read Arabic in Arabic mode
   (one stored value is still the English word "scholarship" until the copy migration runs). */
export const NEWS_CHIP_AR: Record<string, string> = {
    'خبر': 'خبر',
    'فرصة تمويل بحثي': 'فرصة تمويل بحثي',
    'scholarship': 'منحة دراسية',
    'إعلان': 'إعلان',
    'فعالية': 'فعالية',
    'تنبيه أكاديمي': 'تنبيه أكاديمي',
};

export type NewsInput = Omit<NewsRow, 'id' | 'created_at' | 'updated_at'>;
const NEWS_COLS = 'id,created_at,updated_at,news_date,chip,title,body,points,image_key,image_alt,source_label,source_href,status,lang';

export async function listNewsAdmin(): Promise<NewsRow[]> {
    const r = await rest(`/news?select=${NEWS_COLS}&deleted_at=is.null&order=news_date.desc,id.desc&limit=200`);
    return r.json();
}
export async function saveNews(id: number | null, v: NewsInput): Promise<void> {
    await adminContent('news.save', { ...v, id: id === null ? null : id });
    /* الخبر الجديد يظهر فورًا: بنمسح كاش اللغتين بعد الحفظ. */
    clearPrefix('news_');
}
/* بند ٧: الحذف بقى ناعم — الصف بيروح السلة وممكن يترجع. */
export async function deleteNews(id: number): Promise<void> {
    await trashItem('news', String(id));
    clearPrefix('news_');
}
export type TrashKind = 'news' | 'opportunity' | 'scholarship' | 'experience' | 'suggestion' | 'file';
export type TrashRow = { id: string; label: string; deleted_at: string };
export async function trashItem(kind: TrashKind, id: string): Promise<void> {
    await rpc('admin_trash', { p_op: 'trash', p_kind: kind, p_id: id });
}
export async function trashRestore(kind: TrashKind, id: string): Promise<void> {
    await rpc('admin_trash', { p_op: 'restore', p_kind: kind, p_id: id });
}
export async function trashList(kind: TrashKind): Promise<TrashRow[]> {
    const r = await rpc<TrashRow[]>('admin_trash', { p_op: 'list', p_kind: kind });
    return Array.isArray(r) ? r : [];
}
export const NEWS_IMG_MAX = 3 * 1024 * 1024;
export function validateNewsImage(f: File): string {
    if (!/^image\/(jpeg|png|webp)$/.test(f.type) || !/\.(jpe?g|png|webp)$/i.test(f.name)) return 'The image must be a JPG, PNG or WebP.';
    if (f.size > NEWS_IMG_MAX) return 'The image is larger than 3 MB. Make it smaller and try again.';
    if (f.size === 0) return 'The file is empty.';
    return '';
}
export async function uploadNewsImage(f: File): Promise<string> {
    const form = new FormData(); form.set('file', f);
    const at = await ensureFreshToken();
    const r = await fetch(`${WORKER}/news-image-upload`, { method: 'POST', headers: { Authorization: `Bearer ${at}` }, body: form });
    const data = await r.json().catch(() => ({}));
    if (!r.ok || !data.key) throw new Error(data.error || 'The image could not be uploaded. Try again.');
    return data.key as string;
}
export async function deleteNewsImage(key: string): Promise<void> {
    const at = await ensureFreshToken();
    await fetch(`${WORKER}/news-image-delete`, { method: 'POST', headers: { Authorization: `Bearer ${at}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ key }) }).catch(() => undefined);
}

/* ---------- Opportunities (super admin only; enforced by RLS) ---------- */
import type { OppRow, OppInput } from './opportunities';
import { OPP_COLS } from './opportunities';
export async function listOppsAdmin(): Promise<OppRow[]> {
    const r = await rest(`/opportunities?select=${OPP_COLS}&deleted_at=is.null&order=created_at.desc,id.desc&limit=500`);
    if (!r.ok) throw new Error('opps');
    return r.json();
}
export async function saveOpp(id: number | null, v: OppInput): Promise<void> {
    await adminContent('opp.save', { ...v, id: id === null ? null : id });
}
export async function deleteOpp(id: number): Promise<void> {
    await adminContent('opp.delete', { id });
}

/* ---------- scholarships (super admin only; RLS enforces it) ---------- */
import { SCH_COLS, type SchRow } from './schStore';
import { clearPrefix, clearCache } from './cache';
export type SchInput = Omit<SchRow, never>;
export async function listSchAdmin(): Promise<SchRow[]> {
    const r = await rest(`/scholarships?select=${SCH_COLS}&deleted_at=is.null&order=sort.asc,id.asc&limit=500`);
    if (!r.ok) throw new Error('sch');
    return r.json();
}
export async function saveSch(isNew: boolean, v: SchRow): Promise<void> {
    /* الباب الواحد للكتابة (بند ١): الدالة بتتحقق من is_super جوه القاعدة. */
    await rpc('admin_sch', { p_op: 'save', p_payload: { ...v, is_new: isNew } });
    clearCache('sch');
}
export async function deleteSch(id: string): Promise<void> {
    await rpc('admin_sch', { p_op: 'delete', p_payload: { id } });
    clearCache('sch');
}

/* ---------- experiences moderation (super admin only; RLS enforces it) ---------- */
export type ExpAdminRow = { id: number; created_at: string; title: string; field: string; place: string; body: string; author_name: string | null; author_kind: string; status: string };
export async function listExpAdmin(): Promise<ExpAdminRow[]> {
    const r = await rest('/experiences?select=id,created_at,title,field,place,body,author_name,author_kind,status&deleted_at=is.null&order=created_at.desc&limit=300');
    if (!r.ok) throw new Error('exp');
    return r.json();
}
export async function setExpStatus(id: number, status: 'published' | 'rejected' | 'pending'): Promise<void> {
    await rpc('admin_exp', { p_op: 'status', p_payload: { id, status } });
}
export async function deleteExp(id: number): Promise<void> {
    await rpc('admin_exp', { p_op: 'delete', p_payload: { id } });
}

/* ---------- academic courses and divisions (super admin only; RLS enforces it) ---------- */
export type AcadAdminRow = { id: number; faculty: string; dept: string; year: number; track: string; track_pos: number; term: number; pos: number; code: string; name: string };
const acadQ = (f: string, d: string, y: number) => `faculty=eq.${encodeURIComponent(f)}&dept=eq.${encodeURIComponent(d)}&year=eq.${y}`;
/* Resource categories (course-page buttons): super admin manages them, everyone reads. */
export interface ResCatRow { id: string; ar: string; en?: string | null; icon: string; pos: number; }
export async function resCatsList(): Promise<ResCatRow[]> {
    const r = await rest('/resource_categories?select=id,ar,en,icon,pos&order=pos.asc&limit=200');
    return r.json();
}
export async function resCatAdd(row: ResCatRow): Promise<void> {
    await adminWrite('cat.save', { ...row });
}
export async function resCatUpdate(id: string, patch: { ar?: string; en?: string | null; icon?: string; pos?: number }): Promise<void> {
    await adminWrite('cat.save', { ...patch, id });
}
export async function resCatDelete(id: string): Promise<void> {
    await adminWrite('cat.delete', { id });
}
/* Live files under a category; used to block deleting a category that still has files. */
export async function resCatHasFiles(kind: string): Promise<boolean> {
    const r = await rest(`/files?select=id&kind=eq.${encodeURIComponent(kind)}&status=eq.live&limit=1`);
    const j = await r.json();
    return Array.isArray(j) && j.length > 0;
}

export async function acadList(f: string, d: string, y: number): Promise<AcadAdminRow[]> {
    const r = await rest(`/academic_courses?select=id,faculty,dept,year,track,track_pos,term,pos,code,name&${acadQ(f, d, y)}&order=track_pos.asc,term.asc,pos.asc&limit=1000`);
    if (!r.ok) throw new Error('acad');
    return r.json();
}
async function acadWrite(path: string, method: string, body?: unknown): Promise<void> {
    const r = await rest(path, { method, body: body === undefined ? undefined : JSON.stringify(body), headers: { Prefer: 'return=minimal' } });
    /* بنحتفظ بالكود الرقمي بس (زي 42501)، عشان الشاشة تورّي سبب الفشل من غير ما تسرّب نص الخطأ الخام. */
    if (!r.ok) {
        let code = '';
        try { const j = await r.json(); code = String(j?.code || ''); } catch { /* الرد مش JSON */ }
        throw new Error(`acad-write ${r.status}${code ? ` ${code}` : ''}`);
    }
}
/* Flat search across every faculty, department and year. Super admin only screen. */
export async function acadSearch(q: string, limit = 200): Promise<AcadAdminRow[]> {
    /* % and _ are wildcards inside ilike, so a term containing them matched far more
       than the admin typed. They are stripped with the other PostgREST separators. */
    const t = q.trim().replace(/[*,()%_\\"]/g, ' ');
    if (t.length < 2) return [];
    const enc = encodeURIComponent(t);
    const r = await rest(`/academic_courses?select=id,faculty,dept,year,track,track_pos,term,pos,code,name&or=(name.ilike.*${enc}*,code.ilike.*${enc}*)&order=faculty.asc,dept.asc,year.asc,track_pos.asc,term.asc,pos.asc&limit=${limit}`);
    return r.json();
}

export const acadAdd = (v: Omit<AcadAdminRow, 'id'>) => acadWrite('/academic_courses', 'POST', v);
export const acadEdit = (id: number, v: { code: string; name: string }) => acadWrite(`/academic_courses?id=eq.${id}`, 'PATCH', v);
export const acadDelete = (id: number) => acadWrite(`/academic_courses?id=eq.${id}`, 'DELETE');
export const acadRenameTrack = (f: string, d: string, y: number, from: string, to: string) =>
    acadWrite(`/academic_courses?${acadQ(f, d, y)}&track=eq.${encodeURIComponent(from)}`, 'PATCH', { track: to });
export const acadDeleteTrack = (f: string, d: string, y: number, track: string) =>
    acadWrite(`/academic_courses?${acadQ(f, d, y)}&track=eq.${encodeURIComponent(track)}`, 'DELETE');
export const acadSetTrackPos = (f: string, d: string, y: number, track: string, pos: number) =>
    acadWrite(`/academic_courses?${acadQ(f, d, y)}&track=eq.${encodeURIComponent(track)}`, 'PATCH', { track_pos: pos });
/* Swap two courses' order inside one track and term (the unique index needs a free slot in between). */
export async function acadSwapPos(a: AcadAdminRow, b: AcadAdminRow): Promise<void> {
    /* Three patches because the unique index needs a free slot in between. If one
       of them fails, the first course used to stay on the temporary slot (pos 199)
       for good, which put it at the wrong end of the term. Both rows are put back
       where they were before the error goes up. */
    await acadWrite(`/academic_courses?id=eq.${a.id}`, 'PATCH', { pos: 199 });
    try {
        await acadWrite(`/academic_courses?id=eq.${b.id}`, 'PATCH', { pos: a.pos });
        await acadWrite(`/academic_courses?id=eq.${a.id}`, 'PATCH', { pos: b.pos });
    } catch (e) {
        /* b first: it may be holding a's old slot, and a cannot take it back until
           that slot is free again. */
        try { await acadWrite(`/academic_courses?id=eq.${b.id}`, 'PATCH', { pos: b.pos }); } catch { /* best effort */ }
        try { await acadWrite(`/academic_courses?id=eq.${a.id}`, 'PATCH', { pos: a.pos }); } catch { /* best effort */ }
        throw e;
    }
}

export async function patchFile(id: number, patch: { title?: string; sort_order?: number }): Promise<void> {
    /* الدالة بتتحقق من صلاحية النطاق (can_manage_cat) جوه القاعدة قبل أي كتابة. */
    await rpc('admin_file', { p_op: 'patch', p_payload: { id, ...patch } });
}

/* ---------- Site content editor (M1) ---------- */
export type ContentRow = { key: string; value: string; updated_at?: string };
export type ContentDraft = { key: string; value: string; updated_at?: string };
export type FaqRow = { id: number; pos: number; q: string; a: string; status: 'live' | 'hidden' };
export type SwitchRow = { key: string; enabled: boolean };
export type ProgRow = {
    program_id: string; is_open: boolean | null; hours: string | null; lang: string | null; duration: string | null;
    about: string | null; highlight_title: string | null; highlight_text: string | null;
    why: string[] | null; careers: string[] | null; gains: string[] | null;
};
export type HistRow = { id: number; ts: string; tbl: string; key: string | null; op: string; old_value: any; new_value: any; actor_email: string | null; undone: boolean };

export async function contentList(): Promise<ContentRow[]> {
    const r = await rest('/site_content?select=key,value,updated_at&limit=300');
    return r.json();
}
export async function draftList(): Promise<ContentDraft[]> {
    const r = await rest('/site_content_draft?select=key,value,updated_at&limit=300');
    return r.json();
}
export async function draftSave(key: string, value: string): Promise<void> {
    await adminContent('content.save', { key, value });
}
export async function draftDrop(key: string): Promise<void> {
    await adminContent('content.discard', { key });
}
/* «انشر دلوقتي»: الـWorker بيعيد توليد ملفات المحتوى المشترك فورًا بدل انتظار الدقيقتين. */
export async function publishContentNow(names: string[]): Promise<string[]> {
    const r = await fetch(`${WORKER_BASE}/content/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${currentAccessToken()}` },
        body: JSON.stringify({ names }),
    });
    if (!r.ok) throw new Error('refresh ' + r.status);
    const d = await r.json().catch(() => ({}));
    return Array.isArray(d && d.published) ? d.published as string[] : [];
}
/* سجل قراءة: بيتسجل «فتح صفحة حساسة» — مش كل صف. الرصد في القاعدة، والقراءة للسوبر أدمن. */
export async function logAdminRead(page: string): Promise<void> {
    try { await rpc('admin_read_log', { p_page: page, p_detail: {} }); } catch { /* السجل عمره ما يمنع الشاشة */ }
}
export async function contentPublish(): Promise<number> {
    const d = await adminContent('content.publish', {});
    const n = Number(d.published ?? 0);
    return Number.isFinite(n) ? n : 0;
}
export async function faqListAdmin(): Promise<FaqRow[]> {
    const r = await rest('/site_faq?select=id,pos,q,a,status&order=pos.asc,id.asc&limit=300');
    return r.json();
}
export async function faqSave(id: number | null, v: { pos: number; q: string; a: string; status: 'live' | 'hidden' }): Promise<void> {
    await adminWrite('faq.save', id === null ? { ...v } : { ...v, id });
}
export async function faqDelete(id: number): Promise<void> {
    await adminWrite('faq.delete', { id });
}
export async function switchesList(): Promise<SwitchRow[]> {
    const r = await rest('/site_switches?select=key,enabled&limit=50');
    return r.json();
}
export async function switchSet(key: string, enabled: boolean): Promise<void> {
    await adminWrite('switch.save', { key, enabled });
}
export async function progList(): Promise<ProgRow[]> {
    const r = await rest('/program_settings?select=program_id,is_open,hours,lang,duration,about,highlight_title,highlight_text,why,careers,gains&limit=300');
    return r.json();
}
export async function progSave(program_id: string, patch: {
    is_open?: boolean; hours?: string | null; lang?: string | null; duration?: string | null;
    about?: string | null; highlight_title?: string | null; highlight_text?: string | null;
    why?: string[] | null; careers?: string[] | null; gains?: string[] | null;
}): Promise<void> {
    await adminWrite('prog.save', { program_id, ...patch });
}
export async function histList(): Promise<HistRow[]> {
    const r = await rest('/content_history?select=id,ts,tbl,key,op,old_value,new_value,actor_email,undone&order=id.desc&limit=100');
    return r.json();
}
export async function histUndo(id: number): Promise<void> {
    await rest('/rpc/content_undo', { method: 'POST', body: JSON.stringify({ p_id: id }) });
}

/* ---------- Virtual lab table (M2) ---------- */
export type LabSimRow = {
    id: number; pos: number; section_id: string; sub_id: string;
    topic: string; kind: 'phet' | 'fendt' | 'ray' | 'link';
    sim_id: string | null; label: string; url: string | null; source: string | null;
    status: 'live' | 'hidden';
};
const LAB_COLS = 'id,pos,section_id,sub_id,topic,kind,sim_id,label,url,source,status';
export async function labList(): Promise<LabSimRow[]> {
    const r = await rest(`/lab_sims?select=${LAB_COLS}&order=section_id.asc,pos.asc,id.asc&limit=300`);
    return r.json();
}
export async function labAdd(row: Omit<LabSimRow, 'id' | 'status'> & { status?: 'live' | 'hidden' }): Promise<void> {
    await adminWrite('lab.save', { ...row });
}
export async function labUpdate(id: number, patch: Partial<Omit<LabSimRow, 'id'>>): Promise<void> {
    await adminWrite('lab.save', { ...patch, id });
}
export async function labDelete(id: number): Promise<void> {
    await adminWrite('lab.delete', { id });
}

/* ---------- Research resources (M3) ---------- */
export type ResResRow = {
    id: string; pos: number; name: string; ar: string; url: string;
    kind: string; access: string; level: string;
    disc: string[]; about: string; uses: string[]; note: string | null;
    status: 'live' | 'hidden';
};
const RES_COLS = 'id,pos,name,ar,url,kind,access,level,disc,about,uses,note,status';
export async function researchList(): Promise<ResResRow[]> {
    const r = await rest(`/research_resources?select=${RES_COLS}&order=pos.asc,id.asc&limit=300`);
    return r.json();
}
export async function researchAdd(row: Omit<ResResRow, 'status'> & { status?: 'live' | 'hidden' }): Promise<void> {
    await adminWrite('res.save', { ...row });
}
export async function researchUpdate(id: string, patch: Partial<Omit<ResResRow, 'id'>>): Promise<void> {
    await adminWrite('res.save', { ...patch, id });
}
export async function researchDelete(id: string): Promise<void> {
    await adminWrite('res.delete', { id });
}

/* ---------- Dictionary terms and element names (M5) ---------- */
export type DictRowA = { id: number; pos: number; en: string; ar: string; def: string; subject: string; area: string; status: 'live' | 'hidden'; linkable?: boolean };
const DICT_COLS = 'id,pos,en,ar,def,subject,area,status,linkable';
export async function dictList(): Promise<DictRowA[]> {
    const r = await rest(`/site_dict?select=${DICT_COLS}&order=pos.asc,id.asc&limit=600`);
    return r.json();
}
export async function dictAdd(row: Omit<DictRowA, 'id' | 'status'> & { status?: 'live' | 'hidden' }): Promise<void> {
    await adminWrite('dict.save', { ...row });
}
/* ربط المصطلح: دالة مخصّصة لأن حفظ المعجم العام (admin_write) مابيلمسش عمود linkable. */
export async function dictSetLinkable(id: number, linkable: boolean): Promise<void> {
    await rest('/rpc/dict_set_linkable', { method: 'POST', body: JSON.stringify({ p_id: id, p_linkable: linkable }) });
}

export async function dictUpdate(id: number, patch: Partial<Omit<DictRowA, 'id'>>): Promise<void> {
    await adminWrite('dict.save', { ...patch, id });
}
export async function dictDelete(id: number): Promise<void> {
    await adminWrite('dict.delete', { id });
}
export type ElNameRow = { z: number; ar: string; status: 'live' | 'hidden' };
export async function elList(): Promise<ElNameRow[]> {
    const r = await rest('/el_names?select=z,ar,status&order=z.asc&limit=200');
    return r.json();
}
export async function elSave(z: number, ar: string | null): Promise<void> {
    if (ar === null) { await adminWrite('el.delete', { z }); return; }
    await adminWrite('el.save', { z, ar, status: 'live' });
}

/* ---------- Assistant documents (super admin) ----------
   The assistant already answers from public.knowledge_docs, so an uploaded
   document is one row there: the text in body, the name in title. */
export type KnowledgeRow = { id: number; slug: string; title: string; body: string; source_url: string | null; updated_at: string };

export async function listKnowledge(): Promise<KnowledgeRow[]> {
    const r = await rest('/knowledge_docs?select=id,slug,title,body,source_url,updated_at&order=updated_at.desc&limit=200');
    return r.json();
}

export async function saveKnowledge(row: { slug: string; title: string; body: string; source_url: string | null }): Promise<void> {
    await adminWrite('doc.save', { ...row });
}

export async function deleteKnowledge(id: number): Promise<void> {
    await adminWrite('doc.delete', { id });
}
