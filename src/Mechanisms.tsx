import React from 'react';
import { MechArt } from './MechArt';
import { t } from './i18n';
import { pickLang } from './labels';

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
        en: 'Moving food and digestion',
        ar: 'حركة الطعام والهضم',
        en: 'Digestion',
        src: { label: 'NIDDK — Your Digestive System & How it Works', url: 'https://www.niddk.nih.gov/health-information/digestive-diseases/digestive-system-how-it-works' },
        more: [{ label: 'MedlinePlus (NIH) — Peristalsis', url: 'https://medlineplus.gov/ency/article/002282.htm' }],
        stages: [
            { t: 'Mouth', d: 'Chewing breaks the food up, saliva mixes with it, and the breakdown of starches begins.', extra: 'Secretes: saliva · Breaks down: starches' },
            { t: 'Oesophagus', d: 'A muscular tube that carries food to the stomach by peristalsis (a series of contractions).', extra: 'Movement: peristalsis · Secretes: nothing' },
            { t: 'Stomach', d: 'The upper muscle relaxes to let food in, and the lower muscles mix the food with the juice.', extra: 'Secretes: stomach acid and enzymes · Breaks down: proteins' },
            { t: 'Small intestine', d: 'The longest part of the digestive tract, where most digestion and absorption of nutrients happens.', extra: 'Movement: peristalsis · Secretes: intestinal juice · Breaks down: starches and proteins (and fats with pancreatic juice and bile)' },
            { t: 'Liver, pancreas and gall bladder', d: 'Accessory organs with no movement of their own, but they add juices for digestion.', extra: 'Pancreas: pancreatic juice (carbohydrates, fats and proteins) · Liver: bile (fats)' },
            { t: 'Large intestine', d: 'It absorbs water, the bacteria inside carry on breaking down what is left, and the waste turns into faeces.', extra: 'Movement: peristalsis · Broken down by: gut bacteria' },
            { t: 'Rectum and anus', d: 'Storing waste and passing it out of the body.', extra: '' },
        ],
    },
    {
        id: 'heart',
        en: 'Blood flow through the heart',
        ar: 'مرور الدم في القلب',
        en: 'Blood flow through the heart',
        src: { label: 'NHLBI — Heart anatomy', url: 'https://www.nhlbi.nih.gov/health/heart/anatomy' },
        more: [{ label: 'NHLBI — How blood flows through the heart', url: 'https://www.nhlbi.nih.gov/health/heart/blood-flow' }],
        stages: [
            { t: 'Right atrium', d: 'Oxygen-poor blood returns from the body through two large veins (the superior and inferior vena cava) and is received by the right atrium.', extra: 'Veins bring blood to the heart; arteries carry it away.' },
            { t: 'Right ventricle', d: 'The right atrium pumps the blood into the right ventricle, and the ventricle pumps it to the lungs through the pulmonary artery to pick up oxygen.', extra: '' },
            { t: 'Left atrium', d: 'The lungs add oxygen to the blood; the oxygenated blood returns to the heart through the pulmonary veins and is received by the left atrium.', extra: '' },
            { t: 'Left ventricle', d: 'The left atrium pumps the blood into the left ventricle, and the left ventricle builds the high pressure that pushes blood to the whole body through the aorta.', extra: '' },
            { t: 'Valves and septum', d: 'The heart has four valves (tricuspid, mitral, pulmonary and aortic) that stop blood flowing back, and the septum separates the right and left halves.', extra: '' },
        ],
    },
    {
        id: 'breathing',
        en: 'Breathing and gas exchange',
        ar: 'التنفس وتبادل الغازات',
        en: 'Breathing and gas exchange',
        src: { label: 'NHLBI — The respiratory system', url: 'https://www.nhlbi.nih.gov/health/lungs/respiratory-system' },
        more: [{ label: 'NHLBI — The lungs', url: 'https://www.nhlbi.nih.gov/health/lungs' }],
        stages: [
            { t: 'Nose and mouth', d: 'Air enters through the nose (or the mouth) and passes along the airways.' },
            { t: 'Trachea', d: 'A tube that carries the air down towards the lungs.' },
            { t: 'Bronchi', d: 'The windpipe branches into narrower bronchi inside each lung.' },
            { t: 'Bronchioles and alveoli', d: 'The bronchi branch into narrower bronchioles and end in alveoli (small sacs); there are millions of alveoli in the lungs.' },
            { t: 'Gas exchange', d: 'The alveoli are wrapped in thin capillaries: oxygen passes from the air into the blood, and carbon dioxide passes from the blood into the air.' },
            { t: 'Breathing out', d: 'The air carrying carbon dioxide leaves with the breath out, and the diaphragm and muscles help air move in and out.' },
        ],
    },
    {
        id: 'kidney',
        en: 'Cleaning the blood in the kidney',
        ar: 'تنقية الدم في الكلية',
        en: 'How the kidneys filter blood',
        src: { label: 'NIDDK — Your kidneys & how they work', url: 'https://www.niddk.nih.gov/health-information/kidney-disease/kidneys-how-they-work' },
        more: [{ label: 'NIDDK — Kidney disease', url: 'https://www.niddk.nih.gov/health-information/kidney-disease' }],
        stages: [
            { t: 'Renal artery', d: 'Blood enters the kidney through the renal artery and branches into finer vessels until it reaches the nephrons (about a million filtering units in each kidney).' },
            { t: 'Glomerulus (filtering)', d: 'A healthy kidney filters about half a cup of blood every minute. The glomerulus is a tuft of thin capillaries: small molecules, waste and fluid (mostly water) pass through, while large molecules such as proteins and blood cells stay in the blood.' },
            { t: 'Reabsorption', d: 'Along the tubule, the blood vessel takes back almost all the water plus the salts and nutrients the body needs.' },
            { t: 'Removing the excess', d: 'The tubule helps remove excess acid, and what is left (fluid and waste) becomes urine.' },
            { t: 'Urine out', d: 'Urine goes from the kidney to the ureters, the bladder stores it, and then it leaves the body.' },
        ],
    },
    {
        id: 'fission',
        en: 'Nuclear fission and generating electricity',
        ar: 'الانشطار النووي وتوليد الكهرباء',
        en: 'Nuclear fission and electricity',
        src: { label: 'U.S. NRC — What is nuclear energy?', url: 'https://www.nrc.gov/reading-rm/basic-ref/students/what-is-nuclear-energy.html' },
        more: [{ label: 'U.S. DOE — Nuclear 101: how a reactor works', url: 'https://www.energy.gov/ne/articles/nuclear-101-how-does-nuclear-reactor-work' }],
        stages: [
            { t: 'Fuel and neutron', d: 'The reactor uses uranium as fuel. A neutron strikes a uranium nucleus.' },
            { t: 'Fission', d: 'The nucleus splits into two smaller parts and releases new neutrons and heat.' },
            { t: 'Chain reaction', d: 'The new neutrons strike other nuclei, the process repeats and produces more heat. In water reactors the water acts as a moderator that slows the neutrons so the reaction stays steady and controlled.' },
            { t: 'Steam', d: 'The heat boils water and makes steam; in many plants the steam drives the turbine.' },
            { t: 'Electricity', d: 'The steam drives the turbine, the turbine drives the generator, and the generator produces electricity. The steam condenses back into water and is used again.' },
        ],
    },
    {
        id: 'electrolysis',
        en: 'Electrolysis of water',
        ar: 'تحليل الماء بالكهرباء',
        en: 'Water electrolysis',
        src: { label: 'U.S. Department of Energy — Hydrogen production: electrolysis', url: 'https://www.energy.gov/eere/fuelcells/hydrogen-production-electrolysis' },
        more: [{ label: 'OpenStax Chemistry 2e — Electrolysis (CC BY)', url: 'https://openstax.org/books/chemistry-2e/pages/17-7-electrolysis' }],
        stages: [
            { t: 'Direct current', d: 'A direct current (DC) is passed through a cell holding water, with two electrodes, an anode and a cathode, and an electrolyte between them.' },
            { t: 'At the anode', d: 'The energy from the current breaks the water molecules apart: oxygen forms, along with positive hydrogen ions (protons) and electrons.' },
            { t: 'Membrane and circuit', d: 'The membrane lets the protons pass towards the cathode, and the electrons travel through the external circuit.' },
            { t: 'At the cathode', d: 'Hydrogen ions combine with the electrons coming from the circuit and form hydrogen gas.' },
            { t: 'The result', d: 'We get hydrogen at the cathode and oxygen at the anode, so the water has been split into its two elements.' },
        ],
    },
    {
        id: 'induction',
        en: 'Electromagnetic induction',
        ar: 'الحث الكهرومغناطيسي',
        en: 'Electromagnetic induction',
        src: { label: 'NASA GSFC — Electro-Magnetic Induction (1)', url: 'https://pwg.gsfc.nasa.gov/Education/wEMinduc1.html' },
        more: [{ label: 'NASA GSFC — Electro-Magnetic Induction (2)', url: 'https://pwg.gsfc.nasa.gov/Education/wEMinduc2.html' }],
        stages: [
            { t: 'A changing magnet next to a coil', d: 'A magnet sitting still next to a closed coil produces no current. But as soon as the magnet moves or the magnetic field changes, a momentary current appears in the coil, and once the movement stops the current returns to zero.', extra: 'Faraday discovered the effect in 1831.' },
            { t: 'Magnetic flux', d: 'What decides the size of the current is the flux: the number of field lines passing through the coil. Flux rises with the coil area and the field strength, and each turn of the coil counts on its own.', extra: 'A 1000-turn coil has far more flux through it than a single turn.' },
            { t: 'Electromotive force', d: 'The induced current depends on how fast the flux changes, not on its size: a faster change gives a bigger voltage. That generated voltage is called the electromotive force (e.m.f) and it drives the electrons through the wire.' },
            { t: 'Direction of the current (Lenz)', d: 'The induced current always opposes the change that caused it: if the flux is increasing, the current makes a field that resists the increase; if it is falling, it makes a field that makes up for the loss.' },
            { t: 'Generator', d: 'Wind a coil between the poles of a magnet and spin it: the flux keeps changing and reverses every half turn, so the current comes out alternating (AC). The same principle drives power station generators.' },
            { t: 'Transformer', d: 'Two coils on one iron core: the same changing flux passes through both, and the ratio of turns sets the voltage ratio. They step the voltage up for high-voltage transmission lines and down again at the point of use.' },
        ],
    },
    {
        id: 'rockcycle',
        en: 'The rock cycle',
        ar: 'دورة الصخور',
        en: 'The rock cycle',
        src: { label: 'USGS — What are igneous rocks?', url: 'https://www.usgs.gov/faqs/what-are-igneous-rocks' },
        more: [
            { label: 'USGS — What are sedimentary rocks?', url: 'https://www.usgs.gov/faqs/what-are-sedimentary-rocks' },
            { label: 'USGS — What are metamorphic rocks?', url: 'https://www.usgs.gov/faqs/what-are-metamorphic-rocks' },
        ],
        stages: [
            { t: 'Magma', d: 'Molten rock forms deep underground at active plate boundaries or at hot spots, then rises towards the surface.', extra: 'Magma = molten rock inside the Earth.' },
            { t: 'Crystallising: igneous rock', d: 'When magma cools and crystallises it becomes igneous rock. Slow cooling underground makes large grains (like granite and gabbro); if it reaches the surface as lava and cools quickly the grains are fine or glassy (like basalt and obsidian).', extra: 'Intrusive: slow cooling, large grains · Extrusive: fast cooling, fine grains.' },
            { t: 'Weathering and erosion', d: 'Igneous rock at the surface is broken and worn down by weather, water and living things, and the fragments are carried and collect as sediment elsewhere.' },
            { t: 'Deposition and cementing: sedimentary rock', d: 'Sediment piles up in layers, and the lower layers are cemented by pressure and the binding material, forming sedimentary rock such as sandstone and limestone, with clear layers visible in it.', extra: 'The sediment can come from older rock or from parts of living things.' },
            { t: 'Metamorphism: metamorphic rock', d: 'If rock is exposed to high heat, high pressure and hot mineral fluids (without melting), it turns into denser metamorphic rock with new minerals, such as schist, gneiss and marble.' },
            { t: 'Back to melting', d: 'If the heat rises to the melting point, the metamorphic rock turns back into magma and the cycle starts again, so the same material moves between the three rock types without being lost.', extra: 'If metamorphism reaches melting point, the result is igneous rock, not metamorphic.' },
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
        <h3 className="azu-admin-h">{t('mch.title')}</h3>
        <p className="azu-admin-note">{t('mch.note')}</p>

        <div className="azu-mech-tabs" role="tablist">
            {MECHS.map((m) => <button key={m.id} type="button" role="tab" aria-selected={m.id === mechId}
                className={`azu-admin-tab${m.id === mechId ? ' is-on' : ''}`} onClick={() => pick(m.id)}>{pickLang(m.en || m.ar, m.ar)}</button>)}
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
            <div className="azu-mech-panel-h">{t('mch.step_of', { i: i + 1, n: mech.stages.length })}: <b>{stage.t}</b></div>
            <p className="azu-mech-panel-d">{stage.d}</p>
            {stage.extra && <p className="azu-mech-panel-x">{stage.extra}</p>}
            <div className="azu-mech-nav">
                <button type="button" className="azu-btn azu-btn-outline" disabled={i === 0} onClick={() => setI(i - 1)}>{t('mch.prev')}</button>
                <button type="button" className="azu-btn azu-btn-primary" disabled={i === mech.stages.length - 1} onClick={() => setI(i + 1)}>{t('mch.next')}</button>
            </div>
        </div>

        <p className="azu-admin-note" dir="auto">{t('mch.sources')} {[mech.src, ...(mech.more || [])].map((x, k) => <React.Fragment key={x.url}>{k > 0 ? ' · ' : ''}<a href={x.url} target="_blank" rel="noopener noreferrer">{x.label}</a></React.Fragment>)}. {t('mch.drawings')}</p>
    </div>;
}
