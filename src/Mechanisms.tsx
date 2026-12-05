import React from 'react';
import { MechArt } from './MechArt';

/* عارض الخطوات: آليات الأجهزة خطوة بخطوة (بدون صور خارجية، فمفيش أي ترخيص صور هنا).
   المحتوى مبني على صفحات رسمية أمريكية (NIDDK / NHLBI) ومكتوب بالعربي ببساطة.
   كل آلية اتراجعِت خطوة بخطوة على مصدرين رسميين (أو مصدر رسمي مفصّل + مصدر مساند)،
   والمصادر مكتوبة تحت كل آلية. الرسومات تبسيطية تعليمية مش رسم تشريحي دقيق. */

type Stage = { t: string; d: string; extra?: string };
type Src = { label: string; url: string };
type Mech = { id: string; ar: string; en: string; stages: Stage[]; src: Src; more?: Src[] };

const MECHS: Mech[] = [
    {
        id: 'digestion',
        ar: 'انتقال الطعام والهضم',
        en: 'Digestion',
        src: { label: 'NIDDK — Your Digestive System & How it Works', url: 'https://www.niddk.nih.gov/health-information/digestive-diseases/digestive-system-how-it-works' },
        more: [{ label: 'MedlinePlus (NIH) — Peristalsis', url: 'https://medlineplus.gov/ency/article/002282.htm' }],
        stages: [
            { t: 'الفم', d: 'المضغ بيقطّع الطعام، واللعاب بيتخلط بيه وبيبدأ تكسير النشويات.', extra: 'إفراز: لعاب · بيتكسر: النشويات' },
            { t: 'المريء', d: 'أنبوبة عضلية بتنقل الطعام للمعدة بحركة دودية (انقباضات متتابعة).', extra: 'حركة: دودية · إفراز: مفيش' },
            { t: 'المعدة', d: 'العضلة العليا بترتخي عشان الطعام يدخل، والعضلات السفلى بتخلط الطعام مع العصارة.', extra: 'إفراز: حمض المعدة وإنزيمات · بيتكسر: البروتينات' },
            { t: 'الأمعاء الدقيقة', d: 'أطول جزء من القناة الهضمية، وفيه بيتم معظم الهضم والامتصاص للعناصر الغذائية.', extra: 'حركة: دودية · إفراز: عصارة الأمعاء · بيتكسر: النشويات والبروتينات (والدهون بعصارة البنكرياس والصفراء)' },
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
        more: [{ label: 'NHLBI — How blood flows through the heart', url: 'https://www.nhlbi.nih.gov/health/heart/blood-flow' }],
        stages: [
            { t: 'الأذين الأيمن', d: 'الدم قليل الأكسجين بيرجع من الجسم للقلب عن طريق وريدين كبيرين (الوريد الأجوف العلوي والسفلي) ويستقبله الأذين الأيمن.', extra: 'الأوردة بتوصّل الدم للقلب، والشرايين بتاخده بعيد عنه.' },
            { t: 'البطين الأيمن', d: 'الأذين الأيمن بيضخ الدم للبطين الأيمن، والبطين بيضخه للرئتين عن طريق الشريان الرئوي عشان يتأكسج.', extra: '' },
            { t: 'الأذين الأيسر', d: 'الرئتين بتضيف أكسجين للدم، والدم المؤكسج بيرجع للقلب عن طريق الأوردة الرئوية ويستقبله الأذين الأيسر.', extra: '' },
            { t: 'البطين الأيسر', d: 'الأذين الأيسر بيضخ الدم للبطين الأيسر، والبطين الأيسر بيولّد الضغط العالي اللي بيدفع الدم لكل الجسم عن طريق الأورطى.', extra: '' },
            { t: 'الصمامات والحاجز', d: 'القلب فيه أربع صمامات (ثلاثي الشرف، المترالي، الرئوي، الأبهري) بتمنع رجوع الدم، والحاجز بيفصل النصين الأيمن والأيسر.', extra: '' },
        ],
    },
    {
        id: 'breathing',
        ar: 'التنفس وتبادل الغازات',
        en: 'Breathing and gas exchange',
        src: { label: 'NHLBI — The respiratory system', url: 'https://www.nhlbi.nih.gov/health/lungs/respiratory-system' },
        more: [{ label: 'NHLBI — The lungs', url: 'https://www.nhlbi.nih.gov/health/lungs' }],
        stages: [
            { t: 'الأنف والفم', d: 'الهوا بيدخل من الأنف (أو الفم) وبيعدّي على الممرات الهوائية.' },
            { t: 'القصبة الهوائية', d: 'أنبوبة بتنقل الهوا لأسفل ناحية الرئتين.' },
            { t: 'الشعب الهوائية', d: 'القصبة بتتفرع لشعب أرفع جوه كل رئة.' },
            { t: 'الشعيبات والحويصلات', d: 'الشعب بتتفرع لشعيبات أرفع، وبتنتهي بحويصلات هوائية (أكياس صغيرة) — ملايين الحويصلات في الرئتين.' },
            { t: 'تبادل الغازات', d: 'الحويصلات محاطة بشعيرات دموية رفيعة: الأكسجين بيمر من الهوا للدم، وثاني أكسيد الكربون بيمر من الدم للهوا.' },
            { t: 'الخروج', d: 'الهوا اللي فيه ثاني أكسيد الكربون بيطلع بره مع الزفير، والحجاب الحاجز والعضلات بتساعد على دخول وخروج الهوا.' },
        ],
    },
    {
        id: 'kidney',
        ar: 'تنقية الدم في الكلى',
        en: 'How the kidneys filter blood',
        src: { label: 'NIDDK — Your kidneys & how they work', url: 'https://www.niddk.nih.gov/health-information/kidney-disease/kidneys-how-they-work' },
        more: [{ label: 'NIDDK — Kidney disease', url: 'https://www.niddk.nih.gov/health-information/kidney-disease' }],
        stages: [
            { t: 'الشريان الكلوي', d: 'الدم بيدخل الكلية من الشريان الكلوي، وبيتفرع لأوعية أرفع لحد ما يوصل للنفرونات (حوالي مليون وحدة ترشيح في كل كلية).' },
            { t: 'الكبيبة (الترشيح)', d: 'الكلى السليمة بتفلتر حوالي نص كوباية دم كل دقيقة. الكبيبة شعيرات دموية رفيعة: الجزيئات الصغيرة والفضلات والسوائل (أغلبها ماء) بتعدّي، والجزيئات الكبيرة زي البروتينات وخلايا الدم بتفضل في الدم.' },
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
        more: [{ label: 'U.S. DOE — Nuclear 101: how a reactor works', url: 'https://www.energy.gov/ne/articles/nuclear-101-how-does-nuclear-reactor-work' }],
        stages: [
            { t: 'الوقود والنيوترون', d: 'في المفاعل بيتستخدم اليورانيوم كوقود. نيوترون بيصطدم بنواة يورانيوم.' },
            { t: 'الانشطار', d: 'النواة بتتقسم لجزئين أصغر، وبتنطلق نيوترونات جديدة وحرارة.' },
            { t: 'التفاعل المتسلسل', d: 'النيوترونات الجديدة بتصطدم بنوى تانية، والعملية بتتكرر وبتولّد حرارة أكبر. في المفاعلات المائية الماء بيعمل كمهدئ بيبطّأ النيوترونات عشان التفاعل يفضل مستمر ومنضبط.' },
            { t: 'البخار', d: 'الحرارة بتغلي الماء وبتعمل بخار — في محطات كتير البخار بيدير التوربينة.' },
            { t: 'الكهرباء', d: 'البخار بيدير التوربينة، والتوربينة بتدير المولد، والمولد بينتج الكهرباء. البخار بيرجع ماء ويتستخدم تاني.' },
        ],
    },
    {
        id: 'electrolysis',
        ar: 'التحليل الكهربي للماء',
        en: 'Water electrolysis',
        src: { label: 'U.S. Department of Energy — Hydrogen production: electrolysis', url: 'https://www.energy.gov/eere/fuelcells/hydrogen-production-electrolysis' },
        more: [{ label: 'OpenStax Chemistry 2e — Electrolysis (CC BY)', url: 'https://openstax.org/books/chemistry-2e/pages/17-7-electrolysis' }],
        stages: [
            { t: 'تيار مستمر', d: 'بنوصّل تيار كهربي مستمر (DC) على خلية فيها ماء، وقطبين: أنود وكاثود، وبينهم إلكتروليت.' },
            { t: 'عند الأنود', d: 'الطاقة من التيار بتفكك جزيئات الماء: بيتكوّن أكسجين، وأيونات هيدروجين موجبة (بروتونات)، وإلكترونات.' },
            { t: 'الغشاء والدائرة', d: 'الغشاء بيسمح للبروتونات تعدّي ناحية الكاثود، والإلكترونات بتمشي في الدائرة الخارجية.' },
            { t: 'عند الكاثود', d: 'أيونات الهيدروجين بتتحد مع الإلكترونات الجاية من الدائرة وبتكوّن غاز هيدروجين.' },
            { t: 'الناتج', d: 'بنحصل على هيدروجين عند الكاثود وأكسجين عند الأنود — يعني الماء اتقسم لعنصريه.' },
        ],
    },
    {
        id: 'induction',
        ar: 'الحث الكهرومغناطيسي',
        en: 'Electromagnetic induction',
        src: { label: 'NASA GSFC — Electro-Magnetic Induction (1)', url: 'https://pwg.gsfc.nasa.gov/Education/wEMinduc1.html' },
        more: [{ label: 'NASA GSFC — Electro-Magnetic Induction (2)', url: 'https://pwg.gsfc.nasa.gov/Education/wEMinduc2.html' }],
        stages: [
            { t: 'مغناطيس متغير جنب ملف', d: 'لو حطيت مغناطيس ساكن جنب ملف مقفول مش بيعدي تيار. لكن أول ما المغناطيس يتحرك أو المجال المغناطيسي يتغير، بيظهر تيار لحظي في الملف، وبعد ما الحركة تقف التيار بيرجع صفر.', extra: 'فاراداي اكتشف الظاهرة سنة 1831.' },
            { t: 'التدفق المغناطيسي', d: 'اللي بيحدد حجم التيار هو التدفق: كمية خطوط المجال اللي بتخترق الملف. التدفق بيزيد بمساحة الملف وقوة المجال، وكل لفة في الملف بتتحسب لوحدها.', extra: 'ملف بـ 1000 لفة بيخترقه تدفق أكبر بكتير من لفة واحدة.' },
            { t: 'القوة الدافعة الكهربية', d: 'التيار المستحث بيعتمد على سرعة تغير التدفق مش على قيمته: تغيير أسرع بيدي جهد أكبر. الجهد الموزّع ده اسمه القوة الدافعة الكهربية (e.m.f) وهو اللي بيدفع الإلكترونات في السلك.' },
            { t: 'اتجاه التيار (لنز)', d: 'اتجاه التيار المستحث دايمًا بيعارض التغيير اللي عمله: لو التدفق بيزيد التيار بيعمل مجال يقاوم الزيادة، ولو بيقل بيعمل مجال يعوّض النقص.' },
            { t: 'المولد الكهربي', d: 'لف ملف بين قطبي مغناطيس ولفّه: التدفق بيتغير باستمرار وبيقلب اتجاهه كل نص لفة، فالتيار بيطلع متردد (AC). نفس المبدأ في مولدات محطات الكهرباء.' },
            { t: 'المحول الكهربي', d: 'ملفين على قلب حديد واحد: نفس التدفق المتغير بيعدي على الاتنين، ونسبة عدد اللفات بتحدد نسبة الجهد. بيرفعوا الجهد للنقل في خطوط الضغط العالي ويخفّضوه عند الاستهلاك.' },
        ],
    },
    {
        id: 'rockcycle',
        ar: 'دورة الصخور',
        en: 'The rock cycle',
        src: { label: 'USGS — What are igneous rocks?', url: 'https://www.usgs.gov/faqs/what-are-igneous-rocks' },
        more: [
            { label: 'USGS — What are sedimentary rocks?', url: 'https://www.usgs.gov/faqs/what-are-sedimentary-rocks' },
            { label: 'USGS — What are metamorphic rocks?', url: 'https://www.usgs.gov/faqs/what-are-metamorphic-rocks' },
        ],
        stages: [
            { t: 'الصهارة', d: 'الصخر المنصهر بينشأ عميق في الأرض عند حدود الصفائح النشطة أو عند النقاط الساخنة، وبعدها بيطلع ناحية السطح.', extra: 'الصهارة = صخر منصهر جوه الأرض.' },
            { t: 'التبلور: صخر ناري', d: 'لما الصهارة تبرد وتتبلر بتتحول لصخر ناري. لو بردت بطيء جوه الأرض الحبيبات بتكبر (زي الجرانيت والجابرو)، ولو طلعت على السطح باسم لافا وبردت بسرعة بتبقى حبيباتها دقيقة أو زجاجية (زي البازلت والأوبسيديان).', extra: 'جوفية: تبريد بطيء وحبيبات كبيرة · سطحية: تبريد سريع وحبيبات دقيقة.' },
            { t: 'التجوية والتعرية', d: 'الصخر الناري اللي على السطح بيتكسر ويتفتت بفعل الجو والماء والكائنات، والفتات بيتنقل ويتجمع رواسب في أماكن تانية.' },
            { t: 'الترسيب والتصخر: صخر رسوبي', d: 'الرواسب بتتراكم في طبقات فوق بعض، والطبقات السفلية بتتلاحم بفعل الضغط والمواد اللا حمة، فتتكون صخور رسوبية زي الحجر الرملي والحجر الجيري، وبتظهر فيها طبقات واضحة.', extra: 'الرواسب ممكن تكون من صخور قديمة أو من أجزاء كائنات حية.' },
            { t: 'التحول: صخر متحول', d: 'لو الصخر اتعرض لحرارة عالية وضغط عالي وسوائل معدنية ساخنة (من غير ما يصهر) بيتحول لصخر متحول أكتر كثافة، وبتتكون فيه معادن جديدة زي الشست والنايس والرخام.' },
            { t: 'الرجوع للصهر', d: 'لو الحرارة زادت لحد الصهر، الصخر المتحول بيرجع صهارة، والدورة تبدأ من جديد. يعني نفس المادة بتلف بين التلات أنواع من غير ما تضيع.', extra: 'لو التحول وصل للصهر بيبقى صخر ناري، مش متحول.' },
        ],
    },
];

export function Mechanisms() {
    const [mechId, setMechId] = React.useState(MECHS[0].id);
    const [i, setI] = React.useState(0);
    const mech = MECHS.find((m) => m.id === mechId) || MECHS[0];
    const stage = mech.stages[i];
    const pick = (id: string) => { setMechId(id); setI(0); };

    return <div className="azu-admin-card" dir="auto">
        <h3 className="azu-admin-h">عارض الخطوات: إزاي بتشتغل</h3>
        <p className="azu-admin-note">اختار الآلية، وبعدين امشي على الخطوات بالترتيب. كل آلية اتراجعِت خطوة بخطوة على مصادر رسمية، ومصادرها مكتوبة تحتها.</p>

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

        <p className="azu-admin-note" dir="auto">المصادر: {[mech.src, ...(mech.more || [])].map((x, k) => <React.Fragment key={x.url}>{k > 0 ? ' · ' : ''}<a href={x.url} target="_blank" rel="noopener noreferrer">{x.label}</a></React.Fragment>)}. الرسومات أصلية بكود (مفيش صور أو مجسمات خارجية).</p>
    </div>;
}
