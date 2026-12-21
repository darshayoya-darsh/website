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
    return <Svg vb="86 4 172 180" label="The path of food through the digestive tract">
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
    return <Svg vb="18 34 304 152" label="Blood flow through the heart">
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
        <text x="150" y="176" textAnchor="middle" fontSize="11" fill="#5b6779">{lowO2 ? 'Oxygen-poor blood (blue)' : 'Oxygenated blood (red)'}</text>
    </Svg>;
}

/* ---------- التنفس ---------- */
function Breathing({ step }: P) {
    const on = (k: number) => (step === k ? HOT : DIM);
    return <Svg vb="80 4 182 182" label="Airways and gas exchange">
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
            <text x="170" y="176" textAnchor="middle" fontSize="11" fill="#5b6779">Air out, carrying carbon dioxide</text>
        </>}
    </Svg>;
}

/* ---------- الكلى ---------- */
function Kidney({ step }: P) {
    const on = (k: number) => (step === k ? HOT : DIM);
    return <Svg vb="20 8 202 182" label="Cleaning the blood in the kidney">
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
        <text x="60" y="150" fontSize="11" fill="#5b6779">Blood in</text>
    </Svg>;
}


/* ---------- الانشطار النووي ---------- */
function Fission({ step }: P) {
    const on = (k: number) => (step === k ? HOT : DIM);
    return <Svg vb="10 6 320 178" label="Nuclear fission and turning heat into electricity">
        {/* قلب المفاعل */}
        <rect x="16" y="34" width="150" height="120" rx="10" fill="#f7f4ea" stroke="#e0d6bd" />
        <text x="91" y="26" textAnchor="middle" fontSize="11" fill="#5b6779">Reactor core</text>
        {/* نواة اليورانيوم */}
        <circle cx="70" cy="86" r="15" fill={on(0)} />
        {step === 0 && <circle cx="34" cy="86" r="5" fill={ACCENT} className="azu-art-dot" />}
        {step >= 1 && <>
            <circle cx="58" cy="72" r="9" fill={step >= 2 ? '#9fb8ab' : ACCENT} />
            <circle cx="84" cy="100" r="9" fill={step >= 2 ? '#9fb8ab' : ACCENT} />
            <circle cx="96" cy="62" r="4" fill={COLD} className="azu-art-dot" />
            <circle cx="44" cy="108" r="4" fill={COLD} className="azu-art-dot" />
            <circle cx="70" cy="120" r="4" fill={COLD} className="azu-art-dot" />
        </>}
        {step === 2 && <>
            <circle cx="120" cy="52" r="10" fill={DIM} /><circle cx="126" cy="112" r="10" fill={DIM} />
        </>}
        {step === 3 && <>
            <path d="M176 70 q10 -12 0 -24 M186 82 q12 -14 0 -28 M196 70 q10 -12 0 -24" fill="none" stroke={ACCENT} strokeWidth="3" className="azu-art-flow" />
            <text x="200" y="120" textAnchor="middle" fontSize="11" fill="#5b6779">Heat</text>
        </>}
        {/* التوربينة والمولد */}
        <circle cx="262" cy="72" r="20" fill={step === 4 ? HOT : DIM} />
        <path d="M262 52 v40 M242 72 h40" stroke="#fff" strokeWidth="3" />
        <rect x="238" y="106" width="48" height="26" rx="6" fill={step === 4 ? '#9fb8ab' : DIM} />
        <text x="262" y="152" textAnchor="middle" fontSize="11" fill="#5b6779">Turbine + generator</text>
        {step === 4 && <path d="M170 86 q30 -10 56 -6" fill="none" stroke={ACCENT} strokeWidth="3" strokeDasharray="6 4" className="azu-art-flow" />}
        <path d="M292 119 h22 M292 128 h22" stroke={step === 4 ? ACCENT : DIM} strokeWidth="3" />
    </Svg>;
}

/* ---------- التحليل الكهربي ---------- */
function Electrolysis({ step }: P) {
    const on = (k: number) => (step === k ? HOT : DIM);
    return <Svg vb="28 6 294 196" label="Electrolysis of water">
        {/* البطارية والأسلاك */}
        <rect x="140" y="16" width="60" height="20" rx="4" fill={step === 0 ? HOT : DIM} />
        <path d="M140 26 H96 V70" fill="none" stroke={step === 0 ? ACCENT : '#c9b8b6'} strokeWidth="3" />
        <path d="M200 26 H244 V70" fill="none" stroke={step === 0 ? COLD : '#c9b8b6'} strokeWidth="3" />
        <text x="170" y="52" textAnchor="middle" fontSize="10" fill="#5b6779">Direct current</text>
        {/* الخلية والماء */}
        <rect x="56" y="66" width="228" height="104" rx="8" fill="#eaf1f4" stroke="#cfe0e6" />
        <line x1="170" y1="66" x2="170" y2="170" stroke="#9fb8ab" strokeWidth="2" strokeDasharray="5 5" />
        {/* الأقطاب */}
        <rect x="90" y="70" width="10" height="80" rx="4" fill={on(1)} />
        <rect x="240" y="70" width="10" height="80" rx="4" fill={on(3)} />
        <text x="95" y="184" textAnchor="middle" fontSize="10" fill="#5b6779">Anode</text>
        <text x="245" y="184" textAnchor="middle" fontSize="10" fill="#5b6779">Cathode</text>
        {step === 1 && <>
            <circle cx="118" cy="100" r="4" fill={ACCENT} className="azu-art-dot" />
            <circle cx="130" cy="120" r="4" fill={ACCENT} className="azu-art-dot" />
            <circle cx="122" cy="140" r="4" fill={COLD} className="azu-art-dot" />
        </>}
        {step === 2 && <>
            <path d="M120 96 q26 8 44 6" fill="none" stroke={COLD} strokeWidth="2" strokeDasharray="5 4" className="azu-art-flow" />
            <path d="M100 60 q0 -14 40 -12" fill="none" stroke={ACCENT} strokeWidth="2" strokeDasharray="5 4" className="azu-art-flow" />
        </>}
        {step >= 3 && <>
            <circle cx="222" cy="104" r="4" fill={ACCENT} className="azu-art-dot" />
            <circle cx="232" cy="126" r="4" fill={ACCENT} className="azu-art-dot" />
        </>}
        {step === 4 && <>
            <circle cx="126" cy="92" r="6" fill="#9fb8ab" /><circle cx="214" cy="92" r="6" fill="#9fb8ab" />
            <text x="126" y="80" textAnchor="middle" fontSize="10" fill="#5b6779">Oxygen</text>
            <text x="214" y="80" textAnchor="middle" fontSize="10" fill="#5b6779">Hydrogen</text>
        </>}
    </Svg>;
}

/* ---------- الحث الكهرومغناطيسي ---------- */
function Induction({ step }: P) {
    const on = (k: number) => (step === k ? HOT : DIM);
    const coil = (cx: number, color: string, key: string) => <g key={key}>
        {[0, 1, 2, 3, 4].map((k) => <ellipse key={k} cx={cx + k * 11} cy={92} rx="7" ry="30" fill="none" stroke={color} strokeWidth="4" />)}
    </g>;
    return <Svg vb="28 6 294 196" label="Electromagnetic induction: magnet and coil">
        {/* المغناطيس وخطوط المجال (مش في خطوة المحول) */}
        {step <= 4 && <>
            <rect x="46" y="74" width="34" height="36" rx="4" fill={step <= 1 ? ACCENT : '#d9c9c8'} />
            <rect x="80" y="74" width="34" height="36" rx="4" fill={step <= 1 ? COLD : '#c7d1dc'} />
            <text x="63" y="97" textAnchor="middle" fontSize="12" fill="#fff">N</text>
            <text x="97" y="97" textAnchor="middle" fontSize="12" fill="#fff">S</text>
            {[74, 92, 110].map((y) => <line key={y} x1="116" y1={y} x2="168" y2={y} stroke={step <= 1 ? ACCENT : DIM} strokeWidth="2" strokeDasharray="6 5" />)}
            {coil(168, step >= 2 ? HOT : DIM, 'c1')}
        </>}
        {/* حركة المغناطيس */}
        {step === 0 && <>
            <path d="M60 132 H136" fill="none" stroke={ACCENT} strokeWidth="2.5" markerEnd="url(#arw)" />
            <text x="98" y="150" textAnchor="middle" fontSize="10" fill="#5b6779">Magnet movement</text>
        </>}
        <defs><marker id="arw" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6 z" fill={ACCENT} /></marker></defs>
        {/* اتجاه التيار */}
        {(step === 2 || step === 3) && <>
            <path d="M186 58 q14 -12 28 0" fill="none" stroke={ACCENT} strokeWidth="2.5" markerEnd="url(#arw)" />
            <text x="228" y="62" fontSize="10" fill="#5b6779">{step === 2 ? 'Induced current' : 'Opposes the change'}</text>
        </>}
        {/* الدوران */}
        {step === 4 && <>
            <path d="M176 34 a22 10 0 1 1 44 0" fill="none" stroke={COLD} strokeWidth="2.5" markerEnd="url(#arw)" />
            <text x="240" y="40" fontSize="10" fill="#5b6779">Coil turning</text>
        </>}
        {/* المحول */}
        {step === 5 && <>
            <rect x="138" y="58" width="132" height="68" rx="4" fill="#eef2ee" stroke="#cdd8d0" />
            {coil(146, '#7f8f86', 'c1p')}
            {coil(212, HOT, 'c1s')}
            <text x="172" y="142" textAnchor="middle" fontSize="10" fill="#5b6779">Primary</text>
            <text x="238" y="142" textAnchor="middle" fontSize="10" fill="#5b6779">Secondary</text>
        </>}
    </Svg>;
}

/* ---------- دورة الصخور ---------- */
function RockCycle({ step }: P) {
    const on = (k: number) => (step === k ? HOT : DIM);
    const arw = step === 5 ? ACCENT : '#c9b8b6';
    return <Svg vb="30 8 290 190" label="The rock cycle: magma, igneous, sedimentary and metamorphic rock">
        {/* السماء والأرض */}
        <rect x="34" y="26" width="282" height="50" fill="#f2f6f4" />
        <rect x="34" y="76" width="282" height="116" fill="#efe7d6" />
        <line x1="34" y1="76" x2="316" y2="76" stroke="#cbbfa6" strokeWidth="2" />
        {/* البركان (ناري سطحي) */}
        <path d="M56 76 L100 38 L144 76 z" fill={on(1)} stroke={step === 1 ? ACCENT : '#d9d2c2'} strokeWidth="1.5" />
        <path d="M92 76 L100 60 L108 76 z" fill={step === 1 ? ACCENT : '#c9c1b0'} />
        {/* طبقات رسوبية */}
        {[88, 101, 114].map((y) => <rect key={y} x="210" y={y} width="88" height="11" fill={on(3)} stroke={step === 3 ? ACCENT : '#ddd6c6'} />)}
        {/* صخر متحول */}
        <rect x="210" y="130" width="88" height="16" fill={on(4)} stroke={step === 4 ? ACCENT : '#ddd6c6'} />
        {step === 4 && <path d="M212 145 L296 131" stroke={ACCENT} strokeWidth="1" strokeDasharray="3 3" />}
        {/* صخر ناري جوفي */}
        <ellipse cx="164" cy="150" rx="28" ry="15" fill={on(1)} stroke={step === 1 ? ACCENT : '#d9d2c2'} />
        {/* حجرة الصهارة */}
        <ellipse cx="94" cy="158" rx="40" ry="18" fill={on(0)} stroke={step === 0 ? ACCENT : '#d9d2c2'} strokeWidth="1.5" />
        {step === 0 && <path d="M118 138 V112" stroke={ACCENT} strokeWidth="2.5" markerEnd="url(#arw2)" />}
        {/* تجوية وتعرية */}
        {(step === 2 || step === 5) && [150, 166, 182].map((x) => <circle key={x} cx={x} cy={68} r="3" fill={ACCENT} className="azu-art-dot" />)}
        {step === 2 && <path d="M150 62 q16 -12 32 0" fill="none" stroke={ACCENT} strokeWidth="2" strokeDasharray="4 4" />}
        {/* رجوع للصهر */}
        {step === 5 && <path d="M252 148 C 216 178, 160 182, 126 168" fill="none" stroke={arw} strokeWidth="2.5" markerEnd="url(#arw2)" />}
        <defs><marker id="arw2" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6 z" fill={step === 5 ? ACCENT : '#c9b8b6'} /></marker></defs>
        {/* لافتات */}
        <text x="100" y="20" textAnchor="middle" fontSize="9" fill="#5b6779">Earth surface</text>
        <text x="254" y="84" textAnchor="middle" fontSize="9" fill="#5b6779">Sediment</text>
        <text x="164" y="130" textAnchor="middle" fontSize="9" fill="#5b6779">Intrusive igneous</text>
        <text x="94" y="134" textAnchor="middle" fontSize="9" fill="#5b6779">Magma</text>
    </Svg>;
}

export function MechArt({ id, step }: { id: string; step: number }) {
    if (id === 'digestion') return <Digestion step={step} />;
    if (id === 'heart') return <Heart step={step} />;
    if (id === 'breathing') return <Breathing step={step} />;
    if (id === 'kidney') return <Kidney step={step} />;
    if (id === 'fission') return <Fission step={step} />;
    if (id === 'electrolysis') return <Electrolysis step={step} />;
    if (id === 'induction') return <Induction step={step} />;
    if (id === 'rockcycle') return <RockCycle step={step} />;
    return null;
}
