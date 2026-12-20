/* Expression engine for the two tool pages: the function plotter and the lab report
   builder. Nothing is sent anywhere and nothing is downloaded.

   There is no eval() here. The text is read once into a small tree (a recursive-descent
   parser over a token list) and the tree is evaluated for every sample. Anything the
   parser does not recognise comes back as an error code, never as a thrown string, so
   the pages can show the reason in the reader's own language. */

export type ErrCode = 'empty' | 'incomplete' | 'syntax' | 'paren' | 'name' | 'arity';
export type ExprError = { code: ErrCode; detail?: string };

export type BinOp = '+' | '-' | '*' | '/' | '^' | '<' | '>' | '<=' | '>=' | '==' | '!=';

export type Ast =
    | { k: 'num'; v: number }
    | { k: 'var'; name: string }
    | { k: 'neg'; a: Ast }
    | { k: 'bin'; op: BinOp; a: Ast; b: Ast }
    | { k: 'call'; name: string; args: Ast[] };

type Tok =
    | { t: 'num'; v: number }
    | { t: 'name'; v: string }
    | { t: 'op'; v: BinOp }
    | { t: 'lp' } | { t: 'rp' } | { t: 'comma' } | { t: 'bar' } | { t: 'end' };

/* ---------- constants and functions ---------- */

const CONSTS: Record<string, number> = { pi: Math.PI, e: Math.E, tau: Math.PI * 2 };

const d2r = (x: number) => (x * Math.PI) / 180;
const r2d = (x: number) => (x * 180) / Math.PI;

type Fn = { n: number; f: (a: number[], deg: boolean) => number };

/* One entry per name the student can type. n is the number of arguments. */
export const FUNCS: Record<string, Fn> = {
    sin: { n: 1, f: (a, g) => Math.sin(g ? d2r(a[0]) : a[0]) },
    cos: { n: 1, f: (a, g) => Math.cos(g ? d2r(a[0]) : a[0]) },
    tan: { n: 1, f: (a, g) => Math.tan(g ? d2r(a[0]) : a[0]) },
    cot: { n: 1, f: (a, g) => 1 / Math.tan(g ? d2r(a[0]) : a[0]) },
    sec: { n: 1, f: (a, g) => 1 / Math.cos(g ? d2r(a[0]) : a[0]) },
    csc: { n: 1, f: (a, g) => 1 / Math.sin(g ? d2r(a[0]) : a[0]) },
    asin: { n: 1, f: (a, g) => { const v = Math.asin(a[0]); return g ? r2d(v) : v; } },
    acos: { n: 1, f: (a, g) => { const v = Math.acos(a[0]); return g ? r2d(v) : v; } },
    atan: { n: 1, f: (a, g) => { const v = Math.atan(a[0]); return g ? r2d(v) : v; } },
    sinh: { n: 1, f: (a) => Math.sinh(a[0]) },
    cosh: { n: 1, f: (a) => Math.cosh(a[0]) },
    tanh: { n: 1, f: (a) => Math.tanh(a[0]) },
    ln: { n: 1, f: (a) => Math.log(a[0]) },
    log: { n: 1, f: (a) => Math.log10(a[0]) },
    log10: { n: 1, f: (a) => Math.log10(a[0]) },
    log2: { n: 1, f: (a) => Math.log2(a[0]) },
    exp: { n: 1, f: (a) => Math.exp(a[0]) },
    sqrt: { n: 1, f: (a) => Math.sqrt(a[0]) },
    cbrt: { n: 1, f: (a) => Math.cbrt(a[0]) },
    abs: { n: 1, f: (a) => Math.abs(a[0]) },
    floor: { n: 1, f: (a) => Math.floor(a[0]) },
    ceil: { n: 1, f: (a) => Math.ceil(a[0]) },
    round: { n: 1, f: (a) => Math.round(a[0]) },
    sign: { n: 1, f: (a) => Math.sign(a[0]) },
    deg: { n: 1, f: (a) => r2d(a[0]) },
    rad: { n: 1, f: (a) => d2r(a[0]) },
    min: { n: 2, f: (a) => Math.min(a[0], a[1]) },
    max: { n: 2, f: (a) => Math.max(a[0], a[1]) },
    mod: { n: 2, f: (a) => a[0] % a[1] },
    pow: { n: 2, f: (a) => Math.pow(a[0], a[1]) },
    atan2: { n: 2, f: (a, g) => { const v = Math.atan2(a[0], a[1]); return g ? r2d(v) : v; } },
    /* Piecewise branches: if(x < 0, -x, x), and nested if() for more than two. */
    if: { n: 3, f: (a) => (a[0] ? a[1] : a[2]) },
};

/* ---------- lexer ---------- */

const SPACE = /[ \t\r\n]/;
const DIGIT = /[0-9]/;
const LETTER = /[A-Za-z\u03c0]/; // π is a name on its own

function lex(src: string): { toks?: Tok[]; err?: ExprError } {
    /* Typographic characters students paste from documents are read as the plain ones. */
    const s = src
        .replace(/[\u00d7\u22c5\u2219\u00b7]/g, '*')
        .replace(/[\u00f7]/g, '/')
        .replace(/[\u2212\u2013\u2014]/g, '-')
        .replace(/[\u066c\u060c]/g, ',')
        .replace(/\u221a/g, 'sqrt');
    const toks: Tok[] = [];
    let i = 0;
    while (i < s.length) {
        const c = s[i];
        if (SPACE.test(c)) { i++; continue; }
        if (DIGIT.test(c) || c === '.') {
            let j = i;
            let dot = false;
            while (j < s.length && (DIGIT.test(s[j]) || s[j] === '.')) {
                if (s[j] === '.') { if (dot) break; dot = true; }
                j++;
            }
            if (j < s.length && (s[j] === 'e' || s[j] === 'E')) {
                let k = j + 1;
                if (s[k] === '+' || s[k] === '-') k++;
                if (DIGIT.test(s[k] || '')) { while (k < s.length && DIGIT.test(s[k])) k++; j = k; }
            }
            const v = Number(s.slice(i, j));
            if (!Number.isFinite(v)) return { err: { code: 'syntax', detail: s.slice(i, j) } };
            toks.push({ t: 'num', v });
            i = j;
            continue;
        }
        if (LETTER.test(c)) {
            let j = i;
            while (j < s.length && LETTER.test(s[j])) j++;
            const name = s.slice(i, j);
            toks.push({ t: 'name', v: name === '\u03c0' ? 'pi' : name.toLowerCase() });
            i = j;
            continue;
        }
        if ((c === '<' || c === '>' || c === '=' || c === '!') && s[i + 1] === '=') {
            toks.push({ t: 'op', v: (c + '=') as BinOp });
            i += 2;
            continue;
        }
        if (c === '<' || c === '>' || c === '=') { toks.push({ t: 'op', v: c as BinOp }); i++; continue; }
        if (c === '+' || c === '-' || c === '*' || c === '/' || c === '^') { toks.push({ t: 'op', v: c }); i++; continue; }
        if (c === '(') { toks.push({ t: 'lp' }); i++; continue; }
        if (c === ')') { toks.push({ t: 'rp' }); i++; continue; }
        if (c === ',') { toks.push({ t: 'comma' }); i++; continue; }
        if (c === '|') { toks.push({ t: 'bar' }); i++; continue; }
        return { err: { code: 'syntax', detail: c } };
    }
    return { toks };
}

/* ---------- parser ---------- */

class Fail { readonly err: ExprError; constructor(err: ExprError) { this.err = err; } }

class Parser {
    private i = 0;
    private readonly toks: Tok[];
    constructor(toks: Tok[]) { this.toks = toks; }

    peek(): Tok { return this.toks[this.i] ?? { t: 'end' }; }
    take(): Tok { return this.toks[this.i++] ?? { t: 'end' }; }

    /* A factor can start with a number, a name, a bracket or a bar. Used to decide
       whether a missing '*' was meant (2x, 3 sin(x), (x+1)(x-1)). A bar inside an open
       |…| closes it instead of starting a new factor. */
    private barDepth = 0;

    private startsFactor(t: Tok): boolean {
        if (t.t === 'bar') return this.barDepth === 0;
        return t.t === 'num' || t.t === 'name' || t.t === 'lp';
    }

    expr(): Ast {
        const a = this.additive();
        const t = this.peek();
        if (t.t === 'op' && (t.v === '<' || t.v === '>' || t.v === '<=' || t.v === '>=' || t.v === '==' || t.v === '!=')) {
            this.take();
            return { k: 'bin', op: t.v, a, b: this.additive() };
        }
        return a;
    }

    private additive(): Ast {
        let a = this.term();
        for (; ;) {
            const t = this.peek();
            if (t.t === 'op' && (t.v === '+' || t.v === '-')) { this.take(); a = { k: 'bin', op: t.v, a, b: this.term() }; }
            else return a;
        }
    }

    private term(): Ast {
        let a = this.unary();
        for (; ;) {
            const t = this.peek();
            if (t.t === 'op' && (t.v === '*' || t.v === '/')) { this.take(); a = { k: 'bin', op: t.v, a, b: this.unary() }; }
            else if (this.startsFactor(t)) { a = { k: 'bin', op: '*', a, b: this.unary() }; }
            else return a;
        }
    }

    private unary(): Ast {
        const t = this.peek();
        if (t.t === 'op' && t.v === '-') { this.take(); return { k: 'neg', a: this.unary() }; }
        if (t.t === 'op' && t.v === '+') { this.take(); return this.unary(); }
        return this.power();
    }

    private power(): Ast {
        const base = this.primary();
        const t = this.peek();
        if (t.t === 'op' && t.v === '^') { this.take(); return { k: 'bin', op: '^', a: base, b: this.unary() }; }
        return base;
    }

    private primary(): Ast {
        const t = this.take();
        if (t.t === 'num') return { k: 'num', v: t.v };
        if (t.t === 'name') {
            if (this.peek().t === 'lp') {
                this.take();
                const args: Ast[] = [];
                if (this.peek().t !== 'rp') {
                    args.push(this.expr());
                    while (this.peek().t === 'comma') { this.take(); args.push(this.expr()); }
                }
                if (this.take().t !== 'rp') throw new Fail({ code: 'paren' });
                return { k: 'call', name: t.v, args };
            }
            if (FUNCS[t.v]) throw new Fail({ code: 'syntax', detail: t.v });
            return { k: 'var', name: t.v };
        }
        if (t.t === 'lp') {
            const a = this.expr();
            if (this.take().t !== 'rp') throw new Fail({ code: 'paren' });
            return a;
        }
        if (t.t === 'bar') {
            this.barDepth++;
            let a: Ast;
            try { a = this.expr(); } finally { this.barDepth--; }
            if (this.take().t !== 'bar') throw new Fail({ code: 'paren' });
            return { k: 'call', name: 'abs', args: [a] };
        }
        /* آخر التعبير بدل ما يكون فيه قيمة: ده مش «مفيش دالة»، ده تعبير ناقص.
           قبل كده كانت الصفحة تقول للطالب «اكتب دالة الأول» وهو كاتب. */
        if (t.t === 'end') throw new Fail({ code: 'incomplete' });
        throw new Fail({ code: 'syntax' });
    }

    rest(): string {
        const t = this.peek();
        if (t.t === 'num') return String(t.v);
        if (t.t === 'name') return t.v;
        if (t.t === 'op') return t.v;
        return '';
    }
}

export function parse(src: string): { ok: true; ast: Ast } | { ok: false; err: ExprError } {
    if (!src.trim()) return { ok: false, err: { code: 'empty' } };
    const lx = lex(src);
    if (lx.err || !lx.toks) return { ok: false, err: lx.err || { code: 'syntax' } };
    if (!lx.toks.length) return { ok: false, err: { code: 'empty' } };
    const p = new Parser(lx.toks);
    try {
        const ast = p.expr();
        const after = p.peek();
        if (after.t !== 'end') return { ok: false, err: { code: 'syntax', detail: p.rest() } };
        return { ok: true, ast };
    } catch (e) {
        if (e instanceof Fail) return { ok: false, err: e.err };
        return { ok: false, err: { code: 'syntax' } };
    }
}

/* ---------- evaluation ---------- */

export function evalAst(a: Ast, vals: Record<string, number>, deg = false): number {
    switch (a.k) {
        case 'num': return a.v;
        case 'var': {
            const v = vals[a.name];
            if (typeof v === 'number') return v;
            const c = CONSTS[a.name];
            return c === undefined ? NaN : c;
        }
        case 'neg': return -evalAst(a.a, vals, deg);
        case 'bin': {
            const x = evalAst(a.a, vals, deg);
            const y = evalAst(a.b, vals, deg);
            if (a.op === '+') return x + y;
            if (a.op === '-') return x - y;
            if (a.op === '*') return x * y;
            if (a.op === '/') return x / y;
            if (a.op === '^') return Math.pow(x, y);
            if (a.op === '<') return x < y ? 1 : 0;
            if (a.op === '>') return x > y ? 1 : 0;
            if (a.op === '<=') return x <= y ? 1 : 0;
            if (a.op === '>=') return x >= y ? 1 : 0;
            if (a.op === '==') return x === y ? 1 : 0;
            return x !== y ? 1 : 0;
        }
        case 'call': {
            const fn = FUNCS[a.name];
            if (!fn) return NaN;
            const args = a.args.map((g) => evalAst(g, vals, deg));
            return fn.f(args, deg);
        }
        default: return NaN;
    }
}

/* Names the expression uses that the caller did not allow. Returns the first one. */
function firstUnknown(a: Ast, allowed: string[]): string | null {
    switch (a.k) {
        case 'num': return null;
        case 'var': return allowed.includes(a.name) || a.name in CONSTS ? null : a.name;
        case 'neg': return firstUnknown(a.a, allowed);
        case 'bin': return firstUnknown(a.a, allowed) || firstUnknown(a.b, allowed);
        case 'call': {
            const fn = FUNCS[a.name];
            if (!fn) return a.name;
            if (a.args.length !== fn.n) return a.name;
            for (const g of a.args) { const u = firstUnknown(g, allowed); if (u) return u; }
            return null;
        }
        default: return null;
    }
}

export type Compiled = { ok: true; ast: Ast; fn: (vals: Record<string, number>) => number } | { ok: false; err: ExprError };

export function compile(src: string, vars: string[], opts: { degrees?: boolean } = {}): Compiled {
    const r = parse(src);
    if (!r.ok) return r;
    const bad = firstUnknown(r.ast, vars);
    if (bad) {
        /* A function name with the wrong number of arguments reads better as an arity
           problem than as an unknown name. */
        if (FUNCS[bad]) return { ok: false, err: { code: 'arity', detail: bad } };
        return { ok: false, err: { code: 'name', detail: bad } };
    }
    const deg = !!opts.degrees;
    return { ok: true, ast: r.ast, fn: (vals) => evalAst(r.ast, vals, deg) };
}

/* ---------- numbers ---------- */

export function fmtNum(v: number, d: number): string {
    if (Number.isNaN(v)) return '\u2014';
    if (!Number.isFinite(v)) return v > 0 ? '\u221e' : '-\u221e';
    if (Object.is(v, -0)) v = 0;
    const a = Math.abs(v);
    if (a !== 0 && (a < Math.pow(10, -d) || a >= 1e9)) {
        const e = v.toExponential(Math.min(Math.max(d, 1), 4));
        return e.replace('e+', 'e');
    }
    return v.toFixed(d);
}

/* A grid step that lands on 1, 2 or 5 times a power of ten. */
export function niceStep(span: number, target: number): number {
    const raw = Math.abs(span) / Math.max(1, target);
    if (!Number.isFinite(raw) || raw <= 0) return 1;
    const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const n = raw / mag;
    const step = n < 1.5 ? 1 : n < 3 ? 2 : n < 7 ? 5 : 10;
    return step * mag;
}

/* ---------- helpers used by the pages ---------- */

export function samplePoints(fn: (x: number) => number, x0: number, x1: number, n: number): { x: number; y: number }[] {
    const out: { x: number; y: number }[] = [];
    if (!(x1 > x0) || n < 1) return out;
    for (let i = 0; i <= n; i++) {
        const x = x0 + ((x1 - x0) * i) / n;
        out.push({ x, y: fn(x) });
    }
    return out;
}

/* A vertical window that fits the curve over the visible x range, ignoring the few
   extreme samples near an asymptote. Returns null when there is nothing to fit. */
export function autoY(fn: (x: number) => number, x0: number, x1: number, n = 600): { y0: number; y1: number } | null {
    const ys: number[] = [];
    for (const p of samplePoints(fn, x0, x1, n)) {
        if (Number.isFinite(p.y) && Math.abs(p.y) < 1e9) ys.push(p.y);
    }
    if (ys.length < 2) return null;
    ys.sort((a, b) => a - b);
    const lo = ys[Math.floor(ys.length * 0.02)];
    const hi = ys[Math.min(ys.length - 1, Math.floor(ys.length * 0.98))];
    let a = lo;
    let b = hi;
    if (!(b > a)) { const pad = Math.max(1, Math.abs(a) * 0.2); a -= pad; b += pad; }
    const pad = (b - a) * 0.12;
    return { y0: a - pad, y1: b + pad };
}

/* Sign-change search with a bisection finish. A sign change across a pole (tan) is
   rejected because the value never comes close to zero there. */
export function findRoots(fn: (x: number) => number, x0: number, x1: number, n = 1200, max = 8): number[] {
    const out: number[] = [];
    if (!(x1 > x0)) return out;
    const push = (v: number) => {
        if (out.some((r) => Math.abs(r - v) < 1e-6 * Math.max(1, Math.abs(x1 - x0)))) return;
        if (out.length < max) out.push(v);
    };
    const tol = 1e-9 * Math.max(1, Math.abs(x1 - x0));
    let py = fn(x0);
    if (py === 0) push(x0);
    for (let i = 1; i <= n; i++) {
        const x = x0 + ((x1 - x0) * i) / n;
        const y = fn(x);
        if (y === 0) push(x);
        if (Number.isFinite(py) && Number.isFinite(y) && py !== 0 && y !== 0 && py * y < 0) {
            let a = x0 + ((x1 - x0) * (i - 1)) / n;
            let b = x;
            let fa = py;
            for (let k = 0; k < 80; k++) {
                const m = (a + b) / 2;
                const fm = fn(m);
                if (!Number.isFinite(fm)) break;
                if (Math.abs(fm) < 1e-12) { a = m; b = m; fa = fm; break; }
                if (fa * fm < 0) b = m; else { a = m; fa = fm; }
                if (b - a < tol) break;
            }
            const r = (a + b) / 2;
            const fr = fn(r);
            if (Number.isFinite(fr) && Math.abs(fr) < 1e-4) push(r);
        }
        py = y;
    }
    return out.sort((p, q) => p - q);
}

export type Stats = { n: number; mean: number; sd: number; min: number; max: number; sum: number };

/* Sample standard deviation (n-1), which is what a lab report quotes. */
export function stats(xs: number[]): Stats | null {
    const v = xs.filter((x) => Number.isFinite(x));
    if (!v.length) return null;
    const n = v.length;
    const sum = v.reduce((s, x) => s + x, 0);
    const mean = sum / n;
    const ss = v.reduce((s, x) => s + (x - mean) * (x - mean), 0);
    return { n, sum, mean, sd: n > 1 ? Math.sqrt(ss / (n - 1)) : 0, min: Math.min(...v), max: Math.max(...v) };
}

export type Fit = { m: number; b: number; r2: number; n: number };

/* Least-squares line y = m x + b with the coefficient of determination. */
export function linearFit(pts: { x: number; y: number }[]): Fit | null {
    const p = pts.filter((q) => Number.isFinite(q.x) && Number.isFinite(q.y));
    if (p.length < 2) return null;
    const n = p.length;
    const sx = p.reduce((s, q) => s + q.x, 0);
    const sy = p.reduce((s, q) => s + q.y, 0);
    const mx = sx / n;
    const my = sy / n;
    let sxx = 0;
    let sxy = 0;
    let syy = 0;
    for (const q of p) {
        sxx += (q.x - mx) * (q.x - mx);
        sxy += (q.x - mx) * (q.y - my);
        syy += (q.y - my) * (q.y - my);
    }
    if (sxx === 0) return null;
    const m = sxy / sxx;
    const b = my - m * mx;
    const r2 = syy === 0 ? 1 : (sxy * sxy) / (sxx * syy);
    return { m, b, r2, n };
}

/* ---------- reading the graph ---------- */

export type Interval = { a: number; b: number };
export type RangeInfo = { min: number; max: number; unboundedUp: boolean; unboundedDown: boolean };

export type WindowInfo = {
    domain: Interval[];
    range: RangeInfo | null;
    undefinedCount: number;
    firstUndefined: number | null;
};

/* What the drawing shows: the stretches of the window where the function has a value,
   the smallest and largest value it reaches there, and where it has none. */
export function windowInfo(fn: (x: number) => number, x0: number, x1: number, n = 1200): WindowInfo {
    const empty: WindowInfo = { domain: [], range: null, undefinedCount: 0, firstUndefined: null };
    if (!(x1 > x0) || n < 2) return empty;
    const step = (x1 - x0) / n;
    const domain: Interval[] = [];
    let runStart: number | null = null;
    let runLen = 0;
    let undefinedCount = 0;
    let firstUndefined: number | null = null;
    const vals: number[] = [];
    for (let i = 0; i <= n; i++) vals.push(fn(x0 + step * i));
    let min = Infinity;
    let max = -Infinity;
    let up = false;
    let down = false;
    /* "Runs away" is judged against the middle size of the function in the window, so a
       pole counts even when the samples near it only reach a few hundred, while a
       genuinely bounded curve that happens to be large does not. */
    const mags = vals.filter((y) => Number.isFinite(y)).map((y) => Math.abs(y)).sort((a, b) => a - b);
    const median = mags.length ? mags[Math.floor(mags.length / 2)] : 0;
    const big = Math.max(50, median * 50);
    for (let i = 0; i <= n; i++) {
        const x = x0 + step * i;
        const y = vals[i];
        const ok = Number.isFinite(y);
        if (ok) {
            if (runStart === null) { runStart = x; runLen = 0; }
            runLen++;
            if (Math.abs(y) > big) { if (y > 0) up = true; else down = true; }
            else { if (y < min) min = y; if (y > max) max = y; }
        } else {
            undefinedCount++;
            if (firstUndefined === null) firstUndefined = x;
            if (runStart !== null && runLen >= 2) domain.push({ a: runStart, b: x - step });
            runStart = null;
            runLen = 0;
        }
    }
    if (runStart !== null && runLen >= 2) domain.push({ a: runStart, b: x1 });
    const range = min <= max ? { min, max, unboundedUp: up, unboundedDown: down } : null;
    return { domain, range, undefinedCount, firstUndefined };
}

const absAt = (fn: (x: number) => number, x: number): number => {
    const y = fn(x);
    return Number.isFinite(y) ? Math.abs(y) : Infinity;
};

/* Vertical asymptotes: places where the size of the function runs away, either inside
   the window (a pole with a sign change, or a spike like 1/x²) or at the edge of the
   domain (ln x at 0). "Large" is measured against the middle size of the function in
   the window, so a slowly blowing up logarithm counts and a merely big number does not. */
export function verticalAsymptotes(fn: (x: number) => number, x0: number, x1: number, n = 2000, max = 6): number[] {
    const out: number[] = [];
    if (!(x1 > x0) || n < 8) return out;
    const step = (x1 - x0) / n;
    const xs: number[] = [];
    const ys: number[] = [];
    const ok: boolean[] = [];
    for (let i = 0; i <= n; i++) {
        const x = x0 + step * i;
        const y = fn(x);
        xs.push(x);
        ys.push(y);
        ok.push(Number.isFinite(y));
    }
    const mags = ys.filter((_, i) => ok[i]).map((y) => Math.abs(y)).sort((a, b) => a - b);
    if (!mags.length) return out;
    const median = mags[Math.floor(mags.length / 2)] || mags[mags.length - 1];
    const big = Math.max(5, median * 8);

    const push = (v: number) => {
        if (!Number.isFinite(v) || v <= x0 || v >= x1) return;
        if (out.some((q) => Math.abs(q - v) < 1e-3 * Math.max(1, Math.abs(x1 - x0)))) return;
        if (out.length < max) out.push(v);
    };

    /* A point where the size keeps climbing as we walk towards it. */
    const growing = (i: number, j: number): boolean => {
        if (!ok[i] || !ok[j]) return false;
        return Math.abs(ys[j]) > Math.abs(ys[i]) * 1.05;
    };

    for (let i = 1; i <= n; i++) {
        const a = ys[i - 1];
        const b = ys[i];
        /* 1. sign change between two large values: a pole between the two samples */
        if (ok[i - 1] && ok[i] && a * b < 0 && Math.min(Math.abs(a), Math.abs(b)) > big) {
            let lo = xs[i - 1];
            let hi = xs[i];
            for (let k = 0; k < 70; k++) {
                const m1 = lo + (hi - lo) / 3;
                const m2 = hi - (hi - lo) / 3;
                if (absAt(fn, m1) < absAt(fn, m2)) lo = m1; else hi = m2;
            }
            push((lo + hi) / 2);
            continue;
        }
        /* 2. a spike inside the window: this sample is the largest of its neighbours */
        if (ok[i] && Math.abs(b) > big && i < n && i > 0) {
            const prev = Math.abs(a);
            const next = Math.abs(ys[i + 1]);
            if (Math.abs(b) >= prev && Math.abs(b) >= next && (prev > big * 0.3 || next > big * 0.3)) {
                let lo = xs[i - 1];
                let hi = xs[i + 1];
                for (let k = 0; k < 70; k++) {
                    const m1 = lo + (hi - lo) / 3;
                    const m2 = hi - (hi - lo) / 3;
                    if (absAt(fn, m1) < absAt(fn, m2)) lo = m1; else hi = m2;
                }
                push((lo + hi) / 2);
                continue;
            }
        }
        /* 3. an undefined point with large values of opposite sign on either side */
        if (!ok[i] && i > 0 && i < n && ok[i - 1] && ok[i + 1] && ys[i - 1] * ys[i + 1] < 0
            && Math.min(Math.abs(ys[i - 1]), Math.abs(ys[i + 1])) > big * 0.5) {
            let lo = xs[i - 1];
            let hi = xs[i + 1];
            for (let k = 0; k < 70; k++) {
                const m1 = lo + (hi - lo) / 3;
                const m2 = hi - (hi - lo) / 3;
                if (absAt(fn, m1) < absAt(fn, m2)) lo = m1; else hi = m2;
            }
            push((lo + hi) / 2);
            continue;
        }
        /* 4. the edge of the domain, where the size keeps climbing towards the edge
              (ln x at 0) and not merely ends at a value (sqrt x at 0) */
        const edge = (!ok[i - 1] && ok[i]) ? i : (ok[i - 1] && !ok[i] ? i - 1 : -1);
        if (edge >= 0 && Math.abs(ys[edge]) > 1) {
            const dir = edge === i ? 1 : -1;
            const far = edge + dir * 4;
            if (far >= 0 && far <= n && ok[far] && growing(far, edge) && Math.abs(ys[edge]) > Math.abs(ys[far]) * 1.35) {
                push(xs[edge === i ? i - 1 : i]);
            }
        }
    }
    return out.sort((p, q) => p - q);
}

export type LimitInfo = { kind: 'finite' | 'posinf' | 'neginf' | 'none'; value?: number; defined: boolean };

/* End behaviour: what the function settles on, or how it runs away, as x → ±∞.
   Read at 10, 100, … 100000000 so it stays a numeric estimate, and the page says so. */
export function endBehavior(fn: (x: number) => number, dir: 1 | -1): LimitInfo {
    const vals: number[] = [];
    for (let k = 1; k <= 8; k++) {
        const y = fn(dir * Math.pow(10, k));
        if (!Number.isFinite(y)) {
            /* Running past the largest number a double can hold is a limit of ±∞,
               as long as the function was already large just before. */
            if (vals.length && Math.abs(vals[vals.length - 1]) > 1e3 && !Number.isNaN(y)) {
                return { kind: y > 0 ? 'posinf' : 'neginf', defined: true };
            }
            break;
        }
        vals.push(y);
    }
    if (vals.length < 3) return { kind: 'none', defined: vals.length > 0 };
    const last = vals[vals.length - 1];
    const prev = vals[vals.length - 2];
    if (Math.abs(last) > 1e6 && Math.abs(last) > Math.abs(prev) * 1.2) {
        return { kind: last > 0 ? 'posinf' : 'neginf', defined: true };
    }
    const diffs: number[] = [];
    for (let i = 1; i < vals.length; i++) diffs.push(Math.abs(vals[i] - vals[i - 1]));
    const tail = diffs.slice(-3);
    const settled = tail[tail.length - 1] <= 1e-6 * Math.max(1, Math.abs(last)) && tail[0] <= Math.max(1e-4, tail[tail.length - 1] * 50);
    if (settled) return { kind: 'finite', value: last, defined: true };
    /* A sequence that keeps climbing (or falling) at 10, 100, … without settling is a
       limit of ±∞, which covers sqrt(x) and ln(x), whose values are still small at 10^8. */
    const inc = vals.every((v, i) => i === 0 || v > vals[i - 1]);
    const dec = vals.every((v, i) => i === 0 || v < vals[i - 1]);
    const tailDiff = diffs[diffs.length - 1];
    if ((inc || dec) && Math.abs(last) > Math.abs(vals[0]) * 2 && tailDiff > 1e-6 * Math.max(1, Math.abs(last))) {
        return { kind: last > 0 ? 'posinf' : 'neginf', defined: true };
    }
    return { kind: 'none', defined: true };
}

/* Which branch of an if(...) chain is active at this point, so a piecewise drawing is
   never joined across a branch change. 0 means the function has no if() in it. */
export function piecewiseBranch(ast: Ast, vals: Record<string, number>, deg = false): number {
    let a = ast;
    let sig = 0;
    for (let depth = 0; depth < 6; depth++) {
        if (a.k !== 'call' || a.name !== 'if' || a.args.length !== 3) break;
        const c = evalAst(a.args[0], vals, deg);
        const idx = c ? 0 : 1;
        sig = sig * 3 + (idx + 1);
        a = a.args[idx + 1];
    }
    return sig;
}
