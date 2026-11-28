import React from 'react';
import { Crumb } from './ui';
import { Icon } from './Icon';

/* "المعمل": PhET simulations run inside the page (official iframe embed, attributed);
   every other source is an external link card that opens in a new tab. */

type Sim = { id: string; ar: string; en: string; note: string };

const PHYSICS: Sim[] = [
    { id: 'projectile-motion', ar: 'حركة المقذوفات', en: 'Projectile Motion', note: 'الحركة في بعدين والسرعة والزاوية' },
    { id: 'forces-and-motion-basics', ar: 'القوى والحركة', en: 'Forces and Motion', note: 'قوانين نيوتن والاحتكاك' },
    { id: 'energy-forms-and-changes', ar: 'أشكال الطاقة وتحولاتها', en: 'Energy Forms and Changes', note: 'الطاقة الحرارية والميكانيكية والكهربية' },
    { id: 'pendulum-lab', ar: 'معمل البندول', en: 'Pendulum Lab', note: 'الحركة التوافقية البسيطة' },
    { id: 'circuit-construction-kit-dc', ar: 'الدوائر الكهربية (تيار مستمر)', en: 'Circuit Construction Kit: DC', note: 'قانون أوم والتوالي والتوازي' },
    { id: 'faradays-law', ar: 'قانون فاراداي', en: "Faraday's Law", note: 'الحث الكهرومغناطيسي' },
    { id: 'waves-intro', ar: 'مقدمة في الموجات', en: 'Waves Intro', note: 'الموجات والتردد والطول الموجي' },
    { id: 'wave-on-a-string', ar: 'موجة على وتر', en: 'Wave on a String', note: 'الانتشار والانعكاس' },
    { id: 'bending-light', ar: 'انكسار الضوء', en: 'Bending Light', note: 'الانكسار والانعكاس الكلي' },
    { id: 'gravity-and-orbits', ar: 'الجاذبية والمدارات', en: 'Gravity and Orbits', note: 'قانون الجذب العام' },
];
const CHEMISTRY: Sim[] = [
    { id: 'states-of-matter', ar: 'حالات المادة', en: 'States of Matter', note: 'الصلب والسائل والغاز على مستوى الجزيئات' },
    { id: 'gas-properties', ar: 'خواص الغازات', en: 'Gas Properties', note: 'الضغط والحجم ودرجة الحرارة' },
    { id: 'build-an-atom', ar: 'ابنِ ذرة', en: 'Build an Atom', note: 'البروتونات والنيوترونات والإلكترونات' },
    { id: 'molecule-shapes', ar: 'أشكال الجزيئات', en: 'Molecule Shapes', note: 'نظرية VSEPR' },
    { id: 'molecule-polarity', ar: 'قطبية الجزيئات', en: 'Molecule Polarity', note: 'الكهروسالبية وعزم ثنائي القطب' },
    { id: 'balancing-chemical-equations', ar: 'موازنة المعادلات الكيميائية', en: 'Balancing Chemical Equations', note: 'حفظ الكتلة' },
    { id: 'reactants-products-and-leftovers', ar: 'المتفاعلات والنواتج والفائض', en: 'Reactants, Products and Leftovers', note: 'المادة المحددة للتفاعل' },
    { id: 'molarity', ar: 'المولارية', en: 'Molarity', note: 'تركيز المحاليل' },
    { id: 'ph-scale', ar: 'مقياس pH', en: 'pH Scale', note: 'الحمضية والقاعدية' },
    { id: 'acid-base-solutions', ar: 'محاليل الأحماض والقواعد', en: 'Acid-Base Solutions', note: 'الأحماض القوية والضعيفة' },
    { id: 'beers-law-lab', ar: 'قانون بير', en: "Beer's Law Lab", note: 'الامتصاص والتركيز' },
];

type Ext = { title: string; en: string; by: string; license: string; text: string; href: string };
const EXT: { id: string; ar: string; items: Ext[] }[] = [
    { id: 'chem-ext', ar: 'الكيمياء: معامل إضافية', items: [
        { title: 'ChemCollective', en: 'ChemCollective Virtual Labs', by: 'Carnegie Mellon University', license: 'CC BY-NC-ND 3.0', href: 'https://chemcollective.org/vlabs', text: 'معمل كيمياء افتراضي كامل للتجارب والمعايرة. رابط خارجي فقط لأن الترخيص يمنع التعديل والتضمين.' },
    ] },
    { id: 'botany', ar: 'النبات', items: [
        { title: 'تشريح النبات ثلاثي الأبعاد', en: 'VRPlants: Plant Anatomy webXR Dissections', by: 'NC State University (VRPlants)', license: 'CC BY 4.0', href: 'https://vrplants.cals.ncsu.edu/pb250/', text: 'دروس تشريح نباتي بالمتصفح بدون تحميل.' },
        { title: 'Biology Simulations: بنية الورقة', en: 'Leaf Structure', by: 'Henry Gauntlett (biologysimulations.co.uk)', license: 'مجاني للتعليم، الشروط على موقعه', href: 'https://biologysimulations.co.uk/simulations/leaf-structure/', text: 'محاكاة ثلاثية الأبعاد لتركيب الورقة.' },
    ] },
    { id: 'zoology', ar: 'الحيوان والأحياء', items: [
        { title: 'Biology Simulations: الخلية الحيوانية', en: 'Animal Cell Lab', by: 'Henry Gauntlett (biologysimulations.co.uk)', license: 'مجاني للتعليم، الشروط على موقعه', href: 'https://biologysimulations.co.uk/simulations/animal-cell/', text: 'استكشاف مكونات الخلية الحيوانية.' },
        { title: 'Biology Simulations: القلب', en: 'Heart', by: 'Henry Gauntlett (biologysimulations.co.uk)', license: 'مجاني للتعليم، الشروط على موقعه', href: 'https://biologysimulations.co.uk/simulations/heart/', text: 'نموذج ثلاثي الأبعاد لعمل القلب.' },
        { title: 'Biology Simulations: كل المحاكاة', en: 'All simulations', by: 'Henry Gauntlett (biologysimulations.co.uk)', license: 'مجاني للتعليم، الشروط على موقعه', href: 'https://biologysimulations.co.uk/simulations/', text: 'DNA والانقسام والأجهزة الحيوية والتطور والبيئة.' },
        { title: 'HHMI BioInteractive', en: 'HHMI BioInteractive', by: 'Howard Hughes Medical Institute', license: 'شروط كل مورد على صفحته', href: 'https://www.biointeractive.org/', text: 'معامل افتراضية وأفلام وأنشطة. اقرأ شروط كل مورد قبل إعادة استخدامه.' },
        { title: 'Learn.Genetics: المعامل الافتراضية', en: 'Genetic Science Learning Center Virtual Labs', by: 'University of Utah', license: 'شروط الموقع', href: 'https://learn.genetics.utah.edu/content/labs/', text: 'DNA وPCR والوراثة والخلية.' },
    ] },
    { id: 'anatomy', ar: 'التشريح', items: [
        { title: 'Zygote Body', en: 'Zygote Body 3D Anatomy', by: 'Zygote Body', license: 'مجاني مع مزايا مدفوعة، رابط فقط', href: 'https://www.zygotebody.com/', text: 'نموذج ثلاثي الأبعاد للجسم البشري. النسخة المجانية محدودة.' },
        { title: 'Open Anatomy Project', en: 'Open Anatomy Project', by: 'Open Anatomy Project', license: 'أطالس تشريح مفتوحة', href: 'https://www.openanatomy.org/', text: 'أطالس تشريح مفتوحة المصدر.' },
    ] },
];

const TABS = [{ id: 'physics', ar: 'الفيزياء' }, { id: 'chemistry', ar: 'الكيمياء' }, { id: 'botany', ar: 'النبات' }, { id: 'zoology', ar: 'الحيوان' }, { id: 'anatomy', ar: 'التشريح' }];

function PhetViewer({ sims }: { sims: Sim[] }) {
    const [id, setId] = React.useState<string>('');
    const [lang, setLang] = React.useState<'ar' | 'en'>('ar');
    const sim = sims.find((s) => s.id === id);
    return <div className="azu-admin-card" dir="rtl">
        <p className="azu-lead">اختار محاكاة وهتشتغل هنا في الصفحة. النسخة العربية متاحة، وممكن تحوّل للإنجليزية.</p>
        <div className="azu-lab-sims">
            {sims.map((s) => <button key={s.id} type="button" className={`azu-lab-sim${id === s.id ? ' is-on' : ''}`} onClick={() => setId(s.id)}>
                <strong>{s.ar}</strong><small>{s.en}</small><span>{s.note}</span>
            </button>)}
        </div>
        {sim && <>
            <div className="azu-lab-bar">
                <strong>{sim.ar}</strong>
                <button type="button" className="azu-btn azu-btn-outline azu-lab-lang" onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}>{lang === 'ar' ? 'English' : 'عربي'}</button>
                <a className="azu-btn azu-btn-outline azu-lab-lang" href={`https://phet.colorado.edu/sims/html/${sim.id}/latest/${sim.id}_${lang}.html`} target="_blank" rel="noopener noreferrer">فتح بملء الشاشة</a>
            </div>
            <div className="azu-lab-frame">
                <iframe key={sim.id + lang} title={sim.en} loading="lazy" allowFullScreen
                    src={`https://phet.colorado.edu/sims/html/${sim.id}/latest/${sim.id}_${lang}.html`} />
            </div>
        </>}
        <p className="azu-admin-note" dir="ltr" style={{ textAlign: 'left', marginTop: 12 }}>
            Simulations by <a href="https://phet.colorado.edu" target="_blank" rel="noopener noreferrer">PhET Interactive Simulations</a>, University of Colorado Boulder, licensed under{' '}
            <a href="https://creativecommons.org/licenses/by-nc/4.0/" target="_blank" rel="noopener noreferrer">CC BY-NC 4.0</a>. Used here for free, non-commercial education.
        </p>
    </div>;
}

function ExtCards({ items }: { items: Ext[] }) {
    return <div className="azu-prog-grid">
        {items.map((e) => <a key={e.href} className="azu-prog" href={e.href} target="_blank" rel="noopener noreferrer">
            <span className="azu-prog-icon"><Icon name="arrow" size={22} /></span>
            <span className="azu-prog-names">
                <span className="azu-prog-ar" dir="rtl">{e.title}</span>
                <span className="azu-prog-en">{e.en}</span>
            </span>
            <span className="azu-prog-facts" dir="rtl">{e.text}</span>
            <span className="azu-lab-credit" dir="rtl">المصدر: {e.by} · الترخيص: {e.license}</span>
            <span className="azu-card-arrow"><Icon name="arrow" size={15} /></span>
        </a>)}
    </div>;
}

export function LabPage() {
    const [tab, setTab] = React.useState('physics');
    const ext = (id: string) => EXT.find((x) => x.id === id)?.items ?? [];
    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: 'Home', to: '/' }, { label: 'Tools', to: '/tools' }, { label: 'Lab' }]} />
        <div className="azu-kicker">VIRTUAL LAB</div>
        <h2 className="azu-title">المعمل</h2>
        <p className="azu-lead" dir="rtl">محاكاة ومعامل افتراضية مجانية لكل تخصص. محاكاة الفيزياء والكيمياء بتشتغل جوه الموقع، والباقي روابط بتفتح في تاب جديد من أصحابها. معظم المحتوى الخارجي بالإنجليزية.</p>
        <div className="azu-lab-tabs" role="tablist" dir="rtl">
            {TABS.map((t) => <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className={`azu-admin-tab${tab === t.id ? ' is-on' : ''}`} onClick={() => setTab(t.id)}>{t.ar}</button>)}
        </div>
        {tab === 'physics' && <PhetViewer sims={PHYSICS} />}
        {tab === 'chemistry' && <>
            <PhetViewer sims={CHEMISTRY} />
            <h3 className="azu-minihead" dir="rtl">معامل إضافية (رابط خارجي)</h3>
            <ExtCards items={ext('chem-ext')} />
        </>}
        {tab === 'botany' && <ExtCards items={ext('botany')} />}
        {tab === 'zoology' && <ExtCards items={ext('zoology')} />}
        {tab === 'anatomy' && <ExtCards items={ext('anatomy')} />}
    </section>;
}
