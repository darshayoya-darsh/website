import { ensureFreshToken, SUPA_URL, SUPA_KEY } from './auth';

/* صندوق المقترحات — المرحلة الأولى: إرسال (مسجلون أكملوا بياناتهم الدراسية فقط)،
   رقم مرجعي عشوائي، متابعة عامة بالحالة فقط، وإدارة للسوبر أدمن.
   الحماية في قاعدة البيانات (RLS + RPCs)، والمرفقات صور فقط حتى 2MB عبر Worker/B2. */

const WORKER = 'https://azu-science-agent.darshayoya.workers.dev';

export type SuggCategory = 'suggestion' | 'complaint' | 'technical' | 'inquiry' | 'praise';
export type SuggStatus = 'received' | 'reviewing' | 'working' | 'done' | 'closed';

export const SUGG_CAT_AR: Record<SuggCategory, string> = { suggestion: 'مقترح', complaint: 'شكوى', technical: 'مشكلة تقنية', inquiry: 'استفسار', praise: 'إشادة' };
export const SUGG_STATUS_AR: Record<SuggStatus, string> = { received: 'تم الاستلام', reviewing: 'قيد المراجعة', working: 'جارٍ العمل عليه', done: 'تم التنفيذ', closed: 'تم إغلاق الطلب' };
export const SUGG_SECTIONS = ['الأقسام الأساسية', 'البرامج المتميزة', 'الملفات والمحاضرات', 'الجداول', 'الأدوات', 'البحث العلمي', 'المنح الدراسية', 'التجارب والخبرات', 'الفرص', 'الأخبار', 'المساعد الذكي', 'الحساب وتسجيل الدخول', 'أخرى'];

export interface SuggRow {
    id: number; ref: string; title: string; category: SuggCategory; target_section: string;
    description: string; attachment_key: string | null; contact_name: string; contact_email: string;
    status: SuggStatus; admin_notes: string | null; archived: boolean; created_at: string; updated_at: string;
}
export interface SuggTrackResult {
    title: string; category: SuggCategory; status: SuggStatus; created_at: string;
    history: { status: SuggStatus; at: string }[] | null;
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

/* إرسال مقترح. يرجع الرقم المرجعي. */
export async function suggSubmit(f: { title: string; category: SuggCategory; target_section: string; description: string; attachment_key: string | null; contact_name: string; contact_email: string }): Promise<string> {
    const r = await rest('/rpc/sugg_submit', { method: 'POST', body: JSON.stringify({ p_title: f.title, p_category: f.category, p_target_section: f.target_section, p_description: f.description, p_attachment_key: f.attachment_key, p_contact_name: f.contact_name, p_contact_email: f.contact_email }) });
    return r.json();
}

/* متابعة بالرقم المرجعي: متاحة للجميع وترجع الحالة وسجلها فقط. */
export async function suggTrack(ref: string): Promise<SuggTrackResult> {
    const r = await rest('/rpc/sugg_track', { method: 'POST', body: JSON.stringify({ p_ref: ref }) }, false);
    const rows = await r.json();
    if (!rows[0]) throw new Error('الرقم المرجعي غير موجود.');
    return rows[0];
}

/* رفع صورة مرفقة (صور فقط، حتى 2MB). */
export async function suggUploadImage(file: File): Promise<string> {
    const at = await ensureFreshToken();
    const form = new FormData();
    form.append('file', file);
    const r = await fetch(`${WORKER}/sugg-image-upload`, { method: 'POST', headers: { Authorization: `Bearer ${at}` }, body: form });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || 'تعذر رفع الصورة. أعد المحاولة.');
    return d.key as string;
}

/* ---------- إدارة السوبر أدمن ---------- */

export async function suggListAdmin(): Promise<SuggRow[]> {
    const r = await rest('/suggestions?select=id,ref,title,category,target_section,description,attachment_key,contact_name,contact_email,status,admin_notes,archived,created_at,updated_at&order=created_at.desc&limit=500');
    return r.json();
}

export async function suggSetStatus(id: number, status: SuggStatus): Promise<void> {
    await rest(`/suggestions?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify({ status }), headers: { Prefer: 'return=minimal' } });
}

export async function suggSaveNotes(id: number, admin_notes: string): Promise<void> {
    await rest(`/suggestions?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify({ admin_notes: admin_notes || null }), headers: { Prefer: 'return=minimal' } });
}

export async function suggSetArchived(id: number, archived: boolean): Promise<void> {
    await rest(`/suggestions?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify({ archived }), headers: { Prefer: 'return=minimal' } });
}

export async function suggDelete(id: number): Promise<void> {
    await rest(`/suggestions?id=eq.${id}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
}

export async function suggHistory(id: number): Promise<{ status: SuggStatus; created_at: string }[]> {
    const r = await rest(`/suggestion_status_history?select=status,created_at&suggestion_id=eq.${id}&order=created_at.asc`);
    return r.json();
}

/* المرفق خاص: يُجلب بتوكن السوبر أدمن ويُعرض كرابط محلي مؤقت. */
export async function suggImageUrl(key: string): Promise<string> {
    const at = await ensureFreshToken();
    const r = await fetch(`${WORKER}/sugg-image?key=${encodeURIComponent(key)}`, { headers: { Authorization: `Bearer ${at}` } });
    if (!r.ok) throw new Error('تعذر فتح المرفق.');
    return URL.createObjectURL(await r.blob());
}
