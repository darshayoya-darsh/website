/* One place that decides what an error is allowed to say on screen.
   A student never sees a JavaScript engine message, a field name or "undefined".
   وأي رسالة جاية من قاعدة البيانات (اسم عمود/جدول، صلاحية، قيد) بتتحول لرسالة قصيرة
   بلغة الواجهة، والتفاصيل بتتسجل في الكونسول بس. */
import { readLang } from './i18n';

const TECH = /undefined|null|NaN|is not a function|is not defined|Cannot read|Cannot set|TypeError|ReferenceError|\[object|violates|constraint|row-level|policy|PGRST|JWT|JSON|fetch|does not exist|permission denied|duplicate key|invalid input|syntax error|relation |column |schema|foreign key|network|timeout|aborted|Failed to/i;
/* كود داخلي من غير مسافات (grants / publish / overview) مش رسالة للمستخدم. */
const INTERNAL = /^[\w.:-]+$/;
/* أسماء أعمدة أو جداول زي admin_grants أو can_publish. */
const IDENT = /[A-Za-z0-9]+_[A-Za-z0-9_]+/;

const AR = /[\u0600-\u06FF]/;
const GENERIC_AR = 'حصلت مشكلة، جرّب تاني.';
const GENERIC_EN = 'Something went wrong. Try again.';

/* الرسالة الاحتياطية لازم تكون بنفس لغة الواجهة؛ لو جاية بلغة تانية بنستبدلها بالعامة. */
function localize(fb: string): string {
    const ar = readLang() === 'ar';
    if (!fb) return ''; /* اللي بيبعت '' بيبعت رسالته بنفسه — مش محتاج احتياطية */
    return AR.test(fb) === ar ? fb : (ar ? GENERIC_AR : GENERIC_EN);
}

export function humanErr(e: unknown, fallback?: string): string {
    const m = (e instanceof Error ? e.message : (typeof e === 'string' ? e : '')).trim();
    const fb = fallback === undefined ? (readLang() === 'ar' ? GENERIC_AR : GENERIC_EN) : localize(fallback);
    if (!m) return fb;
    if (TECH.test(m) || INTERNAL.test(m) || IDENT.test(m) || m.length > 160) {
        /* التفاصيل للمطورين بس — مش على الشاشة. */
        try { console.warn('[azu] hidden error:', m); } catch { /* no console */ }
        return fb;
    }
    return m;
}
