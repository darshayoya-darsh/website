import React from 'react';
import { Crumb } from './ui';
import { Icon } from './Icon';
import './strings_graph';
import { AddToDeck } from './deckAdd';
import { t, useLang } from './i18n';
import {
    autoY, compile, endBehavior, findRoots, fmtNum, niceStep, piecewiseBranch,
    verticalAsymptotes, windowInfo,
} from './plotMath';

/* Function plotter. Everything runs in the browser: plotMath.ts reads the expression
   and the canvas draws it, so the page works offline and costs nothing to serve.

   Drawing rules that keep the picture honest:
   - a segment is clipped to the frame instead of being drawn off-canvas, so a steep
     line still shows the part that crosses the frame;
   - a segment is dropped when the function has no value between its ends, when the
     middle of the segment is far from the straight line between its ends (a jump or a
     pole), or when a piecewise if() switches branch. Nothing is ever joined across a
     pole or across a branch change. */

type View = { x0: number; x1: number; y0: number; y1: number };
type Params = { a: number; b: number; c: number; k: number };

const PARAMS: (keyof Params)[] = ['a', 'b', 'c', 'k'];
const VARS = ['x', 'a', 'b', 'c', 'k'];

const START: View = { x0: -10, x1: 10, y0: -6, y1: 6 };
const START_PARAMS: Params = { a: 1, b: 1, c: 0, k: 1 };
const MIN_SPAN = 1e-9;

const PRESETS = [
    'x^3 - 3*x + 1',
    '(x^2 - 1)/(x - 2)',
    'sqrt(x)',
    '|x|',
    'tan(x)',
    'e^x',
    'ln(x)',
    'if(x < 0, -x, x^2)',
];

function clampView(v: View): View {
    let { x0, x1, y0, y1 } = v;
    if (!Number.isFinite(x0) || !Number.isFinite(x1) || x1 - x0 < MIN_SPAN) { x0 = START.x0; x1 = START.x1; }
    if (!Number.isFinite(y0) || !Number.isFinite(y1) || y1 - y0 < MIN_SPAN) { y0 = START.y0; y1 = START.y1; }
    return { x0, x1, y0, y1 };
}

/* Liang–Barsky: the visible part of a segment, or null when none of it is visible. */
function clipSeg(x1: number, y1: number, x2: number, y2: number, w: number, h: number): [number, number, number, number] | null {
    let t0 = 0;
    let t1 = 1;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const p = [-dx, dx, -dy, dy];
    const q = [x1, w - x1, y1, h - y1];
    for (let i = 0; i < 4; i++) {
        if (p[i] === 0) {
            if (q[i] < 0) return null;
        } else {
            const r = q[i] / p[i];
            if (p[i] < 0) {
                if (r > t1) return null;
                if (r > t0) t0 = r;
            } else {
                if (r < t0) return null;
                if (r < t1) t1 = r;
            }
        }
    }
    return [x1 + t0 * dx, y1 + t0 * dy, x1 + t1 * dx, y1 + t1 * dy];
}

export function GrapherPage() {
    useLang();
    const [src, setSrc] = React.useState('a*sin(b*x)');
    const [view, setView] = React.useState<View>(START);
    const [par, setPar] = React.useState<Params>(START_PARAMS);
    const [deg, setDeg] = React.useState(false);
    const [prec, setPrec] = React.useState(2);
    const [dec, setDec] = React.useState(3);
    const [hover, setHover] = React.useState<{ px: number; py: number; x: number; y: number } | null>(null);
    const [tick, setTick] = React.useState(0);

    const cvRef = React.useRef<HTMLCanvasElement | null>(null);
    const inRef = React.useRef<HTMLInputElement | null>(null);
    const gesture = React.useRef(false);

    const [xTxt, setXTxt] = React.useState({ x0: '-10', x1: '10', y0: '-6', y1: '6' });
    const [parTxt, setParTxt] = React.useState<Record<string, string>>({ a: '1', b: '1', c: '0', k: '1' });

    React.useEffect(() => {
        if (!gesture.current) return;
        gesture.current = false;
        setXTxt({ x0: fmtNum(view.x0, 3), x1: fmtNum(view.x1, 3), y0: fmtNum(view.y0, 3), y1: fmtNum(view.y1, 3) });
    }, [view]);

    const comp = React.useMemo(() => compile(src, VARS, { degrees: deg }), [src, deg]);
    const base = React.useMemo(() => ({ a: par.a, b: par.b, c: par.c, k: par.k }), [par]);
    const f = React.useMemo(() => (comp.ok ? (x: number) => comp.fn({ ...base, x }) : null), [comp, base]);
    const isPiecewise = /\bif\s*\(/i.test(src);

    const errText = React.useMemo(() => {
        if (comp.ok) return '';
        const e = comp.err;
        if (e.code === 'empty') return t('gr.err_empty');
        if (e.code === 'incomplete') return t('gr.err_incomplete');
        if (e.code === 'paren') return t('gr.err_paren');
        if (e.code === 'name') return t('gr.err_name', { name: e.detail || '' });
        if (e.code === 'arity') return t('gr.err_arity', { name: e.detail || '' });
        return t('gr.err_syntax', { near: e.detail || '' });
    }, [comp]);

    /* ---------- reading the graph ---------- */

    const roots = React.useMemo(() => (f ? findRoots(f, view.x0, view.x1) : []), [f, view.x0, view.x1]);
    const yInt = React.useMemo(() => (f && view.x0 <= 0 && view.x1 >= 0 ? f(0) : null), [f, view.x0, view.x1]);
    const info = React.useMemo(() => (f ? windowInfo(f, view.x0, view.x1) : null), [f, view.x0, view.x1]);
    const vas = React.useMemo(() => (f ? verticalAsymptotes(f, view.x0, view.x1) : []), [f, view.x0, view.x1]);
    const limR = React.useMemo(() => (f ? endBehavior(f, 1) : null), [f]);
    const limL = React.useMemo(() => (f ? endBehavior(f, -1) : null), [f]);

    const limText = (l: typeof limR) => {
        if (!l) return '—';
        if (l.kind === 'finite') { const v = l.value ?? 0; return fmtNum(Math.abs(v) < 1e-6 ? 0 : v, dec); }
        if (l.kind === 'posinf') return '+∞';
        if (l.kind === 'neginf') return '−∞';
        return t('gr.no_limit');
    };

    const domainText = React.useMemo(() => {
        if (!info) return '—';
        if (!info.domain.length) return t('gr.none');
        if (info.domain.length === 1 && info.undefinedCount === 0) return t('gr.whole_window');
        return info.domain
            .slice(0, 4)
            .map((d) => `${fmtNum(d.a, Math.min(dec, 2))} … ${fmtNum(d.b, Math.min(dec, 2))}`)
            .join('   |   ');
    }, [info, dec]);

    const rangeText = React.useMemo(() => {
        if (!info || !info.range) return '—';
        const r = info.range;
        const lo = r.unboundedDown ? '−∞' : fmtNum(r.min, dec);
        const hi = r.unboundedUp ? '+∞' : fmtNum(r.max, dec);
        return `${lo} … ${hi}`;
    }, [info, dec]);

    /* ---------- drawing ---------- */

    /* كل الرسم في دالة واحدة: الشاشة بتستخدمها، وتنزيل الصورة بيستخدمها بمقاس أكبر
       ومن غير علامة المؤشر، عشان الصورة تطلع بنفس الشكل بالحرف. */
    const paint = React.useCallback((ctx: CanvasRenderingContext2D, w: number, h: number, bg: string | null = 'palette', withHover = true) => {
        const cs = getComputedStyle(document.documentElement);
        const pick = (name: string, fallback: string) => cs.getPropertyValue(name).trim() || fallback;
        const ink = pick('--azu-ink', '#34464a');
        const soft = pick('--azu-soft', '#f6f1e6');
        const line = pick('--azu-line', '#ded6c8');
        const accent = pick('--azu-mid', '#446a6b');

        const { x0, x1, y0, y1 } = view;
        const X = (x: number) => ((x - x0) / (x1 - x0)) * w;
        const Y = (y: number) => h - ((y - y0) / (y1 - y0)) * h;

        ctx.clearRect(0, 0, w, h);
        if (bg !== null) {
            ctx.fillStyle = bg === 'palette' ? soft : bg;
            ctx.fillRect(0, 0, w, h);
        }

        const stepX = niceStep(x1 - x0, Math.max(2, Math.round(w / (w < 520 ? 96 : 78))));
        const stepY = niceStep(y1 - y0, Math.max(2, Math.round(h / (w < 520 ? 74 : 62))));
        ctx.strokeStyle = line;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let x = Math.ceil(x0 / stepX) * stepX; x <= x1; x += stepX) {
            const px = Math.round(X(x)) + 0.5;
            ctx.moveTo(px, 0);
            ctx.lineTo(px, h);
        }
        for (let y = Math.ceil(y0 / stepY) * stepY; y <= y1; y += stepY) {
            const py = Math.round(Y(y)) + 0.5;
            ctx.moveTo(0, py);
            ctx.lineTo(w, py);
        }
        ctx.stroke();

        ctx.strokeStyle = ink;
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        if (y0 <= 0 && y1 >= 0) { const py = Math.round(Y(0)) + 0.5; ctx.moveTo(0, py); ctx.lineTo(w, py); }
        if (x0 <= 0 && x1 >= 0) { const px = Math.round(X(0)) + 0.5; ctx.moveTo(px, 0); ctx.lineTo(px, h); }
        ctx.stroke();
        ctx.globalAlpha = 1;

        ctx.fillStyle = ink;
        ctx.globalAlpha = 0.8;
        const tickPx = w < 520 ? 12.5 : 12;
        ctx.font = `${tickPx}px ${getComputedStyle(document.body).fontFamily || 'sans-serif'}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        const baseY = y0 <= 0 && y1 >= 0 ? Math.min(h - 16, Math.max(0, Y(0) + 3)) : h - 16;
        for (let x = Math.ceil(x0 / stepX) * stepX; x <= x1; x += stepX) {
            if (Math.abs(x) < stepX / 2) continue;
            const px = X(x);
            if (px < 14 || px > w - 14) continue;
            ctx.fillText(fmtNum(x, Math.abs(stepX) < 1 ? 2 : 0), px, baseY);
        }
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        const baseX = x0 <= 0 && x1 >= 0 ? Math.min(w - 4, Math.max(30, X(0) - 5)) : 30;
        for (let y = Math.ceil(y0 / stepY) * stepY; y <= y1; y += stepY) {
            if (Math.abs(y) < stepY / 2) continue;
            const py = Y(y);
            if (py < 8 || py > h - 8) continue;
            ctx.fillText(fmtNum(y, Math.abs(stepY) < 1 ? 2 : 0), baseX, py);
        }
        ctx.globalAlpha = 1;

        if (!f) return;

        const spanY = y1 - y0;
        const cols = Math.max(2, Math.round(w));
        const sub = Math.max(1, prec);
        const total = cols * sub;
        const step = (x1 - x0) / total;

        /* A jump, a pole or a branch change must never be joined by a line. */
        const broken = (xa: number, ya: number, xb: number, yb: number): boolean => {
            const ym = f((xa + xb) / 2);
            if (!Number.isFinite(ym)) return true;
            if (Math.abs(ym) > Math.max(Math.abs(ya), Math.abs(yb), spanY) * 8) return true;
            const jump = Math.abs(yb - ya);
            if (jump > spanY * 0.02 && Math.abs(ym - (ya + yb) / 2) > 0.35 * jump) return true;
            return false;
        };

        ctx.strokeStyle = accent;
        ctx.lineWidth = 2.2;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.beginPath();
        let open = false;
        let px0 = NaN;
        let py0 = NaN;
        let xa = NaN;
        let ya = NaN;
        let sig0 = 0;

        for (let i = 0; i <= total; i++) {
            const x = x0 + step * i;
            const y = f(x);
            const ok = Number.isFinite(y) && Math.abs(y) < 1e12;
            const sig = ok && isPiecewise && comp.ok ? piecewiseBranch(comp.ast, { ...base, x }, deg) : 0;
            const px = X(x);
            const py = ok ? Y(y) : NaN;

            if (!ok) { open = false; xa = NaN; ya = NaN; sig0 = sig; continue; }
            if (!Number.isNaN(xa)) {
                if (sig !== sig0) { open = false; }
                else if (!broken(xa, ya, x, y)) {
                    const c = clipSeg(px0, py0, px, py, w, h);
                    if (c) {
                        if (!open) { ctx.moveTo(c[0], c[1]); open = true; }
                        ctx.lineTo(c[2], c[3]);
                    } else open = false;
                } else open = false;
            }
            xa = x; ya = y; px0 = px; py0 = py; sig0 = sig;
        }
        ctx.stroke();

        ctx.fillStyle = accent;
        for (const r of roots) {
            if (r < x0 || r > x1) continue;
            ctx.beginPath();
            ctx.arc(X(r), Y(0), 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = soft;
            ctx.lineWidth = 1.5;
            ctx.stroke();
        }

        if (hover && withHover) {
            ctx.strokeStyle = ink;
            ctx.globalAlpha = 0.45;
            ctx.lineWidth = 1;
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.moveTo(hover.px, 0);
            ctx.lineTo(hover.px, h);
            ctx.moveTo(0, hover.py);
            ctx.lineTo(w, hover.py);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.globalAlpha = 1;
            ctx.fillStyle = accent;
            ctx.beginPath();
            ctx.arc(hover.px, hover.py, 5, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = soft;
            ctx.lineWidth = 2;
            ctx.stroke();
        }
    }, [view, f, prec, roots, hover, base, deg, isPiecewise, comp]);

    const draw = React.useCallback(() => {
        const cv = cvRef.current;
        if (!cv) return;
        const w = cv.clientWidth;
        const h = cv.clientHeight;
        if (!w || !h) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
            cv.width = Math.round(w * dpr);
            cv.height = Math.round(h * dpr);
        }
        const ctx = cv.getContext('2d');
        if (!ctx) return;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        paint(ctx, w, h);
    }, [paint, tick]);

    React.useEffect(() => {
        const id = requestAnimationFrame(draw);
        return () => cancelAnimationFrame(id);
    }, [draw]);

    /* صورة PNG بمقاس ٣ أضعاف الشاشة، بخلفية بيضاء أو شفافة، ومن غير علامة المؤشر. */
    const exportPng = (transparent: boolean) => {
        const cv = cvRef.current;
        const w = Math.round(cv?.clientWidth || 900);
        const h = Math.round(cv?.clientHeight || 620);
        const scale = 3;
        const out = document.createElement('canvas');
        out.width = w * scale;
        out.height = h * scale;
        const ctx = out.getContext('2d');
        if (!ctx) return;
        ctx.setTransform(scale, 0, 0, scale, 0, 0);
        paint(ctx, w, h, transparent ? null : '#ffffff', false);
        out.toBlob((blob) => {
            if (!blob) return;
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `graph-${Date.now().toString(36)}.png`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 4000);
        }, 'image/png');
    };

    /* نفس الصورة اللي بتتنزّل، بس كـ data URL — عشان تنفع شريحة في عرض. */
    const pngDataUrl = (transparent = false): string | null => {
        const cv = cvRef.current;
        const w = Math.round(cv?.clientWidth || 900);
        const h = Math.round(cv?.clientHeight || 620);
        const scale = 3;
        const out = document.createElement('canvas');
        out.width = w * scale;
        out.height = h * scale;
        const ctx = out.getContext('2d');
        if (!ctx) return null;
        ctx.setTransform(scale, 0, 0, scale, 0, 0);
        paint(ctx, w, h, transparent ? null : '#ffffff', false);
        return out.toDataURL('image/png');
    };

    React.useEffect(() => {
        const mo = new MutationObserver(() => setTick((n) => n + 1));
        mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
        const onResize = () => setTick((n) => n + 1);
        window.addEventListener('resize', onResize);
        return () => { mo.disconnect(); window.removeEventListener('resize', onResize); };
    }, []);

    /* ---------- interaction ---------- */

    const zoomAt = React.useCallback((factor: number, px?: number, py?: number) => {
        gesture.current = true;
        setView((v) => {
            const cv = cvRef.current;
            const w = cv?.clientWidth || 1;
            const h = cv?.clientHeight || 1;
            const fx = Math.min(1, Math.max(0, (px ?? w / 2) / w));
            const fy = Math.min(1, Math.max(0, (py ?? h / 2) / h));
            const cx = v.x0 + fx * (v.x1 - v.x0);
            const cy = v.y1 - fy * (v.y1 - v.y0);
            const nx = (v.x1 - v.x0) * factor;
            const ny = (v.y1 - v.y0) * factor;
            if (nx < MIN_SPAN || ny < MIN_SPAN) return v;
            return clampView({ x0: cx - fx * nx, x1: cx + (1 - fx) * nx, y0: cy - (1 - fy) * ny, y1: cy + fy * ny });
        });
    }, []);

    React.useEffect(() => {
        const cv = cvRef.current;
        if (!cv) return;
        const onWheel = (e: WheelEvent) => {
            e.preventDefault();
            const r = cv.getBoundingClientRect();
            zoomAt(e.deltaY > 0 ? 1.12 : 1 / 1.12, e.clientX - r.left, e.clientY - r.top);
        };
        cv.addEventListener('wheel', onWheel, { passive: false });
        return () => cv.removeEventListener('wheel', onWheel);
    }, [zoomAt]);

    const pointers = React.useRef(new Map<number, { x: number; y: number }>());
    const drag = React.useRef<{ x: number; y: number } | null>(null);
    const pinch = React.useRef<{ dist: number } | null>(null);

    const local = (e: React.PointerEvent) => {
        const r = cvRef.current!.getBoundingClientRect();
        return { px: e.clientX - r.left, py: e.clientY - r.top, w: r.width, h: r.height };
    };

    const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
        (e.target as HTMLCanvasElement).setPointerCapture(e.pointerId);
        pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pointers.current.size === 2) {
            const [p1, p2] = [...pointers.current.values()];
            pinch.current = { dist: Math.hypot(p1.x - p2.x, p1.y - p2.y) };
            drag.current = null;
        } else drag.current = { x: e.clientX, y: e.clientY };
    };

    const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
        const { px, py, w, h } = local(e);
        if (pointers.current.has(e.pointerId)) pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

        if (pinch.current && pointers.current.size === 2) {
            const [p1, p2] = [...pointers.current.values()];
            const dist = Math.hypot(p1.x - p2.x, p1.y - p2.y);
            if (pinch.current.dist > 4 && dist > 4) {
                const mid = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
                const r = cvRef.current!.getBoundingClientRect();
                const factor = pinch.current.dist / dist;
                pinch.current.dist = dist;
                zoomAt(Math.min(1.4, Math.max(0.72, factor)), mid.x - r.left, mid.y - r.top);
            }
            return;
        }

        if (drag.current) {
            const dx = e.clientX - drag.current.x;
            const dy = e.clientY - drag.current.y;
            if (Math.abs(dx) + Math.abs(dy) > 1) {
                drag.current = { x: e.clientX, y: e.clientY };
                gesture.current = true;
                setView((v) => clampView({
                    x0: v.x0 - (dx / w) * (v.x1 - v.x0),
                    x1: v.x1 - (dx / w) * (v.x1 - v.x0),
                    y0: v.y0 + (dy / h) * (v.y1 - v.y0),
                    y1: v.y1 + (dy / h) * (v.y1 - v.y0),
                }));
            }
            return;
        }

        if (f) {
            const x = view.x0 + (px / w) * (view.x1 - view.x0);
            const y = f(x);
            if (Number.isFinite(y)) {
                const r = cvRef.current!.getBoundingClientRect();
                setHover({ px, py: (r.height * (view.y1 - y)) / (view.y1 - view.y0), x, y });
            } else setHover(null);
        }
    };

    const onUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
        pointers.current.delete(e.pointerId);
        if (pointers.current.size < 2) pinch.current = null;
        if (pointers.current.size === 0) drag.current = null;
    };

    const onKey = (e: React.KeyboardEvent<HTMLCanvasElement>) => {
        const stepX = (view.x1 - view.x0) * 0.08;
        const stepY = (view.y1 - view.y0) * 0.08;
        const pan = (dx: number, dy: number) => {
            gesture.current = true;
            setView((v) => clampView({ x0: v.x0 + dx, x1: v.x1 + dx, y0: v.y0 + dy, y1: v.y1 + dy }));
        };
        if (e.key === 'ArrowLeft') { pan(-stepX, 0); e.preventDefault(); }
        else if (e.key === 'ArrowRight') { pan(stepX, 0); e.preventDefault(); }
        else if (e.key === 'ArrowUp') { pan(0, stepY); e.preventDefault(); }
        else if (e.key === 'ArrowDown') { pan(0, -stepY); e.preventDefault(); }
        else if (e.key === '+' || e.key === '=') { zoomAt(1 / 1.15); e.preventDefault(); }
        else if (e.key === '-') { zoomAt(1.15); e.preventDefault(); }
    };

    /* ---------- controls ---------- */

    const setRange = (k: 'x0' | 'x1' | 'y0' | 'y1', raw: string) => {
        setXTxt((s) => ({ ...s, [k]: raw }));
        const v = Number(raw.replace(',', '.'));
        if (!Number.isFinite(v)) return;
        gesture.current = false;
        setView((cur) => {
            const next = { ...cur, [k]: v };
            if (next.x1 - next.x0 < MIN_SPAN || next.y1 - next.y0 < MIN_SPAN) return cur;
            return next;
        });
    };

    const setParam = (k: keyof Params, raw: string) => {
        setParTxt((s) => ({ ...s, [k]: raw }));
        const v = Number(raw.replace(',', '.'));
        if (!Number.isFinite(v)) return;
        setPar((p) => ({ ...p, [k]: v }));
    };

    const backspace = () => {
        const el = inRef.current;
        if (!el) { setSrc((v) => v.slice(0, -1)); return; }
        const a = el.selectionStart ?? el.value.length;
        const b = el.selectionEnd ?? a;
        const from = a === b ? Math.max(0, a - 1) : a;
        const next = el.value.slice(0, from) + el.value.slice(b);
        setSrc(next);
        requestAnimationFrame(() => { el.focus(); el.setSelectionRange(from, from); });
    };

    const insert = (text: string) => {
        const el = inRef.current;
        if (!el) { setSrc((s) => s + text); return; }
        const a = el.selectionStart ?? el.value.length;
        const b = el.selectionEnd ?? a;
        const next = el.value.slice(0, a) + text + el.value.slice(b);
        setSrc(next);
        requestAnimationFrame(() => { el.focus(); const p = a + text.length; el.setSelectionRange(p, p); });
    };

    const fit = () => {
        if (!f) return;
        const r = autoY(f, view.x0, view.x1);
        if (!r) return;
        gesture.current = true;
        setView((v) => clampView({ ...v, y0: r.y0, y1: r.y1 }));
    };

    const reset = () => {
        gesture.current = true;
        setView(START);
        setPar(START_PARAMS);
        setParTxt({ a: '1', b: '1', c: '0', k: '1' });
        setSrc('a*sin(b*x)');
        setDeg(false);
        setPrec(2);
        setDec(3);
        setHover(null);
    };

    const table = React.useMemo(() => {
        if (!f) return [];
        const rows: { x: number; y: number }[] = [];
        for (let i = 0; i <= 8; i++) {
            const x = view.x0 + ((view.x1 - view.x0) * i) / 8;
            const y = f(x);
            if (Number.isFinite(y)) rows.push({ x, y });
        }
        return rows;
    }, [f, view.x0, view.x1]);

    /* A regular five-column pad: digits and operators first, then the functions, then
       the symbols. Every key is the same size, and backspace removes one character. */
    const KEYS: { label: string; ins?: string; act?: 'back' }[] = [
        { label: '7', ins: '7' }, { label: '8', ins: '8' }, { label: '9', ins: '9' }, { label: '÷', ins: '/' }, { label: '×', ins: '*' },
        { label: '4', ins: '4' }, { label: '5', ins: '5' }, { label: '6', ins: '6' }, { label: '−', ins: '-' }, { label: '+', ins: '+' },
        { label: '1', ins: '1' }, { label: '2', ins: '2' }, { label: '3', ins: '3' }, { label: '.', ins: '.' }, { label: '0', ins: '0' },
        { label: 'sin', ins: 'sin(' }, { label: 'cos', ins: 'cos(' }, { label: 'tan', ins: 'tan(' }, { label: 'ln', ins: 'ln(' }, { label: 'sqrt', ins: 'sqrt(' },
        { label: 'x', ins: 'x' }, { label: '^', ins: '^' }, { label: '(', ins: '(' }, { label: ')', ins: ')' }, { label: 'π', ins: 'pi' },
        { label: 'e', ins: 'e' }, { label: '| |', ins: '|' }, { label: ',', ins: ',' }, { label: 'if', ins: 'if(' }, { label: '⌫', act: 'back' },
    ];

    return <section className="azu-section azu-flow azu-gr">
        <Crumb items={[{ label: t('crumb.home'), to: '/' }, { label: t('nav.tools'), to: '/tools' }, { label: t('nav.grapher') }]} />
        <div className="azu-kicker">{t('gr.kicker')}</div>
        <h1 className="azu-title">{t('gr.title')}</h1>
        <p className="azu-lead">{t('gr.lead')}</p>

        <div className="azu-gr-card">
            <label className="azu-field azu-gr-fnfield">
                <span>{t('gr.fn')}</span>
                <span className="azu-gr-fnrow">
                    <span className="azu-gr-eq" aria-hidden="true">y =</span>
                    <input
                        ref={inRef}
                        className="azu-input azu-gr-fn"
                        dir="ltr"
                        spellCheck={false}
                        autoComplete="off"
                        aria-label={t('gr.fn')}
                        value={src}
                        onChange={(e) => setSrc(e.target.value)}
                    />
                </span>
            </label>
            <div className="azu-gr-keys" role="group" aria-label={t('gr.keys')}>
                {KEYS.map((k) => <button key={k.label} type="button" className="azu-gr-key" dir="ltr" aria-label={k.act === 'back' ? t('gr.back') : k.label} onClick={() => (k.act === 'back' ? backspace() : insert(k.ins || ''))}>{k.act === 'back' ? <Icon name="back" size={16} /> : k.label}</button>)}
            </div>
            {errText ? <p className="azu-gr-err" role="alert" dir="auto">{errText}</p> : null}

            <div className="azu-gr-canvaswrap">
                <canvas
                    ref={cvRef}
                    className="azu-gr-canvas"
                    tabIndex={0}
                    role="img"
                    aria-label={t('gr.canvas_alt', { fn: comp.ok ? src : '' })}
                    onPointerDown={onDown}
                    onPointerMove={onMove}
                    onPointerUp={onUp}
                    onPointerCancel={onUp}
                    onPointerLeave={() => { setHover(null); drag.current = null; }}
                    onKeyDown={onKey}
                />
                <div className="azu-gr-zoomers">
                    <button type="button" className="azu-gr-zbtn" aria-label={t('gr.zoom_in')} onClick={() => zoomAt(1 / 1.3)}>+</button>
                    <button type="button" className="azu-gr-zbtn" aria-label={t('gr.zoom_out')} onClick={() => zoomAt(1.3)}>−</button>
                </div>
            </div>
            <p className="azu-gr-hint">{t('gr.touch_hint')}</p>
            <div className="azu-gr-save">
                <span>{t('gr.save_png')}</span>
                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => exportPng(false)}><Icon name="download" size={14} /> {t('gr.png_white')}</button>
                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => exportPng(true)}><Icon name="download" size={14} /> {t('gr.png_transparent')}</button>
                <span className="azu-gr-savehint">{t('gr.png_hint')}</span>
            </div>
            <AddToDeck getImage={() => pngDataUrl(false)} defaultTitle={t('gr.deck_slide_title')} />

            <div className="azu-gr-read">
                <div className="azu-gr-read-item">
                    <span>{t('gr.read_x')}</span>
                    <b dir="ltr">{hover ? fmtNum(hover.x, dec) : '—'}</b>
                </div>
                <div className="azu-gr-read-item">
                    <span>{t('gr.read_y')}</span>
                    <b dir="ltr">{hover ? fmtNum(hover.y, dec) : '—'}</b>
                </div>
                <div className="azu-gr-read-item">
                    <span>{t('gr.yint')}</span>
                    <b dir="ltr">{yInt === null || !Number.isFinite(yInt) ? '—' : fmtNum(yInt, dec)}</b>
                </div>
            </div>

            <div className="azu-gr-controls">
                <fieldset className="azu-gr-group">
                    <legend>{t('gr.params')}</legend>
                    {PARAMS.map((k) => <div key={k} className="azu-gr-param">
                        <label htmlFor={`gr-p-${k}`} dir="ltr">{k}</label>
                        <input
                            id={`gr-p-${k}`}
                            type="range"
                            min={-10}
                            max={10}
                            step={0.1}
                            value={par[k]}
                            aria-label={`${t('gr.param')} ${k}`}
                            onChange={(e) => { const v = Number(e.target.value); setPar((p) => ({ ...p, [k]: v })); setParTxt((s) => ({ ...s, [k]: String(v) })); }}
                        />
                        <input
                            className="azu-input azu-input-num azu-gr-pnum"
                            dir="ltr"
                            inputMode="decimal"
                            aria-label={`${t('gr.param')} ${k}`}
                            value={parTxt[k]}
                            onChange={(e) => setParam(k, e.target.value)}
                        />
                    </div>)}
                </fieldset>

                <fieldset className="azu-gr-group">
                    <legend>{t('gr.window')}</legend>
                    <div className="azu-gr-four">
                        <label className="azu-field"><span>x min</span><input className="azu-input azu-input-num" dir="ltr" inputMode="decimal" aria-label="x min" value={xTxt.x0} onChange={(e) => setRange('x0', e.target.value)} /></label>
                        <label className="azu-field"><span>x max</span><input className="azu-input azu-input-num" dir="ltr" inputMode="decimal" aria-label="x max" value={xTxt.x1} onChange={(e) => setRange('x1', e.target.value)} /></label>
                        <label className="azu-field"><span>y min</span><input className="azu-input azu-input-num" dir="ltr" inputMode="decimal" aria-label="y min" value={xTxt.y0} onChange={(e) => setRange('y0', e.target.value)} /></label>
                        <label className="azu-field"><span>y max</span><input className="azu-input azu-input-num" dir="ltr" inputMode="decimal" aria-label="y max" value={xTxt.y1} onChange={(e) => setRange('y1', e.target.value)} /></label>
                    </div>
                    <div className="azu-gr-btns">
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={fit}><Icon name="down" size={14} /> {t('gr.fit')}</button>
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={reset}>{t('gr.reset')}</button>
                    </div>
                </fieldset>

                <fieldset className="azu-gr-group">
                    <legend>{t('gr.settings')}</legend>
                    <label className="azu-field">
                        <span>{t('gr.precision')}</span>
                        <select className="azu-input" value={prec} onChange={(e) => setPrec(Number(e.target.value))}>
                            <option value={1}>{t('gr.p_1')}</option>
                            <option value={2}>{t('gr.p_2')}</option>
                            <option value={4}>{t('gr.p_4')}</option>
                        </select>
                    </label>
                    <label className="azu-field">
                        <span>{t('gr.round')}</span>
                        <select className="azu-input" value={dec} onChange={(e) => setDec(Number(e.target.value))}>
                            <option value={2}>{t('gr.r_2')}</option>
                            <option value={3}>{t('gr.r_3')}</option>
                            <option value={4}>{t('gr.r_4')}</option>
                            <option value={6}>{t('gr.r_6')}</option>
                        </select>
                    </label>
                    <div className="azu-gr-seg" role="group" aria-label={t('gr.angle')}>
                        <button type="button" className={`azu-gr-segbtn${deg ? '' : ' is-on'}`} aria-pressed={!deg} onClick={() => setDeg(false)}>{t('gr.rad')}</button>
                        <button type="button" className={`azu-gr-segbtn${deg ? ' is-on' : ''}`} aria-pressed={deg} onClick={() => setDeg(true)}>{t('gr.deg')}</button>
                    </div>
                </fieldset>
            </div>

            <div className="azu-gr-presets">
                <span>{t('gr.presets')}</span>
                {PRESETS.map((p) => <button key={p} type="button" className="azu-gr-chip" dir="ltr" onClick={() => setSrc(p)}>{p}</button>)}
            </div>

            <section className="azu-gr-analysis" aria-label={t('gr.analysis')}>
                <h2>{t('gr.analysis')}</h2>
                <dl className="azu-gr-dl">
                    <div><dt>{t('gr.domain')}</dt><dd dir="ltr">{domainText}</dd></div>
                    <div><dt>{t('gr.range')}</dt><dd dir="ltr">{rangeText}</dd></div>
                    <div><dt>{t('gr.roots')}</dt><dd dir="ltr">{roots.length ? roots.map((r) => fmtNum(r, Math.min(dec, 4))).join('  ,  ') : t('gr.none')}</dd></div>
                    <div><dt>{t('gr.va')}</dt><dd dir="ltr">{vas.length ? vas.map((r) => fmtNum(r, Math.min(dec, 3))).join('  ,  ') : t('gr.none')}</dd></div>
                    <div><dt>{t('gr.lim_pos')}</dt><dd dir="ltr">{limText(limR)}</dd></div>
                    <div><dt>{t('gr.lim_neg')}</dt><dd dir="ltr">{limText(limL)}</dd></div>
                    <div><dt>{t('gr.undefined')}</dt><dd dir="ltr">{info ? (info.undefinedCount ? `${info.undefinedCount} · ${t('gr.first_at')} ${fmtNum(info.firstUndefined ?? 0, Math.min(dec, 3))}` : t('gr.none')) : '—'}</dd></div>
                </dl>
                <p className="azu-gr-note">{t('gr.analysis_note')}</p>
            </section>

            <details className="azu-gr-table">
                <summary>{t('gr.values')}</summary>
                <table>
                    <thead><tr><th scope="col">x</th><th scope="col">y = f(x)</th></tr></thead>
                    <tbody>
                        {table.map((r, i) => <tr key={i}><td dir="ltr">{fmtNum(r.x, Math.min(dec, 3))}</td><td dir="ltr">{fmtNum(r.y, dec)}</td></tr>)}
                    </tbody>
                </table>
            </details>

            <details className="azu-gr-table">
                <summary>{t('gr.help')}</summary>
                <div className="azu-gr-help" dir="auto">
                    <p>{t('gr.help_ops')}</p>
                    <p>{t('gr.help_funcs')}</p>
                    <p>{t('gr.help_consts')}</p>
                    <p>{t('gr.help_piece')}</p>
                    <p>{t('gr.help_mult')}</p>
                </div>
            </details>
        </div>
    </section>;
}
