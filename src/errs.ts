/* One place that decides what an error is allowed to say on screen.
   A student never sees a JavaScript engine message, a field name or "undefined".
   وأي رسالة جاية من قاعدة البيانات (اسم عمود/جدول، صلاحية، قيد) بتتحول لرسالة قصيرة
   بلغة الواجهة، والتفاصيل بتتسجل في الكونسول بس. */
import { readLang } from './i18n';
import { arFor } from './strings';

const TECH = /undefined|null|NaN|is not a function|is not defined|Cannot read|Cannot set|TypeError|ReferenceError|\[object|violates|constraint|row-level|policy|PGRST|JWT|JSON|fetch|does not exist|permission denied|duplicate key|invalid input|syntax error|relation |column |schema|foreign key|network|timeout|aborted|Failed to/i;
/* كود داخلي من غير مسافات (grants / publish / overview) مش رسالة للمستخدم. */
const INTERNAL = /^[\w.:-]+$/;
/* أسماء أعمدة أو جداول زي admin_grants أو can_publish. */
const IDENT = /[A-Za-z0-9]+_[A-Za-z0-9_]+/;

const AR = /[\u0600-\u06FF]/;

/* رسائل الـWorker مكتوبة عربي فقط (worker/src/index.js)، وكانت بتظهر عربي في الواجهة
   الإنجليزية لأن humanErr بيعدّي أي رسالة قصيرة. الجدول ده بيترجم المتكرر منها، وأي
   رسالة عربي مش موجودة فيه بتقع على الرسالة العامة بنفس لغة الواجهة. */
const WORKER_EN: Record<string, string> = {
    'سجّل دخولك أولًا.': 'Please sign in first.',
    'انتهت الجلسة؛ سجّل دخولك من جديد.': 'Your session has expired. Please sign in again.',
    'سجّل دخولك لاستخدام المساعد.': 'Sign in to use the assistant.',
    'الملف غير موجود.': 'This file is no longer available.',
    'الملف غير متاح.': 'This file is not available to you.',
    'تعذر تحميل الملف الآن.': 'This file could not be loaded right now.',
    'الملف فاضي.': 'This file is empty.',
    'لا يوجد ملف.': 'No file was sent.',
    'معرّف غير صالح.': 'That item could not be found.',
    'طلب غير صالح.': 'The request could not be read. Try again.',
    'الخدمة مشغولة دلوقتي. جرّب تاني بعد لحظات.': 'The service is busy. Try again in a moment.',
    'عدد الطلبات كبير الآن. جرّب بعد قليل.': 'Too many requests just now. Try again shortly.',
    'عدد الرفوع كبير الآن. جرّب بعد قليل.': 'Too many uploads just now. Try again shortly.',
    'محاولات كتير دلوقتي.': 'Too many attempts right now. Try again shortly.',
    'تعذر الاتصال الآن. جرّب تاني.': 'Could not connect. Try again.',
    'تعذر رفع الملف إلى التخزين. أعد المحاولة.': 'The file could not be uploaded. Try again.',
    'تعذر رفع الصورة إلى التخزين. أعد المحاولة.': 'The image could not be uploaded. Try again.',
    'تعذر حذف السجل. أعد المحاولة.': 'That could not be deleted. Try again.',
    'نوع الملف غير مدعوم. PDF أو ملفات Office أو صور فقط.': 'That file type is not supported. PDF, Office files or images only.',
    'نوع الصورة غير مدعوم. JPG أو PNG أو WebP فقط.': 'That image type is not supported. JPG, PNG or WebP only.',
    'محتوى الملف لا يطابق نوعه. ارفع الصورة الأصلية.': 'The file content does not match its type. Upload the original image.',
    'محتوى الملف لا يطابق نوعه. ارفع الملف الأصلي (PDF أو Office أو صورة).': 'The file content does not match its type. Upload the original file.',
    'هذه العملية للسوبر أدمن فقط.': 'Only the super admin can do this.',
    'ليس لديك صلاحية على هذا النطاق.': 'You do not have permission for this scope.',
    'ليس لديك صلاحية حذف على هذا النطاق.': 'You do not have permission to delete in this scope.',
    'رفضت قاعدة البيانات الحفظ؛ تأكد من نطاق صلاحيتك.': 'The database refused the save. Check your permission scope.',
    'هذا النوع يُنزَّل ولا يُعرض داخل الموقع.': 'This file type downloads instead of opening in the site.',
    'سمّي الملف الأول — الاسم إجباري.': 'Give the file a name first; the name is required.',
    'خطأ داخلي.': 'Something went wrong on our side. Try again.',
    'حصل خطأ، حاول تاني.': 'Something went wrong. Try again.',
};
/* رسائل خدمة المصادقة إنجليزي دايمًا، وكانت بتظهر إنجليزي وسط واجهة عربية
   (مودال «خطوة تحقق إضافية» بيقول Invalid TOTP code entered). */
const AUTH_AR: Record<string, string> = {
    'the code is wrong or has expired. enter the current code from your authenticator app.': 'الكود غلط أو انتهت صلاحيته. اكتب الكود الحالي من تطبيق المصادقة وجرّب تاني.',
    'invalid totp code entered': 'الكود غلط. اتأكد من الكود الحالي في تطبيق المصادقة وجرّب تاني.',
    'invalid totp code': 'الكود غلط. اتأكد من الكود الحالي في تطبيق المصادقة وجرّب تاني.',
    'invalid mfa code': 'الكود غلط. اتأكد من الكود الحالي في تطبيق المصادقة وجرّب تاني.',
    'token has expired or is invalid': 'انتهت صلاحية الكود. اطلب كود جديد وجرّب تاني.',
    'too many requests. please try again later.': 'محاولات كتير دلوقتي. جرّب بعد شوية.',
    'user already has a verified factor': 'الحساب عليه فاكتور متأكد بالفعل.',
};
const GENERIC_AR = 'حصلت مشكلة، جرّب تاني.';
const GENERIC_EN = 'Something went wrong. Try again.';

/* الرسالة الاحتياطية لازم تكون بنفس لغة الواجهة؛ لو جاية بلغة تانية بنستبدلها بالعامة. */
function localize(fb: string): string {
    const ar = readLang() === 'ar';
    if (!fb) return ''; /* اللي بيبعت '' بيبعت رسالته بنفسه — مش محتاج احتياطية */
    return AR.test(fb) === ar ? fb : (ar ? GENERIC_AR : GENERIC_EN);
}

/* نفس منطق humanErr لكن بيرجّع النصين مع بعض، عشان الرسالة تتبع لغة الواجهة
   حتى لو المستخدم غيّر اللغة بعد ما الرسالة ظهرت. */
export function humanErrPair(e: unknown, enFb?: string, arFb?: string): { en: string; ar: string } {
    const m = (e instanceof Error ? e.message : (typeof e === 'string' ? e : '')).trim();
    const fbEn = enFb === undefined ? GENERIC_EN : enFb;
    const fbAr = arFb === undefined ? GENERIC_AR : arFb;
    if (!m) return { en: fbEn, ar: fbAr };
    if (TECH.test(m) || INTERNAL.test(m) || IDENT.test(m) || m.length > 160) {
        try { console.warn('[azu] hidden error:', m); } catch { /* no console */ }
        return { en: fbEn, ar: fbAr };
    }
    if (AR.test(m)) return { en: WORKER_EN[m.replace(/\s+/g, ' ').trim()] || fbEn, ar: m };
    /* رسالة إنجليزيّة من التطبيق نفسه: نجيب مقابلها العربي من جدول النصوص. */
    const ar = arFor(m);
    if (ar) return { en: m, ar };
    return { en: m, ar: arFb === undefined ? GENERIC_AR : fbAr };
}

export function humanErr(e: unknown, fallback?: string): string {
    const m = (e instanceof Error ? e.message : (typeof e === 'string' ? e : '')).trim();
    const fb = fallback === undefined ? (readLang() === 'ar' ? GENERIC_AR : GENERIC_EN) : localize(fallback);
    if (!m) return fb;
    /* عربي في واجهة إنجليزي: نترجم المتكرر من رسائل الـWorker، وغير المترجم يقع على العامة. */
    if (readLang() !== 'ar' && AR.test(m)) {
        const en = WORKER_EN[m.replace(/\s+/g, ' ').trim()];
        if (en) return en;
        try { console.warn('[azu] untranslated worker error:', m); } catch { /* no console */ }
        return GENERIC_EN;
    }
    if (TECH.test(m) || INTERNAL.test(m) || IDENT.test(m) || m.length > 160) {
        /* التفاصيل للمطورين بس — مش على الشاشة. */
        try { console.warn('[azu] hidden error:', m); } catch { /* no console */ }
        return fb;
    }
    /* واجهة عربي ورسالة إنجليزي: نترجم المعروف، والمش معروف يقع على الاحتياطية
       بلغة الواجهة بدل ما يبان إنجليزي وسط صفحة عربية. */
    if (readLang() === 'ar' && !AR.test(m)) {
        const known = AUTH_AR[m.replace(/\s+/g, ' ').trim().toLowerCase()] || arFor(m);
        if (known) return known;
        try { console.warn('[azu] untranslated english error:', m); } catch { /* no console */ }
        return fb;
    }
    return m;
}
