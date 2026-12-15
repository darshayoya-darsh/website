/* حفظ العروض في حساب الطالب.
   العرض نفسه (الإعدادات والشرائح) بيتحفظ في جدول صغير، وصور الشرائح بتروح لمخزن
   خاص بمسارات <معرّف الطالب>/<معرّف العرض>/<معرّف الصورة>.jpg. الداتابيز مش
   بتشيل أي صورة جواها، فالجدول بيفضل صغير مهما كترت الصور.

   مساحة الصور: ٢٠ صورة لكل طالب، والحد مفروض في الداتابيز كمان (trigger)، مش هنا
   بس. اللي هنا بيمنع الطالب قبل ما يرفع، عشان الرسالة تبقى مفهومة مش خطأ سيرفر. */
import { SUPA_URL, SUPA_KEY, getAuth, ensureFreshToken } from './auth';
import type { DeckSettings, DeckSlide } from './deckModel';

const BUCKET = 'deck-assets';

/* أرقام الضغط: أقصى عرض ١٤٠٠ بكسل وجودة ٠.٧٥ — الصورة بتبقى حوالي ١٥٠ كيلوبايت،
   و٢٠ صورة = حوالي ٣ ميجا للطالب. */
export const IMG_MAX_W = 1400;
export const IMG_QUALITY = 0.75;
export const IMG_CAP = 20;

export type SavedDeck = { id: string; title: string; updated_at: string };
export type DeckErrCode = 'no-session' | 'offline' | 'cap' | 'fail';

export class DeckStoreError extends Error {
    code: DeckErrCode;
    constructor(code: DeckErrCode, message?: string) { super(message || code); this.code = code; }
}

const fail = (code: DeckErrCode, m?: string) => new DeckStoreError(code, m);

function newId(): string {
    const c = globalThis.crypto as Crypto | undefined;
    if (c && typeof c.randomUUID === 'function') return c.randomUUID();
    /* بديل بسيط لو المتصفح قديم: معرّف عشوائي بنفس الشكل. */
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (ch) => {
        const r = Math.floor(Math.random() * 16);
        return (ch === 'x' ? r : (r & 0x3) | 0x8).toString(16);
    });
}

async function authHeaders(extra: Record<string, string> = {}): Promise<Record<string, string>> {
    const at = await ensureFreshToken();
    return { apikey: SUPA_KEY, Authorization: `Bearer ${at}`, ...extra };
}

async function req(url: string, init: RequestInit): Promise<Response> {
    try {
        return await fetch(url, init);
    } catch {
        throw fail('offline');
    }
}

async function rest(path: string, init: RequestInit = {}): Promise<Response> {
    const headers = await authHeaders({ 'Content-Type': 'application/json', ...(init.headers as Record<string, string> || {}) });
    return req(`${SUPA_URL}/rest/v1/${path}`, { ...init, headers });
}

function needUser() {
    const s = getAuth();
    if (!s) throw fail('no-session');
    return s.user;
}

/* ---------- الصور: ضغط ورفع وتنزيل ---------- */

async function loadImage(src: string): Promise<HTMLImageElement> {
    return new Promise((res, rej) => {
        const img = new Image();
        img.onload = () => res(img);
        img.onerror = () => rej(fail('fail'));
        img.src = src;
    });
}

/* بتصغّر الصورة لأقصى عرض ١٤٠٠ بكسل وبترجّعها JPEG مضغوط جاهز للرفع. */
export async function shrinkImage(dataUrl: string): Promise<Blob> {
    const img = await loadImage(dataUrl);
    const srcW = img.naturalWidth || IMG_MAX_W;
    const srcH = img.naturalHeight || IMG_MAX_W;
    const w = Math.min(IMG_MAX_W, srcW);
    const h = Math.max(1, Math.round(srcH * (w / srcW)));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw fail('fail');
    ctx.drawImage(img, 0, 0, w, h);
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/jpeg', IMG_QUALITY));
    if (!blob) throw fail('fail');
    return blob;
}

async function putObject(path: string, blob: Blob): Promise<void> {
    const headers = await authHeaders({ 'Content-Type': 'image/jpeg', 'x-upsert': 'true' });
    const r = await req(`${SUPA_URL}/storage/v1/object/${BUCKET}/${path}`, { method: 'POST', headers, body: blob });
    if (!r.ok) throw fail('fail');
}

async function getObject(path: string): Promise<string> {
    const headers = await authHeaders();
    const r = await req(`${SUPA_URL}/storage/v1/object/${BUCKET}/${path}`, { headers });
    if (!r.ok) throw fail('fail');
    const blob = await r.blob();
    return new Promise((res, rej) => {
        const fr = new FileReader();
        fr.onload = () => res(String(fr.result || ''));
        fr.onerror = () => rej(fail('fail'));
        fr.readAsDataURL(blob);
    });
}

async function removeObjects(paths: string[]): Promise<void> {
    if (!paths.length) return;
    const headers = await authHeaders({ 'Content-Type': 'application/json' });
    await req(`${SUPA_URL}/storage/v1/object/${BUCKET}`, { method: 'DELETE', headers, body: JSON.stringify({ prefixes: paths }) }).catch(() => { /* الملف ممكن يكون اتشال قبل كده */ });
}

/* ---------- صفوف الصور ---------- */

async function deckAssetPaths(deckId: string): Promise<string[]> {
    const r = await rest(`deck_assets?deck_id=eq.${encodeURIComponent(deckId)}&select=path`);
    if (!r.ok) throw fail('fail');
    const rows = await r.json().catch(() => []);
    return Array.isArray(rows) ? rows.map((x: { path?: string }) => String(x.path || '')).filter(Boolean) : [];
}

/* عدد الصور المستخدمة على حساب الطالب (RLS بترجّع صفوفه هو بس). */
export async function imageUsage(): Promise<number> {
    needUser();
    const r = await rest('deck_assets?select=path');
    if (!r.ok) throw fail('fail');
    const rows = await r.json().catch(() => []);
    return Array.isArray(rows) ? rows.length : 0;
}

/* بيشيل صور العرض اللي مابقاش فيه شريحة بتستخدمها، وبيرجّع المساحة. */
async function pruneDeck(deckId: string, keep: Set<string>): Promise<void> {
    const paths = await deckAssetPaths(deckId);
    const drop = paths.filter((p) => !keep.has(p));
    if (!drop.length) return;
    await removeObjects(drop);
    for (const p of drop) {
        await rest(`deck_assets?path=eq.${encodeURIComponent(p)}`, { method: 'DELETE' }).catch(() => { /* الصف يتمسح مع العرض على أسوأ حال */ });
    }
}

/* ---------- الحفظ والفتح والمسح ---------- */

export type SaveResult = { id: string; slides: DeckSlide[] };

export async function saveDeck(settings: DeckSettings, slides: DeckSlide[], existingId?: string | null): Promise<SaveResult> {
    const user = needUser();
    const id = existingId || newId();
    const isData = (v?: string): v is string => !!v && v.startsWith('data:');

    /* ١) الصف الأول: العرض بيتكتب قبل صوره، لأن صف الصورة مربوط بالعرض (مفتاح
       أجنبي) — لو رفعنا الأول، الإدخال بيترفض. الصور الجديدة بتتكتب بعد كده. */
    const pending = slides.filter((s) => isData(s.image) && !s.imagePath);
    const baseSlides = slides.map((s) => (isData(s.image) && !s.imagePath ? { ...s, image: undefined } : s));
    /* created: الصف موجود ولا لسه بيتعمل. أول كتابة POST، وأي كتابة بعدها PATCH
       على نفس المعرّف — من غير الحالة دي الكتابة التانية بتحاول تعمل صف تاني. */
    let created = !!existingId;
    const writeRow = async (rows: DeckSlide[]) => {
        const data = { v: 1, settings, slides: rows.map((s) => (isData(s.image) ? { ...s, image: undefined } : s)) };
        const body = JSON.stringify({ title: settings.title.trim(), data });
        const r = created
            ? await rest(`decks?id=eq.${encodeURIComponent(id)}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body })
            : await rest('decks', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ id, user_id: user.id, title: settings.title.trim(), data }) });
        if (!r.ok) throw fail('fail');
        created = true;
    };
    await writeRow(baseSlides);

    if (existingId) {
        const keep = new Set(slides.map((s) => s.imagePath).filter(Boolean) as string[]);
        await pruneDeck(id, keep);
    }

    if (!pending.length) return { id, slides };

    const used = await imageUsage();
    if (used + pending.length > IMG_CAP) throw fail('cap', String(used));

    const out: DeckSlide[] = [];
    const added: { path: string; bytes: number }[] = [];
    for (const s of slides) {
        if (isData(s.image) && !s.imagePath) {
            const blob = await shrinkImage(s.image);
            const path = `${user.id}/${id}/${newId()}.jpg`;
            await putObject(path, blob);
            added.push({ path, bytes: blob.size });
            out.push({ ...s, imagePath: path });
        } else {
            out.push(s);
        }
    }

    const rows = added.map((a) => ({ user_id: user.id, deck_id: id, path: a.path, bytes: a.bytes }));
    const r = await rest('deck_assets', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(rows) });
    if (!r.ok) {
        await removeObjects(added.map((a) => a.path));
        const body = await r.json().catch(() => ({} as Record<string, unknown>));
        const code = String((body as Record<string, unknown>).code || '');
        throw fail(code === '23514' ? 'cap' : 'fail');
    }

    await writeRow(out);
    return { id, slides: out };
}

export async function listDecks(): Promise<SavedDeck[]> {
    needUser();
    const r = await rest('decks?select=id,title,updated_at&order=updated_at.desc&limit=50');
    if (!r.ok) throw fail('fail');
    const rows = await r.json().catch(() => []);
    return Array.isArray(rows) ? rows : [];
}

export async function openDeck(id: string): Promise<{ settings: DeckSettings; slides: DeckSlide[] }> {
    needUser();
    const r = await rest(`decks?id=eq.${encodeURIComponent(id)}&select=data`);
    if (!r.ok) throw fail('fail');
    const rows = await r.json().catch(() => []);
    const data = Array.isArray(rows) && rows[0] ? rows[0].data : null;
    if (!data || !data.settings || !Array.isArray(data.slides)) throw fail('fail');
    /* الصور بترجع من المخزن كـ data: عشان المعاينة تشتغل زي أول مرة. */
    const slides: DeckSlide[] = [];
    for (const s of data.slides as DeckSlide[]) {
        if (s.imagePath) {
            const image = await getObject(s.imagePath).catch(() => '');
            slides.push({ ...s, image: image || undefined });
        } else {
            slides.push(s);
        }
    }
    return { settings: data.settings as DeckSettings, slides };
}

export async function deleteDeck(id: string): Promise<void> {
    needUser();
    /* ١) الملفات من المخزن. ٢) صفوف الصور بنفسنا (مش معتمدين على الحذف المتسلسل
       بس). ٣) العرض. */
    const paths = await deckAssetPaths(id).catch(() => [] as string[]);
    await removeObjects(paths);
    await rest(`deck_assets?deck_id=eq.${encodeURIComponent(id)}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } }).catch(() => { /* الحذف المتسلسل بيكمّل */ });
    const r = await rest(`decks?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
    if (!r.ok) throw fail('fail');
}
