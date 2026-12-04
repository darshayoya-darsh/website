import React from 'react';

/* عارض الخطوات: آليات الأجهزة خطوة بخطوة (بدون صور خارجية، فمفيش أي ترخيص صور هنا).
   المحتوى مبني على صفحات رسمية أمريكية (NIDDK / NHLBI) ومكتوب بالعربي ببساطة.
   الصياغة العربية دي محتاجة مراجعة متخصص، والمصدر مكتوب تحت كل آلية. */

type Stage = { t: string; d: string; extra?: string };
type Mech = { id: string; ar: string; en: string; stages: Stage[]; src: { label: string; url: string } };

const MECHS: Mech[] = [
    {
        id: 'digestion',
        ar: 'انتقال الطعام والهضم',
        en: 'Digestion',
        src: { label: 'NIDDK — Your Digestive System & How it Works', url: 'https://www.niddk.nih.gov/health-information/digestive-diseases/digestive-system-how-it-works' },
        stages: [
            { t: 'الفم', d: 'المضغ بيقطّع الطعام، واللعاب بيتخلط بيه وبيبدأ تكسير النشويات.', extra: 'إفراز: لعاب · بيتكسر: النشويات' },
            { t: 'المريء', d: 'أنبوبة عضلية بتنقل الطعام للمعدة بحركة دودية (انقباضات متتابعة).', extra: 'حركة: دودية · إفراز: مفيش' },
            { t: 'المعدة', d: 'العضلة العليا بترتخي عشان الطعام يدخل، والعضلات السفلى بتخلط الطعام مع العصارة.', extra: 'إفراز: حمض المعدة وإنزيمات · بيتكسر: البروتينات' },
            { t: 'الأمعاء الدقيقة', d: 'أطول جزء، وفيه بيتم معظم الهضم والامتصاص للعناصر الغذائية.', extra: 'حركة: دودية · إفراز: عصارة الأمعاء · بيتكسر: النشويات والبروتينات والدهون' },
            { t: 'الكبد والبنكرياس والمرارة', d: 'أعضاء مساعدة مالهاش حركة، لكن بتضيف عصارات للهضم.', extra: 'البنكرياس: عصارة بنكرياسية (كربوهيدرات ودهون وبروتينات) · الكبد: صفراء (دهون)' },
            { t: 'الأمعاء الغليظة', d: 'بتمتص الماء، والبكتيريا فيها بتكمل تكسير باقي الطعام، والفضلات بتتحول لبراز.', extra: 'حركة: دودية · بيتكسر: بكتيريا الأمعاء' },
            { t: 'المستقيم والشرج', d: 'تخزين الفضلات وخروجها من الجسم.', extra: '' },
        ],
    },
    {
        id: 'heart',
        ar: 'دوران الدم في القلب',
        en: 'Blood flow through the heart',
        src: { label: 'NHLBI — Heart anatomy', url: 'https://www.nhlbi.nih.gov/health/heart/anatomy' },
        stages: [
            { t: 'الأذين الأيمن', d: 'الدم قليل الأكسجين بيرجع من الجسم للقلب ويستقبله الأذين الأيمن.', extra: '' },
            { t: 'البطين الأيمن', d: 'البطين الأيمن بيضخ الدم للرئتين عشان يتأكسج (الدوران الرئوي).', extra: '' },
            { t: 'الأذين الأيسر', d: 'الدم اللي اتأكسج في الرئتين بيرجع للقلب ويستقبله الأذين الأيسر.', extra: '' },
            { t: 'البطين الأيسر', d: 'البطين الأيسر بيضخ الدم المؤكسج لكل الجسم (الدوران الجهازي).', extra: '' },
            { t: 'الصمامات والحاجز', d: 'الصمامات بتضمن إن الدم ماشي في اتجاه واحد ومايرجعش، والحاجز بيفصل النصين الأيمن والأيسر.', extra: '' },
        ],
    },
];

export function Mechanisms() {
    const [mechId, setMechId] = React.useState(MECHS[0].id);
    const [i, setI] = React.useState(0);
    const mech = MECHS.find((m) => m.id === mechId) || MECHS[0];
    const stage = mech.stages[i];
    const pick = (id: string) => { setMechId(id); setI(0); };

    return <div className="azu-admin-card" dir="rtl">
        <h3 className="azu-admin-h">عارض الخطوات: إزاي بتشتغل</h3>
        <p className="azu-admin-note">اختار الآلية، وبعدين امشي على الخطوات بالترتيب. الشرح مبني على صفحات رسمية، والصياغة العربية بسيطة ومحتاجة مراجعة متخصص.</p>

        <div className="azu-mech-tabs" role="tablist">
            {MECHS.map((m) => <button key={m.id} type="button" role="tab" aria-selected={m.id === mechId}
                className={`azu-admin-tab${m.id === mechId ? ' is-on' : ''}`} onClick={() => pick(m.id)}>{m.ar}</button>)}
        </div>

        <ol className="azu-mech-steps">
            {mech.stages.map((s, k) => <li key={s.t}>
                <button type="button" className={`azu-mech-step${k === i ? ' is-on' : ''}`} onClick={() => setI(k)} aria-current={k === i ? 'step' : undefined}>
                    <span className="azu-mech-num">{k + 1}</span><span>{s.t}</span>
                </button>
            </li>)}
        </ol>

        <div className="azu-mech-panel" role="region" aria-live="polite">
            <div className="azu-mech-panel-h">الخطوة {i + 1} من {mech.stages.length}: <b>{stage.t}</b></div>
            <p className="azu-mech-panel-d">{stage.d}</p>
            {stage.extra && <p className="azu-mech-panel-x">{stage.extra}</p>}
            <div className="azu-mech-nav">
                <button type="button" className="azu-btn azu-btn-outline" disabled={i === 0} onClick={() => setI(i - 1)}>السابق</button>
                <button type="button" className="azu-btn azu-btn-primary" disabled={i === mech.stages.length - 1} onClick={() => setI(i + 1)}>التالي</button>
            </div>
        </div>

        <p className="azu-admin-note" dir="rtl">المصدر: <a href={mech.src.url} target="_blank" rel="noopener noreferrer">{mech.src.label}</a>. مفيش صور أو مجسمات في العارض ده، فمفيش تراخيص صور مطلوبة.</p>
    </div>;
}
