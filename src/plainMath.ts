/* The model sometimes answers in LaTeX. Students should read plain text, so the
   answer is cleaned at render time only: no Worker change, no data change.
   Handles the commands that actually turn up in physics and maths answers. */

const MATH_WORDS: Record<string, string> = {
    times: '×', cdot: '·', div: '÷', pm: '±', mp: '∓', ast: '*',
    le: '≤', leq: '≤', ge: '≥', geq: '≥', ne: '≠', neq: '≠', approx: '≈', equiv: '≡',
    rightarrow: '→', to: '→', Rightarrow: '⇒', leftarrow: '←', leftrightarrow: '↔',
    infty: '∞', partial: '∂', nabla: '∇', sum: 'Σ', int: '∫', propto: '∝',
    alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', Delta: 'Δ', epsilon: 'ε', zeta: 'ζ',
    eta: 'η', theta: 'θ', Theta: 'Θ', kappa: 'κ', lambda: 'λ', Lambda: 'Λ', mu: 'μ',
    nu: 'ν', xi: 'ξ', pi: 'π', Pi: 'Π', rho: 'ρ', sigma: 'σ', Sigma: 'Σ', tau: 'τ',
    phi: 'φ', Phi: 'Φ', chi: 'χ', psi: 'ψ', omega: 'ω', Omega: 'Ω',
    degree: '°', circ: '°', percent: '%',
    left: '', right: '', big: '', Big: '', quad: ' ', qquad: ' ',
};

export function plainMath(input: string): string {
    let out = String(input || '');
    /* 1. drop the maths delimiters, keep what is inside them */
    out = out.replace(/\\[()[\]]/g, '').replace(/\$\$/g, '').replace(/\$/g, '');
    /* 2. structures first, so \frac does not turn into the word "frac" */
    for (let i = 0; i < 4; i++) {
        out = out.replace(/\\[dt]?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, (_m, a: string, b: string) =>
            (/^[\w.]+$/.test(a) && /^[\w.]+$/.test(b) ? `${a}/${b}` : `(${a})/(${b})`));
        out = out.replace(/\\sqrt\s*\{([^{}]*)\}/g, '√($1)');
        out = out.replace(/\\[dt]?ext\s*\{([^{}]*)\}/g, '$1');
        out = out.replace(/\\math(?:rm|bf|it|sf|tt)\s*\{([^{}]*)\}/g, '$1');
    }
    /* 3. every remaining command: known ones become symbols, unknown ones lose the backslash */
    out = out.replace(/\\([A-Za-z]+)/g, (_m, w: string) => (w in MATH_WORDS ? MATH_WORDS[w] : w));
    out = out.replace(/\\([,;:! ])/g, ' ');
    /* 4. braces and scripts */
    out = out.replace(/\^\{([^{}]*)\}/g, '^$1').replace(/_\{([^{}]*)\}/g, '$1');
    out = out.replace(/[{}]/g, '');
    /* 5. leftovers */
    out = out.replace(/\\/g, '').replace(/[ \t]{2,}/g, ' ').trim();
    return out;
}
