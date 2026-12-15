/* Every user-facing string in one place, in both languages.
   Keys are grouped by area. Arabic is written as Arabic, not translated word for word:
   scientific terms use the standard Arabic term with the English in brackets where a
   student would search for it. Official names (faculties, departments, programmes,
   courses) never come from here; they stay as they are in both languages. */
import type { Lang } from './i18n';

type Row = Record<Lang, string>;
/* نصوص الشاشات الكبيرة بتوصل مع الشاشة نفسها (ملفات strings_*.ts) وبتتسجل هنا عند تحميلها. */
export function registerStrings(more: Record<string, Row>) { Object.assign(STRINGS, more); }

export const STRINGS: Record<string, Row> = {
    /* مستخدمة في شريط الجلسة المنتهية، فبتفضل مع أول صفحة. */
'deck.close': { en: 'Close message', ar: 'إغلاق الرسالة' },

    /* ---------- navigation and header ---------- */

    /* ---------- «يومي» — the student's day card on the home page ---------- */



    /* ---------- colour mode and language ---------- */

    /* ---------- footer ---------- */

    /* ---------- home ---------- */

    /* ---------- welcome and the academic-details gate ---------- */

    /* ---------- sign in and sign up ---------- */

    /* ---------- common ---------- */
};

/* ---------- academic tree ---------- */
Object.assign(STRINGS, {
});
Object.assign(STRINGS, {
});
Object.assign(STRINGS, {
});
Object.assign(STRINGS, {
});
Object.assign(STRINGS, {
});
Object.assign(STRINGS, { 'nav.main': { en: 'Main', ar: 'التنقل الرئيسي' } });
Object.assign(STRINGS, {
});
Object.assign(STRINGS, {
});
Object.assign(STRINGS, {
});
Object.assign(STRINGS, {
});
Object.assign(STRINGS, {
});
Object.assign(STRINGS, {
});
Object.assign(STRINGS, { 'acad.choose_track': { en: 'Choose your track.', ar: 'اختر شعبتك.' } });
Object.assign(STRINGS, {
    "acad.cairo_note": { en: "Tracks and departments here follow this faculty's bylaws. The courses inside each track currently come from the Faculty of Science (Boys, Cairo).", ar: 'الشعب والأقسام هنا تتبع لائحة هذه الكلية. المقررات داخل كل شعبة مأخوذة حاليًا من كلية العلوم بنين القاهرة.' },
});
Object.assign(STRINGS, {
});
Object.assign(STRINGS, {
    /* ---------- presentation builder (Tools) ---------- */
});
Object.assign(STRINGS, {
});
Object.assign(STRINGS, {
});

Object.assign(STRINGS, {
});

Object.assign(STRINGS, {
});

Object.assign(STRINGS, {


});

Object.assign(STRINGS, {
});

Object.assign(STRINGS, {
});

Object.assign(STRINGS, {
});

Object.assign(STRINGS, {
});

Object.assign(STRINGS, {
});

Object.assign(STRINGS, {
});

Object.assign(STRINGS, {
});

Object.assign(STRINGS, {
});

Object.assign(STRINGS, {
});

Object.assign(STRINGS, {
});

Object.assign(STRINGS, {
});

Object.assign(STRINGS, {
});

Object.assign(STRINGS, {
});

Object.assign(STRINGS, {
});

Object.assign(STRINGS, {
});

Object.assign(STRINGS, {
});

Object.assign(STRINGS, {
});

Object.assign(STRINGS, {
});

Object.assign(STRINGS, {
});

Object.assign(STRINGS, {

    /* ---------- admin panel (adm.*) ---------- */

    /* ---------- sign-in and account errors (auth.err.*) ---------- */
});

/* دخول «الدراسة» الأوتوماتيكي: رسالة أول خطوة ناقصة في بيانات الطالب. */
Object.assign(STRINGS, {
});

Object.assign(STRINGS, {
});
