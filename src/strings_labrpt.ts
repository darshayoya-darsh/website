/* نصوص «strings_labrpt» — بتتحمّل مع شاشتها بس، مش مع أول صفحة. */
import { registerStrings } from './strings';

registerStrings({
    'lr.deck_slide_title': { en: 'Experiment results', ar: 'نتائج التجربة' },
    'nav.labreport': { en: 'Lab Report Builder', ar: 'مولّد تقارير التجارب' },

    /* ---------- lab report builder ---------- */
    'lr.kicker': { en: 'STUDENT TOOLS', ar: 'أدوات الطالب' },
    'lr.title': { en: 'Lab report builder', ar: 'مولّد تقارير التجارب' },
    'lr.lead': { en: 'A ready report structure: objective, equipment, procedure, data, calculations and results. The tables work out formulas, the mean, the standard deviation, the line of best fit and the percentage error, and the report exports to PDF in Arabic or English.', ar: 'هيكل تقرير تجربة جاهز: الهدف والأدوات والخطوات والبيانات والحسابات والنتائج. الجداول بتحسب المعادلات والمتوسط والانحراف المعياري وميل الخط ونسبة الخطأ لوحدها، والتقرير بيتصدّر PDF عربي أو إنجليزي.' },
    'lr.export': { en: 'Export PDF', ar: 'تصدير PDF' },
    'lr.lang': { en: 'Report language', ar: 'لغة التقرير' },
    'lr.round': { en: 'Rounding', ar: 'التقريب' },
    'lr.clear': { en: 'Clear report', ar: 'مسح التقرير' },
    'lr.clear_q': { en: 'Clear everything?', ar: 'أمسح كل حاجة؟' },
    'lr.yes': { en: 'Yes', ar: 'أيوة' },
    'lr.no': { en: 'No', ar: 'لأ' },
    'lr.add': { en: 'Add line', ar: 'إضافة سطر' },
    'lr.remove': { en: 'Remove', ar: 'حذف' },
    'lr.add_row': { en: 'Add row', ar: 'إضافة صف' },
    'lr.add_col': { en: 'Add column', ar: 'إضافة عمود' },
    'lr.formula_hint': { en: 'A formula uses the column letters: A/B, or A*9.8.', ar: 'المعادلة بتتكتب بأسماء الأعمدة: A/B، أو A*9.8.' },
    'lr.print_note': { en: 'Export opens the print window: choose “Save as PDF” and A4 paper.', ar: 'التصدير بيفتح نافذة الطباعة: اختار «حفظ كـ PDF» ومقاس A4.' },
});
