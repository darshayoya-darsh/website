/* أرقام عربية/فارسية → لاتينية.
   لوحة المفاتيح العربية على الموبايل بتكتب ٠١٢٣٤٥٦٧٨٩، وفلاتر الكود بتشيل أي حاجة
   مش 0-9، فالطالب بيشوف الخانة فاضية وهو بيكتب. بنحوّل قبل الفلترة. */
const AR = /[\u0660-\u0669]/g; /* ٠-٩ */
const FA = /[\u06F0-\u06F9]/g; /* ۰-۹ */

export function toLatinDigits(v: string): string {
    return String(v || '')
        .replace(AR, (d) => String(d.charCodeAt(0) - 0x0660))
        .replace(FA, (d) => String(d.charCodeAt(0) - 0x06F0));
}
