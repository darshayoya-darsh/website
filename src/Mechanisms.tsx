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
        ar: 'Moving food and digestion',
        en: 'Digestion',
        src: { label: 'NIDDK — Your Digestive System & How it Works', url: 'https://www.niddk.nih.gov/health-information/digestive-diseases/digestive-system-how-it-works' },
        more: [{ label: 'MedlinePlus (NIH) — Peristalsis', url: 'https://medlineplus.gov/ency/article/002282.htm' }],
        stages: [
            { t: 'Mouth', d: 'Chewing breaks the food up, saliva mixes with it, and the breakdown of starches begins.', extra: 'Secretes: saliva · Breaks down: starches' },
            { t: 'Oesophagus', d: 'A muscular tube that carries food to the stomach by peristalsis (a series of contractions).', extra: 'Movement: peristalsis · Secretes: nothing' },
            { t: 'Stomach', d: 'The upper muscle relaxes to let food in, and the lower muscles mix the food with the juice.', extra: 'Secretes: stomach acid and enzymes · Breaks down: proteins' },
            { t: 'Small intestine', d: 'The longest part of the digestive tract, where most digestion and absorption of nutrients happens.', extra: 'حركة: دودية · إفراز: عصارة الأمعاء · بيتكسر: النشويات والبروتينات (والدهون بعصارة البنكرياس والصفراء)' },
            { t: 'Liver, pancreas and gall bladder', d: 'Accessory organs with no movement of their own, but they add juices for digestion.', extra: 'Pancreas: pancreatic juice (carbohydrates, fats and proteins) · Liver: bile (fats)' },
            { t: 'Large intestine', d: 'It absorbs water, the bacteria inside carry on breaking down what is left, and the waste turns into faeces.', extra: 'Movement: peristalsis · Broken down by: gut bacteria' },
            { t: 'Rectum and anus', d: 'Storing waste and passing it out of the body.', extra: '' },
        ],
    },
    {
        id: 'heart',
        ar: 'Blood flow through the heart',
        en: 'Blood flow through the heart',
        src: { label: 'NHLBI — Heart anatomy', url: 'https://www.nhlbi.nih.gov/health/heart/anatomy' },
        more: [{ label: 'NHLBI — How blood flows through the heart', url: 'https://www.nhlbi.nih.gov/health/heart/blood-flow' }],
        stages: [
            { t: 'Right atrium', d: 'الدم قليل الأكسجين بيرجع من الجسم للقلب عن طريق وريدين كبيرين (الوريد الأجوف العلوي والسفلي) ويستقبله الأذين الأيمن.', extra: 'Veins bring blood to the heart; arteries carry it away.' },
            { t: 'Right ventricle', d: 'الأذين الأيمن بيضخ الدم للبطين الأيمن، والبطين بيضخه للرئتين عن طريق الشريان الرئوي عشان يتأكسج.', extra: '' },
            { t: 'Left atrium', d: 'الرئتين بتضيف أكسجين للدم، والدم المؤكسج بيرجع للقلب عن طريق الأوردة الرئوية ويستقبله الأذين الأيسر.', extra: '' },
            { t: 'Left ventricle', d: 'الأذين الأيسر بيضخ الدم للبطين الأيسر، والبطين الأيسر بيولّد الضغط العالي اللي بيدفع الدم لكل الجسم عن طريق الأورطى.', extra: '' },
            { t: 'Valves and septum', d: 'القلب فيه أربع صمامات (ثلاثي الشرف، المترالي، الرئوي، الأبهري) بتمنع رجوع الدم، والحاجز بيفصل النصين الأيمن والأيسر.', extra: '' },
        ],
    },
    {
        id: 'breathing',
        ar: 'Breathing and gas exchange',
        en: 'Breathing and gas exchange',
        src: { label: 'NHLBI — The respiratory system', url: 'https://www.nhlbi.nih.gov/health/lungs/respiratory-system' },
        more: [{ label: 'NHLBI — The lungs', url: 'https://www.nhlbi.nih.gov/health/lungs' }],
        stages: [
            { t: 'Nose and mouth', d: 'Air enters through the nose (or the mouth) and passes along the airways.' },
            { t: 'Trachea', d: 'A tube that carries the air down towards the lungs.' },
            { t: 'Bronchi', d: 'The windpipe branches into narrower bronchi inside each lung.' },
            { t: 'Bronchioles and alveoli', d: 'الشعب بتتفرع لشعيبات أرفع، وبتنتهي بحويصلات هوائية (أكياس صغيرة) — ملايين الحويصلات في الرئتين.' },
            { t: 'Gas exchange', d: 'الحويصلات محاطة بشعيرات دموية رفيعة: الأكسجين بيمر من الهوا للدم، وثاني أكسيد الكربون بيمر من الدم للهوا.' },
            { t: 'Breathing out', d: 'الهوا اللي فيه ثاني أكسيد الكربون بيطلع بره مع الزفير، والحجاب الحاجز والعضلات بتساعد على دخول وخروج الهوا.' },
        ],
    },
    {
        id: 'kidney',
        ar: 'Cleaning the blood in the kidney',
        en: 'How the kidneys filter blood',
        src: { label: 'NIDDK — Your kidneys & how they work', url: 'https://www.niddk.nih.gov/health-information/kidney-disease/kidneys-how-they-work' },
        more: [{ label: 'NIDDK — Kidney disease', url: 'https://www.niddk.nih.gov/health-information/kidney-disease' }],
        stages: [
            { t: 'Renal artery', d: 'الدم بيدخل الكلية من الشريان الكلوي، وبيتفرع لأوعية أرفع لحد ما يوصل للنفرونات (حوالي مليون وحدة ترشيح في كل كلية).' },
            { t: 'Glomerulus (filtering)', d: 'الكلى السليمة بتفلتر حوالي نص كوباية دم كل دقيقة. الكبيبة شعيرات دموية رفيعة: الجزيئات الصغيرة والفضلات والسوائل (أغلبها ماء) بتعدّي، والجزيئات الكبيرة زي البروتينات وخلايا الدم بتفضل في الدم.' },
            { t: 'Reabsorption', d: 'على طول الأنبوبة، الوعاء الدموي بيرجّع للدم تقريبًا كل الماء ومعاه الأملاح والعناصر اللي الجسم محتاجها.' },
            { t: 'Removing the excess', d: 'The tubule helps remove excess acid, and what is left (fluid and waste) becomes urine.' },
            { t: 'Urine out', d: 'Urine goes from the kidney to the ureters, the bladder stores it, and then it leaves the body.' },
        ],
    },
    {
        id: 'fission',
        ar: 'Nuclear fission and generating electricity',
        en: 'Nuclear fission and electricity',
        src: { label: 'U.S. NRC — What is nuclear energy?', url: 'https://www.nrc.gov/reading-rm/basic-ref/students/what-is-nuclear-energy.html' },
        more: [{ label: 'U.S. DOE — Nuclear 101: how a reactor works', url: 'https://www.energy.gov/ne/articles/nuclear-101-how-does-nuclear-reactor-work' }],
        stages: [
            { t: 'Fuel and neutron', d: 'The reactor uses uranium as fuel. A neutron strikes a uranium nucleus.' },
            { t: 'Fission', d: 'The nucleus splits into two smaller parts and releases new neutrons and heat.' },
            { t: 'Chain reaction', d: 'النيوترونات الجديدة بتصطدم بنوى تانية، والعملية بتتكرر وبتولّد حرارة أكبر. في المفاعلات المائية الماء بيعمل كمهدئ بيبطّأ النيوترونات عشان التفاعل يفضل مستمر ومنضبط.' },
            { t: 'Steam', d: 'The heat boils water and makes steam; in many plants the steam drives the turbine.' },
            { t: 'Electricity', d: 'البخار بيدير التوربينة، والتوربينة بتدير المولد، والمولد بينتج الكهرباء. البخار بيرجع ماء ويتستخدم تاني.' },
        ],
    },
    {
        id: 'electrolysis',
        ar: 'Electrolysis of water',
        en: 'Water electrolysis',
        src: { label: 'U.S. Department of Energy — Hydrogen production: electrolysis', url: 'https://www.energy.gov/eere/fuelcells/hydrogen-production-electrolysis' },
        more: [{ label: 'OpenStax Chemistry 2e — Electrolysis (CC BY)', url: 'https://openstax.org/books/chemistry-2e/pages/17-7-electrolysis' }],
        stages: [
            { t: 'Direct current', d: 'بنوصّل تيار كهربي مستمر (DC) على خلية فيها ماء، وقطبين: أنود وكاثود، وبينهم إلكتروليت.' },
            { t: 'At the anode', d: 'الطاقة من التيار بتفكك جزيئات الماء: بيتكوّن أكسجين، وأيونات هيدروجين موجبة (بروتونات)، وإلكترونات.' },
            { t: 'Membrane and circuit', d: 'الغشاء بيسمح للبروتونات تعدّي ناحية الكاثود، والإلكترونات بتمشي في الدائرة الخارجية.' },
            { t: 'At the cathode', d: 'أيونات الهيدروجين بتتحد مع الإلكترونات الجاية من الدائرة وبتكوّن غاز هيدروجين.' },
            { t: 'The result', d: 'بنحصل على هيدروجين عند الكاثود وأكسجين عند الأنود — يعني الماء اتقسم لعنصريه.' },
        ],
    },
    {
        id: 'induction',
        ar: 'Electromagnetic induction',
        en: 'Electromagnetic induction',
        src: { label: 'NASA GSFC — Electro-Magnetic Induction (1)', url: 'https://pwg.gsfc.nasa.gov/Education/wEMinduc1.html' },
        more: [{ label: 'NASA GSFC — Electro-Magnetic Induction (2)', url: 'https://pwg.gsfc.nasa.gov/Education/wEMinduc2.html' }],
        stages: [
            { t: 'A changing magnet next to a coil', d: 'لو حطيت مغناطيس ساكن جنب ملف مقفول مش بيعدي تيار. لكن أول ما المغناطيس يتحرك أو المجال المغناطيسي يتغير، بيظهر تيار لحظي في الملف، وبعد ما الحركة تقف التيار بيرجع صفر.', extra: 'Faraday discovered the effect in 1831.' },
            { t: 'Magnetic flux', d: 'اللي بيحدد حجم التيار هو التدفق: كمية خطوط المجال اللي بتخترق الملف. التدفق بيزيد بمساحة الملف وقوة المجال، وكل لفة في الملف بتتحسب لوحدها.', extra: 'A 1000-turn coil has far more flux through it than a single turn.' },
            { t: 'Electromotive force', d: 'التيار المستحث بيعتمد على سرعة تغير التدفق مش على قيمته: تغيير أسرع بيدي جهد أكبر. الجهد الموزّع ده اسمه القوة الدافعة الكهربية (e.m.f) وهو اللي بيدفع الإلكترونات في السلك.' },
            { t: 'Direction of the current (Lenz)', d: 'اتجاه التيار المستحث دايمًا بيعارض التغيير اللي عمله: لو التدفق بيزيد التيار بيعمل مجال يقاوم الزيادة، ولو بيقل بيعمل مجال يعوّض النقص.' },
            { t: 'Generator', d: 'لف ملف بين قطبي مغناطيس ولفّه: التدفق بيتغير باستمرار وبيقلب اتجاهه كل نص لفة، فالتيار بيطلع متردد (AC). نفس المبدأ في مولدات محطات الكهرباء.' },
            { t: 'Transformer', d: 'ملفين على قلب حديد واحد: نفس التدفق المتغير بيعدي على الاتنين، ونسبة عدد اللفات بتحدد نسبة الجهد. بيرفعوا الجهد للنقل في خطوط الضغط العالي ويخفّضوه عند الاستهلاك.' },
        ],
    },
    {
        id: 'rockcycle',
        ar: 'The rock cycle',
        en: 'The rock cycle',
        src: { label: 'USGS — What are igneous rocks?', url: 'https://www.usgs.gov/faqs/what-are-igneous-rocks' },
        more: [
            { label: 'USGS — What are sedimentary rocks?', url: 'https://www.usgs.gov/faqs/what-are-sedimentary-rocks' },
            { label: 'USGS — What are metamorphic rocks?', url: 'https://www.usgs.gov/faqs/what-are-metamorphic-rocks' },
        ],
        stages: [
            { t: 'Magma', d: 'الصخر المنصهر بينشأ عميق في الأرض عند حدود الصفائح النشطة أو عند النقاط الساخنة، وبعدها بيطلع ناحية السطح.', extra: 'Magma = molten rock inside the Earth.' },
            { t: 'Crystallising: igneous rock', d: 'لما الصهارة تبرد وتتبلر بتتحول لصخر ناري. لو بردت بطيء جوه الأرض الحبيبات بتكبر (زي الجرانيت والجابرو)، ولو طلعت على السطح باسم لافا وبردت بسرعة بتبقى حبيباتها دقيقة أو زجاجية (زي البازلت والأوبسيديان).', extra: 'Intrusive: slow cooling, large grains · Extrusive: fast cooling, fine grains.' },
            { t: 'Weathering and erosion', d: 'الصخر الناري اللي على السطح بيتكسر ويتفتت بفعل الجو والماء والكائنات، والفتات بيتنقل ويتجمع رواسب في أماكن تانية.' },
            { t: 'Deposition and cementing: sedimentary rock', d: 'الرواسب بتتراكم في طبقات فوق بعض، والطبقات السفلية بتتلاحم بفعل الضغط والمواد اللا حمة، فتتكون صخور رسوبية زي الحجر الرملي والحجر الجيري، وبتظهر فيها طبقات واضحة.', extra: 'The sediment can come from older rock or from parts of living things.' },
            { t: 'Metamorphism: metamorphic rock', d: 'لو الصخر اتعرض لحرارة عالية وضغط عالي وسوائل معدنية ساخنة (من غير ما يصهر) بيتحول لصخر متحول أكتر كثافة، وبتتكون فيه معادن جديدة زي الشست والنايس والرخام.' },
            { t: 'Back to melting', d: 'لو الحرارة زادت لحد الصهر، الصخر المتحول بيرجع صهارة، والدورة تبدأ من جديد. يعني نفس المادة بتلف بين التلات أنواع من غير ما تضيع.', extra: 'If metamorphism reaches melting point, the result is igneous rock, not metamorphic.' },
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
