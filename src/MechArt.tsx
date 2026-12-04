import React from 'react';

/* رسومات SVG أصلية للعارض — واحدة لكل خطوة، بتتغيّر مع الخطوة.
   مرسومة بكود (مفيش أي صورة أو ملف خارجي، فمفيش تراخيص)، ومبنية على نفس ترتيب الخطوات
   اللي جاي من المصادر الرسمية. الرسم تبسيطي تعليمي مش رسم تشريحي دقيق. */

const INK = '#0c3a34';
const DIM = '#dfe7e1';
const HOT = '#0c3a34';
const ACCENT = '#b3413f';
const COLD = '#2b4c6f';

type P = { step: number };

function Svg({ children, label, vb }: { children: React.ReactNode; label: string; vb: string }) {
    return <svg viewBox={vb} role="img" aria-label={label} className="azu-art">
        <title>{label}</title>
        {children}
    </svg>;
}

/* ---------- الهضم ---------- */
function Digestion({ step }: P) {
    const organ = ['mouth', 'eso', 'stomach', 'si', 'acc', 'li', 'rectum'][step] || 'mouth';
    const on = (k: string) => (organ === k ? HOT : DIM);
    const dot: [number, number] = ([[170, 26], [170, 58], [152, 86], [150, 118], [205, 100], [122, 140], [170, 165]][step] || [170, 26]) as [number, number];
    return <Svg vb="86 4 172 180" label="مسار الطعام في الجهاز الهضمي">
        {/* الجسم */}
        <path d="M120 12 q50 -8 100 0 l0 168 q-50 8 -100 0 z" fill="#fbf8f0" stroke="#e6dfcc" />
        {/* الفم */}
        <ellipse cx="170" cy="22" rx="16" ry="9" fill={on('mouth')} />
        {/* المريء */}
        <rect x="164" y="32" width="12" height="34" rx="6" fill={on('eso')} />
        {/* المعدة */}
        <path d="M164 66 q-30 6 -26 30 q4 20 26 20 q22 0 24 -22 q2 -22 -24 -28 z" fill={on('stomach')} />
        {/* الأمعاء الدقيقة */}
        <path d="M120 128 q10 -14 22 0 q10 14 22 0 q10 -14 22 0 q10 14 22 0 q10 -14 22 0" fill="none" stroke={on('si')} strokeWidth="9" strokeLinecap="round" />
        {/* الكبد والبنكرياس */}
        <path d="M196 92 q34 -6 40 10 q-18 12 -40 4 z" fill={on('acc')} />
        {/* الأمعاء الغليظة */}
        <path d="M126 118 q-14 34 8 42 l64 0 q22 -8 8 -42" fill="none" stroke={on('li')} strokeWidth="9" strokeLinecap="round" />
        {/* المستقيم */}
        <rect x="164" y="158" width="12" height="16" rx="6" fill={on('rectum')} />
        <circle cx={dot[0]} cy={dot[1]} r="6" fill={ACCENT} className="azu-art-dot" />
    </Svg>;
}

/* ---------- القلب ---------- */
function Heart({ step }: P) {
    const on = (k: number) => (step === k ? HOT : DIM);
    const lowO2 = step < 2;
    return <Svg vb="18 34 304 152" label="دوران الدم في القلب">
        {/* الرئتين */}
        <ellipse cx="52" cy="95" rx="26" ry="38" fill="#eef2ee" stroke="#cfe0d5" />
        <ellipse cx="288" cy="95" rx="26" ry="38" fill="#eef2ee" stroke="#cfe0d5" />
        {/* الحاجز */}
        <rect x="168" y="46" width="4" height="98" fill="#e6dfcc" />
        {/* الأذينان */}
        <rect x="120" y="46" width="44" height="36" rx="10" fill={on(0)} />
        <rect x="176" y="46" width="44" height="36" rx="10" fill={on(2)} />
        {/* البطينان */}
        <rect x="118" y="88" width="48" height="56" rx="12" fill={on(1)} />
        <rect x="174" y="88" width="48" height="56" rx="12" fill={on(3)} />
        {/* الصمامات */}
        <circle cx="142" cy="86" r="4" fill={step === 4 ? ACCENT : '#9fb8ab'} />
        <circle cx="198" cy="86" r="4" fill={step === 4 ? ACCENT : '#9fb8ab'} />
        <circle cx="142" cy="46" r="4" fill={step === 4 ? ACCENT : '#9fb8ab'} />
        <circle cx="198" cy="46" r="4" fill={step === 4 ? ACCENT : '#9fb8ab'} />
        {/* المسار: الجسم ← الأذين الأيمن ← البطين الأيمن ← الرئتين ← الأذين الأيسر ← البطين الأيسر ← الجسم */}
        <path d="M60 150 q60 24 84 0" fill="none" stroke={COLD} strokeWidth="3" strokeDasharray="6 5" className="azu-art-flow" />
        <path d="M118 100 q-30 4 -34 -18" fill="none" stroke={COLD} strokeWidth="3" strokeDasharray="6 5" className="azu-art-flow" />
        <path d="M164 60 q20 -22 60 -6" fill="none" stroke={COLD} strokeWidth="3" strokeDasharray="6 5" className="azu-art-flow" />
        <path d="M254 54 q22 10 4 34" fill="none" stroke={ACCENT} strokeWidth="3" strokeDasharray="6 5" className="azu-art-flow" />
        <path d="M220 60 q-16 14 -16 26" fill="none" stroke={ACCENT} strokeWidth="3" strokeDasharray="6 5" className="azu-art-flow" />
        <path d="M222 140 q40 -6 44 -40" fill="none" stroke={ACCENT} strokeWidth="3" strokeDasharray="6 5" className="azu-art-flow" />
        <text x="150" y="176" textAnchor="middle" fontSize="11" fill="#5b6779">{lowO2 ? 'دم قليل الأكسجين (أزرق)' : 'دم مؤكسج (أحمر)'}</text>
    </Svg>;
}

/* ---------- التنفس ---------- */
function Breathing({ step }: P) {
    const on = (k: number) => (step === k ? HOT : DIM);
    return <Svg vb="80 4 182 182" label="الممرات الهوائية وتبادل الغازات">
        {/* الأنف والفم */}
        <path d="M162 16 q8 -8 16 0 l0 8 l-16 0 z" fill={on(0)} />
        {/* القصبة الهوائية */}
        <rect x="165" y="26" width="10" height="34" rx="5" fill={on(1)} />
        {/* الشعب */}
        <path d="M170 60 q-26 10 -34 34" fill="none" stroke={on(2)} strokeWidth="8" strokeLinecap="round" />
        <path d="M170 60 q26 10 34 34" fill="none" stroke={on(2)} strokeWidth="8" strokeLinecap="round" />
        {/* الشعيبات والحويصلات */}
        <g fill={on(3)}>
            <circle cx="120" cy="112" r="11" /><circle cx="100" cy="128" r="9" /><circle cx="136" cy="132" r="9" />
            <circle cx="220" cy="112" r="11" /><circle cx="240" cy="128" r="9" /><circle cx="204" cy="132" r="9" />
        </g>
        {/* الشعيرات الدموية */}
        <path d="M84 118 q40 26 78 12" fill="none" stroke="#c9b8b6" strokeWidth="6" strokeLinecap="round" />
        <path d="M256 118 q-40 26 -78 12" fill="none" stroke="#c9b8b6" strokeWidth="6" strokeLinecap="round" />
        {step === 4 && <>
            <circle cx="112" cy="120" r="4" fill={ACCENT} className="azu-art-dot" />
            <circle cx="128" cy="126" r="4" fill={ACCENT} className="azu-art-dot" />
            <circle cx="212" cy="120" r="4" fill={COLD} className="azu-art-dot" />
            <circle cx="228" cy="126" r="4" fill={COLD} className="azu-art-dot" />
        </>}
        {step === 5 && <>
            <path d="M170 50 q-14 -20 -6 -30" fill="none" stroke={ACCENT} strokeWidth="3" strokeDasharray="5 4" className="azu-art-flow" />
            <text x="170" y="176" textAnchor="middle" fontSize="11" fill="#5b6779">الهوا الخارج فيه ثاني أكسيد الكربون</text>
        </>}
    </Svg>;
}

/* ---------- الكلى ---------- */
function Kidney({ step }: P) {
    const on = (k: number) => (step === k ? HOT : DIM);
    return <Svg vb="20 8 202 182" label="تنقية الدم في الكلية">
        {/* الكلية */}
        <path d="M150 26 q60 -14 60 52 q0 66 -60 52 q-30 -6 -30 -30 q0 -16 14 -22 q-14 -6 -14 -22 q0 -24 30 -30 z"
            fill="#f4efe4" stroke="#e0d6bd" />
        {/* الشريان الكلوي */}
        <path d="M30 80 q40 0 70 10" fill="none" stroke={step === 0 ? ACCENT : '#c9b8b6'} strokeWidth="6" strokeLinecap="round" />
        {/* الكبيبة */}
        <circle cx="150" cy="70" r="14" fill={on(1)} />
        {/* الأنبوبة */}
        <path d="M150 84 q-30 20 -4 34 q30 16 2 34" fill="none" stroke={on(2)} strokeWidth="8" strokeLinecap="round" />
        {/* الحالب */}
        <path d="M148 152 q4 22 22 24" fill="none" stroke={on(4)} strokeWidth="6" strokeLinecap="round" />
        {/* المثانة */}
        <ellipse cx="196" cy="172" rx="18" ry="12" fill={on(4)} />
        {step === 3 && <circle cx="150" cy="140" r="5" fill={ACCENT} className="azu-art-dot" />}
        {step === 2 && <circle cx="128" cy="104" r="4" fill={COLD} className="azu-art-dot" />}
        <text x="60" y="150" fontSize="11" fill="#5b6779">دم داخل</text>
    </Svg>;
}

export function MechArt({ id, step }: { id: string; step: number }) {
    if (id === 'digestion') return <Digestion step={step} />;
    if (id === 'heart') return <Heart step={step} />;
    if (id === 'breathing') return <Breathing step={step} />;
    if (id === 'kidney') return <Kidney step={step} />;
    return null;
}
