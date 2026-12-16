/* فحص الجودة قبل التصدير: بيمسك الحاجات اللي بتطلع عرض وحش أو ناقص قبل ما الطالب
   ينزّل الملف ويقدّمه. الفحص نصّي/هيكلي — سريع ومحلي، مفيش سيرفر. */
import { slideImages, type PlanSlide, type DeckSlide } from './deckModel';

export type QualityKind = 'empty' | 'title_long' | 'text_long' | 'image_small' | 'dup'
    | 'no_title' | 'short_point' | 'repeat_point' | 'too_many_points' | 'no_refs' | 'deck_long';
export type QualityIssue = {
    page: number;
    slideId: string;
    kind: QualityKind;
    /* نص مختصر للعرض في التنبيه: العنوان الطويل، أو أول النقطة الطويلة. */
    detail?: string;
};

/* حدود عملية من واقع الشريحة: العنوان بيتصغّر لآخر حد مقروء، وبعد كده بيتقص. */
export const TITLE_SOFT_MAX = 85;
export const POINT_SOFT_MAX = 200;
/* أقل عرض بكسل لصورة تتحط في شريحة ٤:٣ من غير ما تبان مبكسلة. */
export const IMAGE_MIN_PX = 500;

const norm = (s: string) => s.replace(/\s+/g, ' ').trim();

/* شرائح فاضية: الشريحة اللي الطالب ضافها وما كتبش فيها حاجة بتتشال من العرض في السكوت،
   فالفحص بيقرا الكروت نفسها مش الخطة بس. */
export function checkEmptyCards(slides: DeckSlide[], plan: PlanSlide[]): QualityIssue[] {
    const out: QualityIssue[] = [];
    for (const sl of slides) {
        const has = sl.title.trim() || sl.bullets.trim() || sl.table?.rows.length || sl.chart?.rows.length || sl.image;
        if (has) continue;
        const pg = plan.find((p) => p.srcId === sl.id)?.page;
        out.push({ page: pg === undefined ? 0 : pg + 1, slideId: sl.id, kind: 'empty' });
    }
    return out;
}

/* فحص المحتوى الأكاديمي: مش تنسيق — أسئلة بتتسأل على كل عرض علمي قبل ما يتقدّم.
   شرائح من غير عنوان، نقط مبهمة قصيرة، نقطة مكررة، شريحة مزنوقة بالنقط، عرض من غير
   مراجع، وعرض أطول من وقته. */
export function checkAcademic(plan: PlanSlide[], slides: DeckSlide[], hasRefs: boolean): QualityIssue[] {
    const out: QualityIssue[] = [];
    const body = plan.filter((p) => p.kind === 'body');
    for (const p of body) {
        const id = p.srcId || '';
        if (!p.title.trim() && (p.bullets.length || p.table?.rows.length || p.chart?.rows.length)) {
            out.push({ page: p.page + 1, slideId: id, kind: 'no_title' });
        }
        const seen = new Set<string>();
        for (const b of p.bullets) {
            const tx = b.text.trim();
            /* نقطة قصيرة أوي = مكان محجوز. حرفين أو أقل، أو أرقام/رموز بس. الكلمات
               العربية القصيرة زي «كأس» و«قمع» مش مشكلة، فما تتعلّمش. */
            if (tx && (tx.length <= 2 || /^[\d\s.,،٪%+\-*/=()]+$/.test(tx))) {
                out.push({ page: p.page + 1, slideId: id, kind: 'short_point', detail: tx });
            }
            const k = tx.replace(/\s+/g, ' ');
            if (k.length > 3 && seen.has(k)) out.push({ page: p.page + 1, slideId: id, kind: 'repeat_point', detail: tx.slice(0, 50) });
            seen.add(k);
        }
    }
    /* عدد النقط بيتقاس على الكارت نفسه: الخطة بتقسّم النقط على شرائح «تابع»، فلو
       قيسناها على الخطة العدد الكبير ما بيظهرش أبدًا. */
    for (const sl of slides) {
        const n = sl.bullets.split('\n').filter((l) => l.trim()).length;
        if (n > 8) {
            const pg = plan.find((p) => p.srcId === sl.id)?.page;
            out.push({ page: pg === undefined ? 0 : pg + 1, slideId: sl.id, kind: 'too_many_points', detail: String(n) });
        }
    }
    if (body.length >= 6 && !hasRefs) out.push({ page: 0, slideId: slides[0]?.id || '', kind: 'no_refs' });
    if (body.length > 25) out.push({ page: 0, slideId: slides[0]?.id || '', kind: 'deck_long', detail: String(body.length) });
    return out;
}

export function checkPlan(plan: PlanSlide[]): QualityIssue[] {
    const out: QualityIssue[] = [];
    const seen = new Map<string, number>();
    for (const p of plan) {
        if (p.kind !== 'body') continue;
        const id = p.srcId || '';
        const hasContent = p.title.trim() || p.bullets.length || p.table?.rows.length || p.chart?.rows.length || p.image;
        if (!hasContent) { out.push({ page: p.page + 1, slideId: id, kind: 'empty' }); continue; }
        if (p.title.trim().length > TITLE_SOFT_MAX) out.push({ page: p.page + 1, slideId: id, kind: 'title_long', detail: p.title.trim().slice(0, 70) });
        for (const b of p.bullets) {
            if (b.text.trim().length > POINT_SOFT_MAX) {
                out.push({ page: p.page + 1, slideId: id, kind: 'text_long', detail: b.text.trim().slice(0, 70) });
                break;
            }
        }
        /* تكرار: نفس العنوان ونفس النقط في شريحتين — غالبًا نسخ بالغلط. */
        const sig = `${norm(p.title)}|${p.bullets.map((b) => norm(b.text)).join('|')}`;
        if (sig.replace(/\|/g, '')) {
            const first = seen.get(sig);
            if (first !== undefined) out.push({ page: p.page + 1, slideId: id, kind: 'dup', detail: String(first) });
            else seen.set(sig, p.page + 1);
        }
    }
    return out;
}

/* الصور: بنقيس عرضها الحقيقي. صورة صغيرة بتتكبّر في الشريحة وبتطلع مبكسلة. */
export async function checkImages(slides: DeckSlide[]): Promise<QualityIssue[]> {
    const out: QualityIssue[] = [];
    /* كل صور الشريحة، مش الأساسية بس: الصورة الإضافية الصغيرة بتطلع مبكسلة زيها زي أي صورة. */
    for (const s of slides) {
        for (const im of slideImages(s)) {
            const w = await new Promise<number>((resolve) => {
                const img = new Image();
                img.onload = () => resolve(img.naturalWidth || 0);
                img.onerror = () => resolve(0);
                img.src = im.src;
            });
            if (w > 0 && w < IMAGE_MIN_PX) { out.push({ page: 0, slideId: s.id, kind: 'image_small', detail: String(w) }); break; }
        }
    }
    return out;
}
