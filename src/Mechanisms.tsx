import React from 'react';
import { MechArt } from './MechArt';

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
    {
        id: 'breathing',
        ar: 'التنفس وتبادل الغازات',
        en: 'Breathing and gas exchange',
        src: { label: 'NHLBI — The respiratory system', url: 'https://www.nhlbi.nih.gov/health/lungs/respiratory-system' },
        stages: [
            { t: 'الأنف والفم', d: 'الهوا بيدخل من الأنف (أو الفم) وبيعدّي على الممرات الهوائية.' },
            { t: 'القصبة الهوائية', d: 'أنبوبة بتنقل الهوا لأسفل ناحية الرئتين.' },
            { t: 'الشعب الهوائية', d: 'القصبة بتتفرع لشعب أرفع جوه كل رئة.' },
            { t: 'الشعيبات والحويصلات', d: 'الشعب بتتفرع لشعيبات أرفع، وبتنتهي بحويصلات هوائية (أكياس صغيرة) — عند الإنسان حوالي ١٥٠ مليون حويصلة.' },
            { t: 'تبادل الغازات', d: 'الحويصلات محاطة بشعيرات دموية رفيعة: الأكسجين بيمر من الهوا للدم، وثاني أكسيد الكربون بيمر من الدم للهوا.' },
            { t: 'الخروج', d: 'الهوا اللي فيه ثاني أكسيد الكربون بيطلع بره مع الزفير، والحجاب الحاجز والعضلات بتساعد على دخول وخروج الهوا.' },
        ],
    },
    {
        id: 'kidney',
        ar: 'تنقية الدم في الكلى',
        en: 'How the kidneys filter blood',
        src: { label: 'NIDDK — Your kidneys & how they work', url: 'https://www.niddk.nih.gov/health-information/kidney-disease/kidneys-how-they-work' },
        stages: [
            { t: 'الشريان الكلوي', d: 'الدم بيدخل الكلية من الشريان الكلوي، وبيتفرع لأوعية أرفع لحد ما يوصل للنفرونات (حوالي مليون وحدة ترشيح في كل كلية).' },
            { t: 'الكبيبة (الترشيح)', d: 'الكبيبة شعيرات دموية رفيعة: الجزيئات الصغيرة والفضلات والسوائل (أغلبها ماء) بتعدّي، والجزيئات الكبيرة زي البروتينات وخلايا الدم بتفضل في الدم.' },
            { t: 'إعادة الامتصاص', d: 'على طول الأنبوبة، الوعاء الدموي بيرجّع للدم تقريبًا كل الماء ومعاه الأملاح والعناصر اللي الجسم محتاجها.' },
            { t: 'التخلص من الزيادة', d: 'الأنبوبة بتساعد على إخراج الحمض الزايد، والباقي (سوائل وفضلات) بيتحول لـ بول.' },
            { t: 'البول لبره', d: 'البول بيمشي من الكلية للحالبين، والمثانة بتخزنه، وبعدها بيخرج من الجسم.' },
        ],
    },
    {
        id: 'fission',
        ar: 'الانشطار النووي وإنتاج الكهرباء',
        en: 'Nuclear fission and electricity',
        src: { label: 'U.S. NRC — What is nuclear energy?', url: 'https://www.nrc.gov/reading-rm/basic-ref/students/what-is-nuclear-energy.html' },
        stages: [
            { t: 'الوقود والنيوترون', d: 'في المفاعل بيتستخدم اليورانيوم كوقود. نيوترون بيصطدم بنواة يورانيوم.' },
            { t: 'الانشطار', d: 'النواة بتتقسم لجزئين أصغر، وبتنطلق نيوترونات جديدة وحرارة.' },
            { t: 'التفاعل المتسلسل', d: 'النيوترونات الجديدة بتصطدم بنوى تانية، والعملية بتتكرر وبتولّد حرارة أكبر.' },
            { t: 'البخار', d: 'الحرارة بتغلي الماء وبتعمل بخار — في محطات كتير البخار بيدير التوربينة.' },
            { t: 'الكهرباء', d: 'البخار بيدير التوربينة، والتوربينة بتدير المولد، والمولد بينتج الكهرباء. البخار بيرجع ماء ويتستخدم تاني.' },
        ],
    },
    {
        id: 'electrolysis',
        ar: 'التحليل الكهربي للماء',
        en: 'Water electrolysis',
        src: { label: 'U.S. Department of Energy — Hydrogen production: electrolysis', url: 'https://www.energy.gov/eere/fuelcells/hydrogen-production-electrolysis' },
        stages: [
            { t: 'تيار مستمر', d: 'بنوصّل تيار كهربي مستمر (DC) على خلية فيها ماء، وقطبين: أنود وكاثود، وبينهم إلكتروليت.' },
            { t: 'عند الأنود', d: 'الطاقة من التيار بتفكك جزيئات الماء: بيتكوّن أكسجين، وأيونات هيدروجين موجبة (بروتونات)، وإلكترونات.' },
            { t: 'الغشاء والدائرة', d: 'الغشاء بيسمح للبروتونات تعدّي ناحية الكاثود، والإلكترونات بتمشي في الدائرة الخارجية.' },
            { t: 'عند الكاثود', d: 'أيونات الهيدروجين بتتحد مع الإلكترونات الجاية من الدائرة وبتكوّن غاز هيدروجين.' },
            { t: 'الناتج', d: 'بنحصل على هيدروجين عند الكاثود وأكسجين عند الأنود — يعني الماء اتقسم لعنصريه.' },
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
            <div className="azu-art-wrap"><MechArt id={mech.id} step={i} /></div>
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
