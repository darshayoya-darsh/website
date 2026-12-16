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
export type DeckErrCode = 'no-session' | 'offline' | 'cap' | 'size' | 'fail';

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

/* كل مسارات الصور اللي بتظهر في الإصدارات — بتتحفظ عشان الرجوع لإصدار قديم
   يلاقي صوره. من غير كده الصورة القديمة بتتشال والرجوع بيطلع شريحة من غير صورة. */
function versionPaths(versions: DeckVersion[]): Set<string> {
    const out = new Set<string>();
    const walk = (v: unknown) => {
        if (typeof v === 'string') { if (/^[0-9a-f-]{36}\//i.test(v)) out.add(v); return; }
        if (Array.isArray(v)) { v.forEach(walk); return; }
        if (v && typeof v === 'object') { for (const x of Object.values(v as Record<string, unknown>)) walk(x); }
    };
    walk(versions);
    return out;
}

/* بيشيل صور العرض اللي مابقاش فيه شريحة بتستخدمها ولا إصدار محفوظ بيشاور عليها. */
async function pruneDeck(deckId: string, keep: Set<string>): Promise<void> {
    const paths = await deckAssetPaths(deckId);
    const drop = paths.filter((p) => !keep.has(p));
    if (!drop.length) return;
    await removeObjects(drop);
    for (const p of drop) {
        await rest(`deck_assets?path=eq.${encodeURIComponent(p)}`, { method: 'DELETE' }).catch(() => { /* الصف يتمسح مع العرض على أسوأ حال */ });
    }
}

/* ---------- الإصدارات: آخر ٥ نسخ، بفروق مش نسخ كاملة ----------

   الفكرة: العرض الحالي نفسه هو الأساس. كل حفظ بيخزّن فرق بين الحالة اللي قبله
   والحالة الجديدة، والفروق دي بتتطبّق بالعكس لما الطالب يرجع لنسخة قديمة.
   مفيش نسخة كاملة متخزّنة، والصف الحالي ما بيتمسّش وقت الرجوع — فلو حصلت مشكلة
   في أي فرق، العرض الحالي موجود زي ما هو. */

export const VERSIONS_KEEP = 5;

/* فرق واحد: قيمة قديمة وقيمة جديدة لكل حقل اتغيّر. */
export type DeckDiff = {
    /* إعدادات العرض: [قديم، جديد] */
    s?: Record<string, [unknown, unknown]>;
    /* حقول الشرائح اللي بتفضل بنفس المعرّف */
    sl?: Record<string, Record<string, [unknown, unknown]>>;
    /* شرائح اتضافت (بتتشال عند الرجوع) */
    add?: string[];
    /* شرائح اتشالت (بترجع عند الرجوع) */
    del?: Record<string, DeckSlide>;
    /* الترتيب قبل وبعد */
    ord?: [string[], string[]];
};

export type DeckVersion = { seq: number; at: string; title: string; bytes: number; diff: DeckDiff };
type SerDeck = { settings: DeckSettings; slides: DeckSlide[] };

const sameJson = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/* مقارنة حالة قديمة بحالة جديدة. بترجّع null لو مفيش أي فرق. */
export function diffDeck(a: SerDeck, b: SerDeck): DeckDiff | null {
    const d: DeckDiff = {};
    const sk = new Set([...Object.keys(a.settings || {}), ...Object.keys(b.settings || {})]);
    const s: Record<string, [unknown, unknown]> = {};
    for (const k of sk) {
        const av = (a.settings as Record<string, unknown>)[k];
        const bv = (b.settings as Record<string, unknown>)[k];
        if (!sameJson(av, bv)) s[k] = [av, bv];
    }
    if (Object.keys(s).length) d.s = s;

    const am = new Map(a.slides.map((x) => [x.id, x]));
    const bm = new Map(b.slides.map((x) => [x.id, x]));
    const sl: Record<string, Record<string, [unknown, unknown]>> = {};
    for (const [id, bs] of bm) {
        const as = am.get(id);
        if (!as) continue;
        const fields: Record<string, [unknown, unknown]> = {};
        const keys = new Set([...Object.keys(as), ...Object.keys(bs)]);
        for (const k of keys) {
            if (k === 'id') continue;
            const av = (as as Record<string, unknown>)[k];
            const bv = (bs as Record<string, unknown>)[k];
            if (!sameJson(av, bv)) fields[k] = [av, bv];
        }
        if (Object.keys(fields).length) sl[id] = fields;
    }
    if (Object.keys(sl).length) d.sl = sl;

    const add = b.slides.filter((x) => !am.has(x.id)).map((x) => x.id);
    if (add.length) d.add = add;
    const del: Record<string, DeckSlide> = {};
    for (const x of a.slides) if (!bm.has(x.id)) del[x.id] = x;
    if (Object.keys(del).length) d.del = del;

    const ao = a.slides.map((x) => x.id);
    const bo = b.slides.map((x) => x.id);
    if (!sameJson(ao, bo)) d.ord = [ao, bo];

    return Object.keys(d).length ? d : null;
}

/* تطبيق الفرق بالعكس: من الحالة الأحدث للحالة اللي قبله. */
export function undoDiff(cur: SerDeck, d: DeckDiff): SerDeck {
    const settings: Record<string, unknown> = { ...(cur.settings as unknown as Record<string, unknown>) };
    for (const [k, v] of Object.entries(d.s || {})) {
        if (v[0] === undefined) delete settings[k];
        else settings[k] = v[0];
    }
    let slides = cur.slides.map((x) => ({ ...x }));
    if (d.sl) {
        slides = slides.map((x) => {
            const f = d.sl![x.id];
            if (!f) return x;
            const next: Record<string, unknown> = { ...(x as unknown as Record<string, unknown>) };
            for (const [k, v] of Object.entries(f)) {
                if (v[0] === undefined) delete next[k];
                else next[k] = v[0];
            }
            return next as unknown as DeckSlide;
        });
    }
    if (d.add && d.add.length) slides = slides.filter((x) => !d.add!.includes(x.id));
    if (d.del) {
        for (const [id, obj] of Object.entries(d.del)) {
            if (!slides.some((x) => x.id === id)) slides.push(obj);
        }
    }
    if (d.ord) {
        const order = d.ord[0];
        const m = new Map(slides.map((x) => [x.id, x]));
        const sorted = order.map((id) => m.get(id)).filter(Boolean) as DeckSlide[];
        for (const x of slides) if (!order.includes(x.id)) sorted.push(x);
        slides = sorted;
    }
    return { settings: settings as unknown as DeckSettings, slides };
}

const byteLen = (v: unknown) => {
    try { return new TextEncoder().encode(JSON.stringify(v)).length; } catch { return 0; }
};

/* ---------- الحفظ والفتح والمسح ---------- */

export type SaveResult = { id: string; slides: DeckSlide[] };

const isData = (v?: string): v is string => !!v && v.startsWith('data:');

/* صور الشريحة: الصورة الأساسية والإضافية. كل واحدة ليها مسار في المخزن، والصف
   ما بيشيلش أي data: — ولا صورة جوّه الداتابيز. */
type ImgSlot = { kind: 'main' } | { kind: 'extra'; index: number };
function imageSlots(sl: DeckSlide): { slot: ImgSlot; src: string; path?: string }[] {
    const out: { slot: ImgSlot; src: string; path?: string }[] = [];
    if (sl.image) out.push({ slot: { kind: 'main' }, src: sl.image, path: sl.imagePath });
    (sl.extra || []).forEach((e, i) => { if (e && e.src) out.push({ slot: { kind: 'extra', index: i }, src: e.src, path: e.path }); });
    return out;
}
/* الصور بترجع من المخزن كـ data: عشان المعاينة تشتغل زي أول مرة. */
async function hydrate(slides: DeckSlide[]): Promise<DeckSlide[]> {
    const out: DeckSlide[] = [];
    for (const s of slides) {
        const next: DeckSlide = { ...s };
        if (next.imagePath) next.image = (await getObject(next.imagePath).catch(() => '')) || undefined;
        if (next.extra && next.extra.length) {
            const ex: NonNullable<DeckSlide['extra']> = [];
            for (const e of next.extra) {
                if (!e.path) { ex.push(e); continue; }
                const src = await getObject(e.path).catch(() => '');
                ex.push({ ...e, src: src || '' });
            }
            next.extra = ex.filter((e) => !!e.src);
        }
        out.push(next);
    }
    return out;
}

/* الصف زي ما هو متخزّن: الإعدادات والشرائح والإصدارات. */
async function readRow(id: string): Promise<{ settings: DeckSettings; slides: DeckSlide[]; versions: DeckVersion[]; at: string } | null> {
    const r = await rest(`decks?id=eq.${encodeURIComponent(id)}&select=data,updated_at`);
    if (!r.ok) return null;
    const rows = await r.json().catch(() => []);
    const row = Array.isArray(rows) && rows[0] ? rows[0] : null;
    const data = row ? row.data : null;
    if (!data || !data.settings || !Array.isArray(data.slides)) return null;
    return {
        settings: data.settings as DeckSettings,
        slides: data.slides as DeckSlide[],
        versions: Array.isArray(data.versions) ? (data.versions as DeckVersion[]) : [],
        at: typeof row.updated_at === 'string' ? row.updated_at : '',
    };
}

/* نفس الشرائح بس من غير بايتات الصور اللي اترفعت خلاص (بتفضل في الذاكرة للمعاينة). */
function stripUploaded(slides: DeckSlide[]): DeckSlide[] {
    return slides.map((s) => {
        const next: DeckSlide = { ...s };
        if (isData(next.image) && next.imagePath) next.image = undefined;
        if (next.extra && next.extra.length) {
            next.extra = next.extra.map((e) => (isData(e.src) && e.path ? { ...e, src: '' } : e));
        }
        return next;
    });
}

export const DECK_DATA_MAX = 256 * 1024;

export async function saveDeck(settings: DeckSettings, slides: DeckSlide[], existingId?: string | null): Promise<SaveResult> {
    const user = needUser();
    const id = existingId || newId();

    /* ١) الصف الأول: العرض بيتكتب قبل صوره، لأن صف الصورة مربوط بالعرض (مفتاح
       أجنبي) — لو رفعنا الأول، الإدخال بيترفض. الصور الجديدة بتتكتب بعد كده. */
    /* الإصدارات: بنقرا الصف اللي قبل الحفظ عشان نحسب الفرق بينه وبين الجديد.
       لو القراءة فشلت، بنكمّل حفظ عادي من غير ما نضيّع الصف الحالي. */
    const prev = existingId ? await readRow(existingId).catch(() => null) : null;
    let versions: DeckVersion[] = prev ? prev.versions : [];

    const pending = slides.reduce((n, s) => n + imageSlots(s).filter((x) => isData(x.src) && !x.path).length, 0);
    /* سقف الصور بيتفحص قبل أي كتابة: الحفظ اللي هيفشل ما بيسيبش نص محفوظ وصورة ناقصة. */
    if (pending) {
        const usedNow = await imageUsage();
        if (usedNow + pending > IMG_CAP) throw fail('cap', String(usedNow));
    }
    const baseSlides = stripUploaded(slides.map((s) => {
        /* اللي لسه ما اترفعش بيتشال من الصف الأول ويرجع بعد الرفع. */
        const keep: DeckSlide = { ...s };
        if (isData(keep.image) && !keep.imagePath) keep.image = undefined;
        if (keep.extra && keep.extra.length) keep.extra = keep.extra.map((e) => (isData(e.src) && !e.path ? { ...e, src: '' } : e));
        return keep;
    }));
    /* created: الصف موجود ولا لسه بيتعمل. أول كتابة POST، وأي كتابة بعدها PATCH
       على نفس المعرّف — من غير الحالة دي الكتابة التانية بتحاول تعمل صف تاني. */
    let created = !!existingId;
    const writeRow = async (rows: DeckSlide[]) => {
        const data = { v: 2, settings, slides: stripUploaded(rows), versions };
        /* الحد الحقيقي لعدد الشرائح هو حجم بيانات العرض: قاعدة البيانات بترفض أي صف
           أكبر من ٢٥٦ ك.ب، فبنقولها للطالب بالسبب والحل قبل ما نحاول نحفظ. */
        if (new TextEncoder().encode(JSON.stringify(data)).length > DECK_DATA_MAX) throw fail('size');
        const body = JSON.stringify({ title: settings.title.trim(), data });
        const r = created
            ? await rest(`decks?id=eq.${encodeURIComponent(id)}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body })
            : await rest('decks', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ id, user_id: user.id, title: settings.title.trim(), data }) });
        if (!r.ok) throw fail('fail');
        created = true;
    };
    await writeRow(baseSlides);

    if (existingId) {
        const keep = new Set<string>();
        for (const s of slides) for (const x of imageSlots(s)) if (x.path) keep.add(x.path);
        for (const p of versionPaths(prev ? prev.versions : [])) keep.add(p);
        await pruneDeck(id, keep);
    }

    let out: DeckSlide[] = slides;
    if (pending) {
        out = [];
        const added: { path: string; bytes: number }[] = [];
        const upload = async (dataUrl: string): Promise<string> => {
            const blob = await shrinkImage(dataUrl);
            const path = `${user.id}/${id}/${newId()}.jpg`;
            await putObject(path, blob);
            added.push({ path, bytes: blob.size });
            return path;
        };
        for (const s of slides) {
            const next: DeckSlide = { ...s };
            if (isData(next.image) && !next.imagePath) next.imagePath = await upload(next.image);
            if (next.extra && next.extra.length) {
                const ex: NonNullable<DeckSlide['extra']> = [];
                for (const e of next.extra) {
                    ex.push(isData(e.src) && !e.path ? { ...e, path: await upload(e.src) } : e);
                }
                next.extra = ex;
            }
            out.push(next);
        }

        const rows = added.map((a) => ({ user_id: user.id, deck_id: id, path: a.path, bytes: a.bytes }));
        const r = await rest('deck_assets', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(rows) });
        if (!r.ok) {
            await removeObjects(added.map((a) => a.path));
            /* الصف كان اتكتب قبل الرفع، فبنرجّعه لحالته القديمة: الحفظ اللي فشل
               ما بيسيبش العرض نصف محفوظ. */
            if (prev) await writeRow(prev.slides).catch(() => { /* الصف القديم لسه موجود */ });
            const body = await r.json().catch(() => ({} as Record<string, unknown>));
            const code = String((body as Record<string, unknown>).code || '');
            throw fail(code === '23514' ? 'cap' : 'fail');
        }
    }

    /* الفرق بيتحسب على الحالة النهائية (بعد رفع الصور) عشان المسارات تكون هي هي
       في النسختين، والفرق يبقى نص صغير مش صورة. */
    let changed = !!pending;
    if (prev) {
        const d = diffDeck({ settings: prev.settings, slides: prev.slides }, { settings, slides: stripUploaded(out) });
        if (d) {
            const seq = (versions[versions.length - 1]?.seq || 0) + 1;
            /* عنوان الإصدار = عنوان الحالة اللي بيرجّعها (الحالة القديمة)، مش الجديدة:
               الطالب بيدوس «رجّع» فيلاقي نفس العنوان اللي مكتوب جنب الزرار. */
            versions = [...versions, { seq, at: prev.at || new Date().toISOString(), title: (prev.settings.title || '').trim(), bytes: byteLen(d), diff: d }].slice(-VERSIONS_KEEP);
            changed = true;
        }
    }

    /* الصف بيتكتب تاني بس لو فيه حاجة جديدة: صور اترفعت أو إصدار اتسجّل. */
    if (changed) await writeRow(out);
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
    const slides = await hydrate(data.slides as DeckSlide[]);
    return { settings: data.settings as DeckSettings, slides };
}

/* آخر ٥ إصدارات: من الأحدث للأقدم، ومعاها حجم كل فرق بالبايت. */
export async function listVersions(id: string): Promise<{ versions: DeckVersion[]; bytes: number }> {
    needUser();
    const row = await readRow(id);
    if (!row) throw fail('fail');
    const vs = row.versions.slice().sort((a, b) => b.seq - a.seq);
    return { versions: vs, bytes: vs.reduce((n, v) => n + (v.bytes || 0), 0) };
}

/* الرجوع لنسخة قديمة: بنطبّق الفروق بالعكس من الحالة الحالية. الحالة الحالية
   ما بتتمسحش — بتفضل زي ما هي في الصف لحد ما الطالب يحفظ، وقتها بتتحوّل لإصدار. */
export async function restoreVersion(id: string, seq: number): Promise<{ settings: DeckSettings; slides: DeckSlide[] }> {
    needUser();
    const row = await readRow(id);
    if (!row) throw fail('fail');
    const chain = row.versions.slice().sort((a, b) => a.seq - b.seq);
    const idx = chain.findIndex((v) => v.seq === seq);
    if (idx < 0) throw fail('fail');
    let state: SerDeck = { settings: row.settings, slides: row.slides };
    for (let j = chain.length - 1; j >= idx; j--) state = undoDiff(state, chain[j].diff);
    const slides = await hydrate(state.slides);
    return { settings: state.settings, slides };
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
