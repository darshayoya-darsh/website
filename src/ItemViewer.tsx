import React from 'react';
import { createPortal } from 'react-dom';
import { ensureFreshToken, WORKER_BASE } from './auth';
import { fileUrl, openFileTab } from './admin';
import { offlineUrl } from './offline';
import { humanErr } from './errs';
import { pickLang } from './labels';

const WORKER = WORKER_BASE;

export interface ViewItem { id: number; title: string; ext: string | null; }
export const VIEWABLE = new Set(['pdf', 'jpg', 'jpeg', 'png', 'webp']);

type PdfDoc = { numPages: number; getPage: (n: number) => Promise<any>; destroy: () => void };

async function loadPdfLib(): Promise<any> {
    const lib: any = await import('pdfjs-lib');
    const pdfjs = lib.default && lib.default.getDocument ? lib.default : lib;
    if (!pdfjs.GlobalWorkerOptions.workerSrc) {
        /* مسار الـworker لازم يتبع مسار البناء: التجريبي تحت /website/test/ فالمسار
           الثابت /website/ كان بيرجع 404 وهناك كان العارض بيفشل. */
        const base = (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.BASE_URL || '/website/';
        pdfjs.GlobalWorkerOptions.workerSrc = `${base}pdf.worker.min.mjs`;
        /* الخطوط القياسية (Helvetica وأخواتها) لازم تتحمّل من ملفاتها: من غيرها pdf.js
           بيرسم بخط بديل وناس بتشوف حروف ناقصة (i و I مثلاً) في الملفات اللي خطها مش مدمج. */
        pdfjs.__azuStandardFonts = `${base}standard_fonts/`;
    }
    return pdfjs;
}

function PdfPage({ doc, n, width, zoom, ratio, onVisible }: { doc: PdfDoc; n: number; width: number; zoom: number; ratio: number; onVisible: (n: number) => void }) {
    const box = React.useRef<HTMLDivElement>(null);
    const canvas = React.useRef<HTMLCanvasElement>(null);
    const [seen, setSeen] = React.useState(false);
    const w = Math.max(200, Math.round(width * zoom));
    React.useEffect(() => {
        const el = box.current; if (!el) return;
        const io = new IntersectionObserver((es) => {
            es.forEach(e => { if (e.isIntersecting) { setSeen(true); } });
        }, { rootMargin: '700px 0px' });
        io.observe(el);
        const io2 = new IntersectionObserver((es) => { es.forEach(e => { if (e.isIntersecting) onVisible(n); }); }, { threshold: 0.4 });
        io2.observe(el);
        return () => { io.disconnect(); io2.disconnect(); };
    }, [n, onVisible]);
    React.useEffect(() => {
        if (!seen) return;
        let task: any = null, dead = false;
        (async () => {
            try {
                const page = await doc.getPage(n);
                const base = page.getViewport({ scale: 1 });
                const dpr = Math.min(window.devicePixelRatio || 1, 2);
                const vp = page.getViewport({ scale: (w / base.width) * dpr });
                /* نرسم الصفحة على canvas منفصل وننقل النتيجة مرة واحدة بس. قبل كده
                   كان الرسم مباشر على الـcanvas الظاهر، فأي إلغاء أو رسم متزامن
                   كان بيسيب الصفحة ناقصة حروف (i و l و e) على الشاشة. */
                const off = document.createElement('canvas');
                off.width = Math.floor(vp.width); off.height = Math.floor(vp.height);
                const octx = off.getContext('2d');
                if (!octx) return;
                task = page.render({ canvasContext: octx, viewport: vp });
                await task.promise;
                const c = canvas.current; if (!c || dead) return;
                c.width = off.width; c.height = off.height;
                c.style.width = `${w}px`; c.style.height = `${Math.floor(off.height / dpr)}px`;
                const ctx = c.getContext('2d');
                if (ctx) ctx.drawImage(off, 0, 0);
            } catch { /* cancelled or page failed */ }
        })();
        return () => { dead = true; if (task) { try { task.cancel(); } catch { /* ignore */ } } };
    }, [seen, doc, n, w]);
    return <div ref={box} className="azu-pdf-page" style={{ width: w, minHeight: Math.round(w * ratio) }}>
        {seen ? <canvas ref={canvas} aria-label={`page ${n}`} /> : <span className="azu-pdf-wait">{n}</span>}
    </div>;
}

export function ItemViewer({ item, onClose }: { item: ViewItem; onClose: () => void }) {
    const isPdf = item.ext === 'pdf';
    const [state, setState] = React.useState<'loading' | 'ready' | 'error'>('loading');
    const [err, setErr] = React.useState('');
    const [doc, setDoc] = React.useState<PdfDoc | null>(null);
    const [img, setImg] = React.useState('');
    /* رابط موقّع بنعرض بيه الملف نفسه لو العارض الداخلي فشل لأي سبب. */
    const [embed, setEmbed] = React.useState('');
    const [ratio, setRatio] = React.useState(1.414);
    const [width, setWidth] = React.useState(320);
    const [zoom, setZoom] = React.useState(1);
    const [cur, setCur] = React.useState(1);
    /* موضع القراءة: آخر صفحة وقف عليها الطالب في كل ملف، عشان لما يرجع للملف يكمّل
       من مكانه. بنقرا القيمة وقت الفتح بس (useState بادئ) قبل أي تسجيل، لأن أول
       صفحة بتتسجل أول ما الملف يفتح وكانت هتمسح الموضع المحفوظ. */
    const [saved] = React.useState<number>(() => {
        try { return parseInt(localStorage.getItem(`azu.pdfpos.${item.id}`) || '0', 10) || 0; } catch { return 0; }
    });
    const canSave = React.useRef(false);
    /* وضع الامتحان: العارض بياخد الشاشة كلها، والشريط بيتخفي، ويظهر عدّاد وقت
       عشان الطالب يعرف هو قاعد قد إيه. بيقفل بالزر نفسه أو بـEscape. */
    const [exam, setExam] = React.useState(false);
    const [startedAt, setStartedAt] = React.useState(0);
    const [now, setNow] = React.useState(Date.now());
    React.useEffect(() => {
        if (!exam) return;
        const id = window.setInterval(() => setNow(Date.now()), 1000);
        const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setExam(false); };
        window.addEventListener('keydown', esc);
        return () => { window.clearInterval(id); window.removeEventListener('keydown', esc); };
    }, [exam]);
    const body = React.useRef<HTMLDivElement>(null);

    const fit = React.useCallback(() => {
        const el = body.current; if (!el) return;
        setWidth(Math.max(240, Math.min(el.clientWidth - 24, 980)));
    }, []);
    React.useEffect(() => {
        fit(); window.addEventListener('resize', fit);
        return () => window.removeEventListener('resize', fit);
    }, [fit, state]);

    React.useEffect(() => {
        const prev = document.body.style.overflow; document.body.style.overflow = 'hidden';
        const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
        window.addEventListener('keydown', key);
        return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', key); };
    }, [onClose]);

    React.useEffect(() => {
        let dead = false; let pdf: PdfDoc | null = null; let obj = '';
        (async () => {
            try {
                const at = await ensureFreshToken();
                const url = `${WORKER}/file-view?id=${item.id}`;
                if (isPdf) {
                    const pdfjs = await loadPdfLib();
                    const task = pdfjs.getDocument({ url, httpHeaders: { Authorization: `Bearer ${at}` }, rangeChunkSize: 131072, disableAutoFetch: true, disableStream: false, isEvalSupported: false, useSystemFonts: false, standardFontDataUrl: pdfjs.__azuStandardFonts });
                    pdf = await task.promise as PdfDoc;
                    if (dead) { pdf.destroy(); return; }
                    const p1 = await pdf.getPage(1); const v = p1.getViewport({ scale: 1 });
                    setRatio(v.height / v.width); setDoc(pdf); setState('ready');
                } else {
                    const r = await fetch(url, { headers: { Authorization: `Bearer ${at}` } });
                    if (!r.ok) throw new Error('x');
                    obj = URL.createObjectURL(await r.blob());
                    if (dead) { URL.revokeObjectURL(obj); return; }
                    setImg(obj); setState('ready');
                }
            } catch (e) {
                if (dead) return;
                /* ٢٩ ديسمبر (الأوفلاين): قبل أي رسالة خطأ، لو الملف محفوظ على الجهاز
                   بيفتح من الكاش — يعني من غير نت. */
                try {
                    const local = await offlineUrl(item.id);
                    if (local && !dead) { setEmbed(local); setState('ready'); return; }
                } catch { /* الكاش مش متاح */ }
                /* أي فشل في العارض الداخلي بينتهي بعرض الملف نفسه من الرابط الموقّع
                   (بيتطلب وقت الفتح)، مش برسالة إننا مش قادرين. */
                try {
                    const u = await fileUrl(item.id);
                    if (dead) return;
                    setEmbed(u); setState('ready');
                } catch {
                    if (!dead) { setErr(pickLang('The file is ready — use Download above.', 'الملف جاهز، استخدم زر «تحميل» فوق.')); setState('error'); }
                }
            }
        })();
        return () => { dead = true; if (pdf) { try { pdf.destroy(); } catch { /* ignore */ } } if (obj) URL.revokeObjectURL(obj); };
    }, [item.id, isPdf]);

    /* الرجوع للموضع: أول ما الـPDF يجهز بنروح لآخر صفحة محفوظة مرة واحدة. */
    React.useEffect(() => {
        if (!isPdf || !doc) return;
        if (!saved || saved < 2 || saved > doc.numPages) { canSave.current = true; return; }
        setCur(saved);
        const t = setTimeout(() => {
            const el = body.current?.querySelector(`[data-pg="${saved}"]`) as HTMLElement | null;
            if (el) el.scrollIntoView({ block: 'start' });
            canSave.current = true;
        }, 450);
        return () => { clearTimeout(t); canSave.current = true; };
    }, [doc, isPdf, saved]);

    const download = async () => {
        try { await openFileTab(item.id); } catch (e) { setErr(humanErr(e, pickLang('Could not download.','مش قادرين نحمّل الملف.'))); }
    };
    const onVisible = React.useCallback((n: number) => {
        setCur(n);
        if (!canSave.current) return;
        try { localStorage.setItem(`azu.pdfpos.${item.id}`, String(n)); } catch { /* ignore */ }
    }, [item.id]);
    const total = doc ? doc.numPages : 0;
    const zoomBy = (d: number) => setZoom(z => Math.min(3, Math.max(0.6, Math.round((z + d) * 100) / 100)));

    return createPortal(<div className={`azu-viewer${exam ? ' is-exam' : ''}`} role="dialog" aria-modal="true" aria-label={item.title} dir="auto">
        <div className="azu-viewer-bar">
            <button type="button" className="azu-btn azu-btn-outline azu-viewer-close" onClick={onClose}>{pickLang('Close','إغلاق')}</button>
            <span className="azu-viewer-title">{item.title}</span>
            <div className="azu-viewer-tools">
                {isPdf && state === 'ready' && !embed && total > 0 && saved > 1 && cur !== saved && <button type="button" className="azu-btn azu-btn-outline azu-viewer-resume" onClick={() => {
                    const el = body.current?.querySelector(`[data-pg="${saved}"]`) as HTMLElement | null;
                    if (el) el.scrollIntoView({ block: 'start' });
                    setCur(saved);
                }}>{pickLang(`Resume page ${saved}`, `كمّل من صفحة ${saved}`)}</button>}
                {isPdf && state === 'ready' && !embed && total > 0 && <span className="azu-viewer-pg" dir="ltr">{cur} / {total}</span>}
                <a className="azu-btn azu-btn-outline" href={`#/report?about=${encodeURIComponent(item.title)}`} onClick={onClose}>{pickLang('Report this file', 'أبلغ عن الملف')}</a>
                {isPdf && state === 'ready' && <button type="button" className={`azu-btn azu-btn-outline azu-viewer-exam${exam ? ' is-on' : ''}`} onClick={() => { setExam(v => { if (!v) { setStartedAt(Date.now()); setNow(Date.now()); } return !v; }); }}>
                    {exam ? pickLang('Leave exam mode', 'اقفل وضع الامتحان') : pickLang('Exam mode', 'وضع الامتحان')}
                </button>}
                {exam && startedAt > 0 && <span className="azu-viewer-timer" dir="ltr">{(() => {
                    const s = Math.max(0, Math.floor((now - startedAt) / 1000));
                    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
                })()}</span>}
                {state === 'ready' && !embed && <>
                    <button type="button" className="azu-iconbtn azu-viewer-zoom" aria-label={pickLang('Zoom out','تصغير')} onClick={() => zoomBy(-0.2)}>-</button>
                    <button type="button" className="azu-iconbtn azu-viewer-zoom" aria-label={pickLang('Zoom in','تكبير')} onClick={() => zoomBy(0.2)}>+</button>
                </>}
                <button type="button" className="azu-btn azu-btn-outline" onClick={download}>{pickLang('Download','تحميل')}</button>
            </div>
        </div>
        <div className="azu-viewer-body" ref={body}>
            {state === 'loading' && <p className="azu-admin-note" role="status">{pickLang('Opening the file…','بيفتح الملف…')}</p>}
            {state === 'error' && <p className="azu-admin-err" role="alert">{err}</p>}
            {state === 'ready' && embed && (isPdf
                ? <iframe src={embed} title={item.title} className="azu-viewer-embed" />
                : <div className="azu-pdf-col"><img src={embed} alt={item.title} className="azu-viewer-img" style={{ width: Math.round(width * zoom), maxWidth: 'none' }} /></div>)}
            {state === 'ready' && !embed && isPdf && doc && <div className="azu-pdf-col">
                {Array.from({ length: total }, (_, i) => <div key={i} data-pg={i + 1}><PdfPage doc={doc} n={i + 1} width={width} zoom={zoom} ratio={ratio} onVisible={onVisible} /></div>)}
            </div>}
            {state === 'ready' && !embed && !isPdf && img && <div className="azu-pdf-col"><img src={img} alt={item.title} className="azu-viewer-img" style={{ width: Math.round(width * zoom), maxWidth: 'none' }} /></div>}
            {state === 'ready' && err && <p className="azu-admin-err" role="alert">{err}</p>}
        </div>
    </div>, document.body);
}
