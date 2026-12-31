/* Activities + Alumni data layer. Every rule lives in the database; this file
   calls it and turns the codes it raises into the two sentences the site shows. */
import { rpc, rest } from './api';
import { ensureFreshToken, WORKER_BASE } from './auth';
import { pickLang, currentLang } from './labels';
import { plural } from './plural';

export const COMMITTEES = [
    { id: 'scientific', en: 'Scientific Committee', ar: 'اللجنة العلمية', blurbEn: 'Seminars, research circles, science fair', blurbAr: 'ندوات وحلقات بحث ومعرض علوم' },
    { id: 'cultural', en: 'Cultural Committee', ar: 'اللجنة الثقافية', blurbEn: 'Debates, book club, lectures', blurbAr: 'مناظرات ونادي كتاب ومحاضرات' },
    { id: 'artistic', en: 'Artistic Committee', ar: 'اللجنة الفنية', blurbEn: 'Theatre, drawing, music', blurbAr: 'مسرح ورسم وموسيقى' },
    { id: 'sports', en: 'Sports Committee', ar: 'اللجنة الرياضية', blurbEn: 'Football, volleyball, athletics', blurbAr: 'كرة قدم وطائرة وألعاب قوى' },
    { id: 'social', en: 'Social Committee', ar: 'اللجنة الاجتماعية', blurbEn: 'Trips, charity, volunteering', blurbAr: 'رحلات وخير وتطوع' },
    { id: 'scouts', en: 'Scouts Committee', ar: 'لجنة الجوالة', blurbEn: 'Scouting, camps, training', blurbAr: 'جوالة ومعسكرات وتدريب' },
] as const;

export type CommitteeId = typeof COMMITTEES[number]['id'];
export type ActivityStatus = 'draft' | 'pending' | 'published' | 'rejected' | 'archived';
export type JoinMode = 'none' | 'request' | 'link';
export type JoinStatus = 'pending' | 'approved' | 'rejected' | 'waitlisted';
export type ContactStatus = 'pending' | 'approved' | 'declined' | 'expired';

export interface Activity {
    id: number; faculty: string; committee: string; title_en: string; title_ar: string | null;
    summary_en: string | null; summary_ar: string | null; body_en: string | null; body_ar: string | null;
    starts_at: string | null; ends_at: string | null; all_day: boolean; place: string | null;
    is_online: boolean; meeting_url: string | null; seats: number | null; join_mode: JoinMode;
    join_url: string | null; contact_name: string | null; contact_email: string | null;
    status: ActivityStatus; review_note: string | null; sort_order: number; owner_id: string | null;
    /* ٣١ ديسمبر: صورة النشاط — نفس مخزن صور الأخبار، والمفتاح هو اللي بيتحفظ. */
    cover_path?: string | null;
    /* ٣١ ديسمبر: وصف الصورة — إجباري لو فيه صورة، زي صور الأخبار. */
    cover_alt?: string | null;
    is_shared: boolean; created_at: string;
}

export interface JoinRow {
    id: number; profile_id: string; status: JoinStatus; note: string | null; created_at: string;
    full_name: string | null; email: string | null; faculty: string | null; year: number | null;
}

export interface AlumniPublic {
    id: number; full_name: string; faculty: string; department: string | null; grad_year: number | null;
    job_title: string | null; employer: string | null; city: string | null; country: string | null;
    linkedin_url: string | null; portfolio_url: string | null;
    open_to_mentoring: boolean; mentoring_topics: string[] | null;
    dept_id?: string | null; program_id?: string | null;
    full_name_ar?: string | null; full_name_en?: string | null;
    verification: string; visibility: string;
}

export interface ContactRow {
    id: number; alumni_id: number; from_profile_id: string; purpose: string; message: string;
    status: ContactStatus; note: string | null; created_at: string; expires_at: string;
    full_name: string | null; email: string | null; faculty: string | null; year: number | null;
}

export interface MyAlumni {
    id: number; status: ActivityStatus; full_name: string; faculty: string; department: string | null;
    grad_year: number | null; job_title: string | null; employer: string | null; city: string | null;
    country: string | null; linkedin_url: string | null; portfolio_url: string | null;
    email: string; phone: string | null; email_verified_at: string | null;
    visibility: string; open_to_mentoring: boolean; mentoring_topics: string[] | null;
    full_name_ar?: string | null; full_name_en?: string | null;
    dept_id?: string | null; program_id?: string | null;
    open_to_contact: boolean; review_note: string | null;
}

const ERRORS: [string, string, string][] = [
    ['signin_required', 'Sign in first.', 'سجّل الدخول الأول.'],
    ['activity_full', 'This activity is full.', 'النشاط ده اتملى.'],
    ['activity_not_open', 'This activity is not open for joining.', 'النشاط ده مش مفتوح للانضمام.'],
    ['activity_no_requests', 'This activity does not take requests.', 'النشاط ده مش بياخد طلبات.'],
    ['activity_started', 'This activity has already started.', 'النشاط ده بدأ خلاص.'],
    ['already_requested', 'You already asked to join.', 'انت بعت طلب انضمام بالفعل.'],
    ['too_many_requests', 'Too many requests today. Try again tomorrow.', 'طلبات كتير في اليوم. جرّب بكرة.'],
    ['already_decided', 'This request was already decided.', 'الطلب ده اتقرر خلاص.'],
    ['cannot_cancel_after_decision', 'A decided request cannot be withdrawn.', 'الطلب اللي اتقرر مش بيتسحب.'],
    ['consent_required', 'You have to agree before we save your details.', 'لازم توافق قبل ما نحفظ بياناتك.'],
    ['already_registered', 'You already have a graduate profile.', 'عندك ملف خريج بالفعل.'],
    ['invalid_token', 'This confirmation link is not valid any more.', 'لينك التأكيد ده مش صالح خلاص.'],
    ['self_request', 'You cannot send a request to yourself.', 'مش تقدر تبعت طلب لنفسك.'],
    ['not_open_to_contact', 'This graduate is not open to requests.', 'الخريج ده مش متاح للطلبات.'],
    ['request_expired', 'This request has expired.', 'الطلب ده انتهت مدته.'],
    ['publish_forbidden', 'Publishing is not yours to do.', 'النشر مش من صلاحيتك.'],
    ['review_forbidden', 'Reviewing is not yours to do.', 'المراجعة مش من صلاحيتك.'],
    ['create_forbidden', 'Creating content is not yours to do.', 'إنشاء المحتوى مش من صلاحيتك.'],
    ['submit_forbidden', 'This is not yours to submit.', 'ده مش من حقك تقدّمه.'],
    ['edit_published_forbidden', 'Published content changes only with publishing rights.', 'المحتوى المنشور بيتغير بصلاحية نشر بس.'],
    ['unpublish_forbidden', 'Taking published content down needs publishing rights.', 'تنزيل محتوى منشور محتاج صلاحية نشر.'],
    ['archive_forbidden', 'Archiving needs publishing rights.', 'الأرشفة محتاجة صلاحية نشر.'],
    ['content_starts_draft', 'New content starts as a draft.', 'المحتوى الجديد بيبدأ مسودة.'],
    ['review_required', 'Review is on: submit it for review first.', 'المراجعة شغالة: قدّمه للمراجعة الأول.'],
    ['owner_not_allowed', 'That person cannot own this content.', 'الشخص ده مش ممكن يكون مالك المحتوى.'],
    ['bad_status', 'That status is not valid.', 'الحالة دي مش مقبولة.'],
    ['not_found', 'It is not there any more.', 'مش موجود خلاص.'],
    ['forbidden', 'This is not yours to change.', 'مش من حقك تعدّل ده.'],
    ['profile_not_found', 'Complete your profile first.', 'كمّل بيانات حسابك الأول.'],
    ['not_verified', 'A reviewed graduate profile is needed first.', 'محتاج ملف خريج اتراجع الأول.'],
    ['bad_url', 'The apply link has to start with https://', 'لينك التقديم لازم يبدأ بـhttps://'],
    ['too_short', 'Fill the title, the company and a short description.', 'اكتب المسمى والشركة ووصف قصير.'],
    ['bad_section', 'That type of opportunity is not accepted here.', 'نوع الفرصة ده مش مقبول هنا.'],
];

export function newTabError(e: unknown): string {
    const raw = String((e as { message?: string })?.message ?? e ?? '');
    for (const [code, en, ar] of ERRORS) if (raw.includes(code)) return pickLang(en, ar);
    if (/bad_transition/.test(raw)) return pickLang('That step is not allowed from this state.', 'الخطوة دي مش مسموحة من الحالة الحالية.');
    if (typeof console !== 'undefined') console.warn('[newtabs]', raw);
    return pickLang('Something went wrong. Try again.', 'حصل خطأ. جرّب تاني.');
}

/* ---- activities ---- */
export const activitySave = (payload: Record<string, unknown>) =>
    rpc<{ ok: boolean; id: number; status: ActivityStatus }>('activity_save', { p_payload: payload });
export const activityStatus = (id: number, status: ActivityStatus, note?: string) =>
    rpc<{ ok: boolean; id: number; status: ActivityStatus }>('activity_status', { p_id: id, p_status: status, p_note: note?.trim() ? note.trim() : null });
export const activityReorder = (faculty: string, committee: string, ids: number[]) =>
    rpc<{ ok: boolean; count: number }>('activity_reorder', { p_faculty: faculty, p_committee: committee, p_ids: ids });
export const joinRequest = (activityId: number, note?: string) =>
    rpc<{ ok: boolean; id: number; status: JoinStatus }>('activity_join_request', { p_activity_id: activityId, p_note: note?.trim() ? note.trim() : null });
export const joinCancel = (id: number) => rpc<{ ok: boolean }>('activity_join_cancel', { p_id: id });
export const joinDecide = (id: number, status: JoinStatus, note?: string) =>
    rpc<{ ok: boolean; id: number; status: JoinStatus }>('activity_join_decide', { p_id: id, p_status: status, p_note: note?.trim() ? note.trim() : null });
export const joinList = (activityId: number) => rpc<JoinRow[]>('activity_join_list', { p_activity_id: activityId });

/* ---- alumni ---- */
/* الاسم بالعربي والإنجليزي: full_name يفضل الأساسي، والاتنين بيظهروا في الدليل. */
export const alumniSetNames = (id: number, nameAr: string | null, nameEn: string | null) =>
    rpc<{ ok: boolean; id: number }>('alumni_set_names', { p_id: id, p_name_ar: nameAr, p_name_en: nameEn });

export const alumniRegister = (payload: Record<string, unknown>) =>
    rpc<{ ok: boolean; id: number; status: ActivityStatus; verify_token: string }>('alumni_register', { p_payload: payload });

/* ربط الخريج بالقسم والبرنامج من لائحة المنصة (معرّفات data.ts) بدل نص حر. */
export const alumniSetLinks = (id: number, deptId: string | null, programId: string | null) =>
    rpc<{ ok: boolean; id: number }>('alumni_set_links', { p_id: id, p_dept: deptId, p_program: programId });
export const alumniVerify = (token: string) => rpc<{ ok: boolean; id: number; verification: string }>('alumni_verify', { p_token: token });
export const alumniSave = (payload: Record<string, unknown>) =>
    rpc<{ ok: boolean; id: number; status: ActivityStatus }>('alumni_save', { p_payload: payload });
export const alumniReview = (id: number, status: ActivityStatus, note?: string) =>
    rpc<{ ok: boolean; id: number; status: ActivityStatus }>('alumni_admin_review', { p_id: id, p_status: status, p_note: note?.trim() ? note.trim() : null });
/* An admin adds a graduate who has no account on the site yet: one row at a time
   or from a CSV. It lands as a draft and is published from the same list, so
   nothing reaches the directory without a second look. */
export const alumniAdminAdd = (payload: Record<string, unknown>) =>
    rpc<{ ok: boolean; id: number; status: ActivityStatus }>('alumni_admin_add', { p_payload: payload });
/* عدّاد "مستنيين الموافقة" في لوحة الإدارة. بيقرأ نفس الجدول اللي اللوحة بتقرأ منه،
   فالحماية (RLS) هي اللي بتحدد النطاق: مشرف الكلية بيشوف كليته، والسوبر بيشوف الكل. */
export async function alumniQueueCount(): Promise<number> {
    /* ٢٧ ديسمبر: كان بيسحب لحد ٥٠٠ صف عشان يعدّهم — قراءة كاملة للجدول عشان رقم واحد.
       بقى HEAD مع count=exact: السيرفر بيرجّع العدد في الهيدر ومفيش أي صف بيتنقل. */
    try {
        const r = await rest('/alumni_profiles?select=id&deleted_at=is.null&status=in.(pending,draft)&limit=1', {
            method: 'HEAD',
            headers: { Prefer: 'count=exact', Range: '0-0' },
        });
        const cr = r.headers.get('content-range') || '';
        const n = Number(cr.split('/')[1]);
        return Number.isFinite(n) && n >= 0 ? n : 0;
    } catch { return 0; }
}
export const contactRequest = (alumniId: number, purpose: string, message: string) =>
    rpc<{ ok: boolean; id: number; status: ContactStatus; reaches_alumni_in_app: boolean }>('alumni_contact_request', { p_alumni_id: alumniId, p_purpose: purpose, p_message: message });
export const contactDecide = (id: number, status: 'approved' | 'declined', note?: string) =>
    rpc<{ ok: boolean; id: number; status: ContactStatus }>('alumni_contact_decide', { p_id: id, p_status: status, p_note: note?.trim() ? note.trim() : null });
export const contactList = (alumniId: number) => rpc<ContactRow[]>('alumni_contact_list', { p_alumni_id: alumniId });

/* A reviewed graduate posts an opening: it lands in the same opportunities table,
   so it shows here and in the Opportunities tab, labelled as posted by a graduate. */
export const postOpportunity = (p: {
    title: string; org: string; kind?: string | null; description: string;
    section?: string; closes_at?: string | null; apply_url: string;
}) => rpc<{ ok: boolean; id: number; section: string }>('alumni_post_opportunity', {
    p_payload: {
        title: p.title, org: p.org, kind: p.kind || null, description: p.description,
        section: p.section || 'jobs', closes_at: p.closes_at || null, apply_url: p.apply_url,
    },
});

/* ---- dates ----
   The interface language decides the date language, not the browser default: in
   Arabic the date and the time are Arabic (٢٠ ديسمبر ٢٠٢٦، ١:٠٦ م), never English. */
const LOCALE = () => (currentLang() === 'ar' ? 'ar-EG' : 'en-GB');

/* Month names, not numeric dd/mm/yyyy: inside Arabic right-to-left text a numeric date
   reorders visually and reads wrong. "١٥ يناير ٢٠٢٧" can only be read one way. */
const AR_DATE: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' };
const EN_DATE: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' };
const AR_TIME: Intl.DateTimeFormatOptions = { hour: 'numeric', minute: '2-digit' };
const EN_TIME: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit' };

/* "1 graduate matches" / "3 graduates match", and the Arabic forms that go with them:
   singular, dual, then the plural that fits the count. A raw count with "(s)" is not
   English and not Arabic. */
export function graduatesMatchLabel(n: number): string {
    return plural(n,
        { one: '{n} graduate matches.', other: '{n} graduates match.' },
        { zero: 'مفيش خريج مطابق.', one: 'خريج واحد مطابق.', two: 'خريجان مطابقان.', few: '{n} خريجين مطابقين.', many: '{n} خريج مطابق.' },
        (x) => new Intl.NumberFormat(LOCALE()).format(x));
}

export function fmtDateTime(iso: string | null | undefined): string {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    const ar = currentLang() === 'ar';
    try { return d.toLocaleString(LOCALE(), { ...(ar ? AR_DATE : EN_DATE), ...(ar ? AR_TIME : EN_TIME) }); }
    catch { return d.toLocaleString(); }
}

export function fmtDate(iso: string | null | undefined): string {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    try { return d.toLocaleDateString(LOCALE(), currentLang() === 'ar' ? AR_DATE : EN_DATE); }
    catch { return d.toLocaleDateString(); }
}

/* ---- display text ---- */
export function activityStatusText(s: ActivityStatus): string {
    return pickLang(
        ({ draft: 'Draft', pending: 'Waiting for review', published: 'Published', rejected: 'Rejected', archived: 'Archived' } as Record<ActivityStatus, string>)[s],
        ({ draft: 'مسودة', pending: 'مستني موافقة', published: 'منشور', rejected: 'مرفوض', archived: 'مؤرشف' } as Record<ActivityStatus, string>)[s],
    );
}
export function joinStatusText(s: JoinStatus): string {
    return pickLang(
        ({ pending: 'Waiting', approved: 'Approved', rejected: 'Rejected', waitlisted: 'On the waiting list' } as Record<JoinStatus, string>)[s],
        ({ pending: 'مستني', approved: 'مقبول', rejected: 'مرفوض', waitlisted: 'قايمة انتظار' } as Record<JoinStatus, string>)[s],
    );
}
export function contactStatusText(s: ContactStatus): string {
    return pickLang(
        ({ pending: 'Waiting', approved: 'Approved', declined: 'Declined', expired: 'Expired' } as Record<ContactStatus, string>)[s],
        ({ pending: 'مستني', approved: 'مقبول', declined: 'مرفوض', expired: 'انتهت' } as Record<ContactStatus, string>)[s],
    );
}
export const committeeLabel = (id: string) => {
    const c = COMMITTEES.find((x) => x.id === id);
    return c ? pickLang(c.en, c.ar) : id;
};
/* ------------------------- صور الأنشطة -------------------------
   ٣١ ديسمبر: نفس قواعد صور الأخبار بالحرف (JPG/PNG/WebP · ٣ ميجا · نفس فحص
   المحتوى)، وبتتحفظ في نفس المخزن تحت مسار activities/. الرفع بيمشي على
   الـworker لأنه هو اللي بيكلم التخزين بمفاتيحه. */
export const ACT_IMG_MAX = 3 * 1024 * 1024;
export const activityImageUrl = (key: string) => `${WORKER_BASE}/activity-image?key=${encodeURIComponent(key)}`;
export function validateActivityImage(f: File): string {
    if (!/^image\/(jpeg|png|webp)$/.test(f.type) || !/\.(jpe?g|png|webp)$/i.test(f.name)) {
        return pickLang('The image must be a JPG, PNG or WebP.', 'الصورة لازم تكون JPG أو PNG أو WebP.');
    }
    if (f.size > ACT_IMG_MAX) return pickLang('The image is larger than 3 MB. Make it smaller and try again.', 'الصورة أكبر من ٣ ميجابايت. صغّرها وجرّب تاني.');
    if (f.size === 0) return pickLang('The file is empty.', 'الملف فاضي.');
    return '';
}
export async function uploadActivityImage(f: File, faculty: string): Promise<string> {
    const form = new FormData();
    form.set('file', f);
    form.set('faculty', faculty);
    const at = await ensureFreshToken();
    const r = await fetch(`${WORKER_BASE}/activity-image-upload`, { method: 'POST', headers: { Authorization: `Bearer ${at}` }, body: form });
    const data = await r.json().catch(() => ({} as { error?: string; key?: string }));
    if (!r.ok || !data.key) throw new Error(data.error || pickLang('The image could not be uploaded. Try again.', 'مش قادرين نرفع الصورة. جرّب تاني.'));
    return data.key;
}
/* أيقونة كل لجنة — بتتستخدم لما النشاط مالوش صورة. */
export const COMMITTEE_ICON: Record<string, string> = {
    scientific: 'microscope', cultural: 'journal', artistic: 'spark',
    sports: 'target', social: 'users', scouts: 'globe',
};
export const committeeIcon = (id: string) => COMMITTEE_ICON[id] || 'megaphone';

/* القيم دي مطابقة لقيد acr_purpose_chk في القاعدة بالحرف. */
export const PURPOSE_LABELS: { id: string; en: string; ar: string }[] = [
    { id: 'mentoring', en: 'Mentoring', ar: 'إرشاد' },
    { id: 'job', en: 'Work or training', ar: 'شغل أو تدريب' },
    { id: 'question', en: 'A question about the field', ar: 'سؤال عن المجال' },
    { id: 'collaboration', en: 'Collaboration or research', ar: 'تعاون أو بحث' },
];
