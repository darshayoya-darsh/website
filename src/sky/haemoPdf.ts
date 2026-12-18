/* تقرير معمل PDF لنتيجة عدّ خلايا الدم.
   الطريقة: بنرسم التقرير على canvas (فالمتصفح بيعمل تشكيل العربي صح وبأي خط متاح)،
   وبعدين بنحط الصورة في صفحة A4 بـpdf-lib (مكتبة مجانية موجودة في المشروع أصلًا).
   مفيش أي مكتبة مدفوعة، ومفيش أي خدمة خارجية. */
import { PDFDocument } from 'pdf-lib';
import { readLang } from '../i18n';

export type ReportData = {
    mode: 'rbc' | 'wbc' | 'plt';
    modeLabel: { en: string; ar: string };
    region: { en: string; ar: string };
    squares: string;
    volumeUl: number;
    dilution: number;
    cells1: number;
    result1: number;
    cells2: number | null;
    result2: number | null;
    resultFinal: number;
    diffPct: number | null;
    student: { name: string; email: string; faculty: string; department: string; year: string };
    when: Date;
    note?: string | null;
};

const A4 = { w: 1240, h: 1754 };          /* A4 عند ١٥٠ نقطة/بوصة */
const M = 90;

const nf = (n: number, d = 0) => new Intl.NumberFormat('en-US', { maximumFractionDigits: d }).format(n);

export async function buildHaemoPdf(d: ReportData): Promise<Blob> {
    const ar = readLang() === 'ar';
    const c = document.createElement('canvas');
    c.width = A4.w; c.height = A4.h;
    const ctx = c.getContext('2d');
    if (!ctx) throw new Error('canvas_unavailable');

    const ink = '#10262a', soft = '#3d6b6e', paper = '#f9f2dd', band = '#0f3b41';
    const F = {
        h1: '700 34px system-ui, sans-serif',
        h2: '700 22px system-ui, sans-serif',
        k: '600 19px system-ui, sans-serif',
        v: '400 19px system-ui, sans-serif',
        small: '400 16px system-ui, sans-serif',
        big: '700 34px system-ui, sans-serif',
    };
    const put = (text: string, x: number, y: number, font: string, color: string, align: CanvasTextAlign) => {
        ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align;
        ctx.direction = ar ? 'rtl' : 'ltr';
        ctx.fillText(text, x, y);
    };
    /* سطر يبدأ من حد الصفحة (يمين في العربي، شمال في الإنجليزي). */
    const left = (text: string, y: number, font: string, color: string) => put(text, ar ? A4.w - M : M, y, font, color, ar ? 'right' : 'left');
    /* سطر بعمودين: مفتاح وقيمة. */
    const pair = (k: string, v: string, y: number) => {
        left(k + ':', y, F.k, soft);
        put(v, ar ? A4.w - M - 250 : M + 250, y, F.v, ink, ar ? 'right' : 'left');
    };
    const wrapText = (text: string, maxW: number, font: string): string[] => {
        ctx.font = font;
        const words = text.split(/\s+/);
        const lines: string[] = [];
        let line = '';
        for (const w of words) {
            const t = line ? line + ' ' + w : w;
            if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else { line = t; }
        }
        if (line) lines.push(line);
        return lines;
    };

    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, A4.w, A4.h);

    /* الترويسة */
    ctx.fillStyle = band;
    ctx.fillRect(0, 0, A4.w, 96);
    put('AZU Science', M, 62, F.h1, paper, 'left');
    put(ar ? 'تقرير معمل — عدّ خلايا الدم' : 'Laboratory report — blood cell count',
        A4.w - M, 62, F.h2, paper, 'right');

    let y = 172;
    left(ar ? 'بيانات الطالب' : 'Student', y, F.h2, ink);
    y += 44;
    const s = d.student;
    pair(ar ? 'الاسم' : 'Name', s.name || '—', y); y += 34;
    pair(ar ? 'البريد' : 'Email', s.email || '—', y); y += 34;
    pair(ar ? 'الكلية والقسم' : 'Faculty and department', [s.faculty, s.department].filter(Boolean).join(' · ') || '—', y); y += 34;
    pair(ar ? 'السنة الدراسية' : 'Academic year', s.year || '—', y); y += 34;
    /* تاريخ ووقت بأرقام لاتينية بترتيب ثابت — التوقيت المحلي، ٢٤ ساعة، من غير رموز ص/م
       اللي بتتلخبط في الاتجاه المختلط جوه PDF. */
    const pad = (n: number) => String(n).padStart(2, '0');
    const when = `${pad(d.when.getDate())}/${pad(d.when.getMonth() + 1)}/${d.when.getFullYear()} - ${pad(d.when.getHours())}:${pad(d.when.getMinutes())}`;
    pair(ar ? 'التاريخ' : 'Date', when, y); y += 34;

    y += 26;
    left(ar ? 'الطريقة' : 'Method', y, F.h2, ink);
    y += 44;
    pair(ar ? 'الوضع' : 'Mode', ar ? d.modeLabel.ar : d.modeLabel.en, y); y += 34;
    pair(ar ? 'المنطقة المعدودة' : 'Region counted', ar ? d.region.ar : d.region.en, y); y += 34;
    pair(ar ? 'مربعات العدّ' : 'Counting squares', d.squares, y); y += 34;
    pair(ar ? 'الحجم المعدود' : 'Volume counted', nf(d.volumeUl, 2) + ' µL', y); y += 34;
    pair(ar ? 'معامل التخفيف' : 'Dilution factor', '× ' + nf(d.dilution), y); y += 34;
    pair(ar ? 'قاعدة الحدود' : 'Boundary rule',
        ar ? 'العلوي والشمال بيتعدّوا، السفلي واليمين لأ' : 'upper + left counted, lower + right excluded', y); y += 34;

    y += 26;
    left(ar ? 'الحساب' : 'Working', y, F.h2, ink);
    y += 44;
    const steps = ar
        ? [
            `الشريحة ١: ${nf(d.cells1)} خلية ÷ ${nf(d.volumeUl, 2)} ميكرولتر = ${nf(d.result1, 2)} خلية/ميكرولتر قبل التخفيف`,
            `بعد التخفيف: ${nf(d.result1, 2)} × ${nf(d.dilution)} = ${nf(d.result1 * d.dilution)} خلية/ميكرولتر`,
            d.cells2 != null && d.result2 != null
                ? `الشريحة ٢: ${nf(d.cells2)} خلية ÷ ${nf(d.volumeUl, 2)} ميكرولتر = ${nf(d.result2, 2)} خلية/ميكرولتر قبل التخفيف، وبعد التخفيف ${nf(d.result2 * d.dilution)}`
                : 'العدّ اتعمل في شريحة واحدة.',
        ]
        : [
            `Slide 1: ${nf(d.cells1)} cells ÷ ${nf(d.volumeUl, 2)} µL = ${nf(d.result1, 2)} cells/µL before dilution`,
            `After dilution: ${nf(d.result1, 2)} × ${nf(d.dilution)} = ${nf(d.result1 * d.dilution)} cells/µL`,
            d.cells2 != null && d.result2 != null
                ? `Slide 2: ${nf(d.cells2)} cells ÷ ${nf(d.volumeUl, 2)} µL = ${nf(d.result2, 2)} cells/µL before dilution, ${nf(d.result2 * d.dilution)} after dilution`
                : 'The count was done in one slide.',
        ];
    for (const line of steps) {
        for (const part of wrapText(line, A4.w - M * 2, F.v)) {
            left(part, y, F.v, ink);
            y += 30;
        }
        y += 8;
    }

    y += 22;
    ctx.fillStyle = band;
    ctx.fillRect(M, y, A4.w - M * 2, 108);
    put(ar ? 'التركيز النهائي' : 'Final concentration', M + 24, y + 44, F.k, '#cfe3d8', 'left');
    put(`${nf(d.resultFinal)} cells/µL`, M + 24, y + 88, F.big, paper, 'left');
    if (d.diffPct != null) {
        put(ar ? `فرق الشريحتين: ${nf(d.diffPct, 1)}%` : `Slide difference: ${nf(d.diffPct, 1)}%`,
            A4.w - M - 24, y + 74, F.k, '#cfe3d8', 'right');
    }
    y += 150;

    if (d.note) {
        for (const part of wrapText((ar ? 'ملاحظة: ' : 'Note: ') + d.note, A4.w - M * 2, F.v)) {
            left(part, y, F.v, soft);
            y += 28;
        }
    }

    left(ar ? 'اتولد من منصة AZU Science — قسم الفيزياء والرياضيات، جامعة الأزهر'
        : 'Generated by AZU Science — Department of Physics and Mathematics, Al-Azhar University',
        A4.h - 70, F.small, '#6c8a86');

    const png = c.toDataURL('image/png');
    const doc = await PDFDocument.create();
    const page = doc.addPage([595.28, 841.89]);           /* A4 بالنقاط */
    const img = await doc.embedPng(png);
    page.drawImage(img, { x: 0, y: 0, width: 595.28, height: 841.89 });
    const bytes = await doc.save();
    return new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' });
}

export function downloadBlob(blob: Blob, name: string) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
}
