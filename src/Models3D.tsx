import React from 'react';
import { Crumb } from './ui';

/* "المجسمات": 3D explorer.
   Molecules: structures from the RCSB Protein Data Bank (data is CC0), drawn with 3Dmol.js (BSD-3).
   Space: NASA 3D Resources models (published by NASA as free and without copyright), shown with Google model-viewer (Apache-2.0).
   Nothing is stored; files are fetched from their official hosts when a model is opened.
   Arabic names and one-line notes are ours and have not been reviewed by a specialist. Titles/resolution come from the RCSB entry record. */

type Mol = { id: string; ar: string; en: string; note: string; res: string };
const MOLS: Mol[] = [
    { id: '1UBQ', ar: 'يوبيكويتين', en: 'Ubiquitin', note: 'بروتين صغير موجود في الخلايا الحية ويُستخدم كعلامة على البروتينات.', res: '1.8' },
    { id: '4HHB', ar: 'هيموجلوبين الإنسان', en: 'Human deoxyhaemoglobin', note: 'بروتين الدم الذي يحمل الأكسجين، من أربع سلاسل.', res: '1.74' },
    { id: '1MBN', ar: 'ميوجلوبين', en: 'Myoglobin', note: 'بروتين يخزن الأكسجين في العضلات.', res: '2.0' },
    { id: '1BNA', ar: 'حمض DNA (حلزون B)', en: 'B-DNA dodecamer', note: 'مقطع قصير من الـDNA يُظهر الحلزون المزدوج.', res: '1.9' },
    { id: '1LYZ', ar: 'لايسوزيم', en: 'Hen egg-white lysozyme', note: 'إنزيم يهاجم جدران بعض البكتيريا، موجود في بياض البيض.', res: '2.0' },
    { id: '1GFL', ar: 'بروتين الفلورسنت الأخضر', en: 'Green fluorescent protein', note: 'بروتين يتوهج بالأخضر، يُستخدم في الأبحاث لتعليم البروتينات الأخرى.', res: '1.9' },
    { id: '4INS', ar: 'الإنسولين', en: 'Pig insulin', note: 'هرمون ينظم سكر الدم. هذا تركيب إنسولين الخنزير.', res: '1.5' },
    { id: '1CRN', ar: 'كرامبين', en: 'Crambin', note: 'بروتين نباتي صغير جدًا يُستخدم كثيرًا لاختبار طرق التحليل البلوري.', res: '1.5' },
];

type Craft = { f: string; ar: string; en: string; note: string; mb: number };
const NASA = (f: string) => 'https://raw.githubusercontent.com/nasa/NASA-3D-Resources/master/3D%20Models/' + f.split('/').map(encodeURIComponent).join('/');
const CRAFT: Craft[] = [
    { f: '1999 RQ36 asteroid/1999 RQ36 asteroid.glb', ar: 'الكويكب بينو (1999 RQ36)', en: 'Asteroid 1999 RQ36 (Bennu)', note: 'مجسم للكويكب القريب من الأرض الذي زارته مركبة OSIRIS-REx.', mb: 0.33 },
    { f: 'Origins, Spectral Interpretation, Resource Identification, and Security - Regolith Explorer (OSIRIS-REx)/OSIRIS-REx.glb', ar: 'مركبة OSIRIS-REx', en: 'OSIRIS-REx', note: 'مركبة ناسا التي جمعت عينة من كويكب.', mb: 1.28 },
    { f: 'Hubble Space Telescope (A)/Hubble Space Telescope (A).glb', ar: 'تلسكوب هابل الفضائي', en: 'Hubble Space Telescope', note: 'تلسكوب يدور حول الأرض ويرصد الضوء المرئي والأشعة فوق البنفسجية وتحت الحمراء القريبة.', mb: 1.69 },
    { f: 'James Webb Space Telescope (B)/James Webb Space Telescope (B).glb', ar: 'تلسكوب جيمس ويب', en: 'James Webb Space Telescope', note: 'تلسكوب فضائي يرصد الأشعة تحت الحمراء.', mb: 1.0 },
    { f: 'Chandra X-ray Observatory/Chandra X-ray Observatory.glb', ar: 'مرصد تشاندرا للأشعة السينية', en: 'Chandra X-ray Observatory', note: 'مرصد فضائي لرصد الأشعة السينية القادمة من الأجرام الساخنة.', mb: 1.0 },
    { f: 'Kepler (A)/Kepler (A).glb', ar: 'مرصد كبلر', en: 'Kepler', note: 'مرصد فضائي صُمم للبحث عن الكواكب خارج المجموعة الشمسية.', mb: 2.0 },
    { f: 'Solar Dynamics Observatory/Solar Dynamics Observatory.glb', ar: 'مرصد ديناميكا الشمس', en: 'Solar Dynamics Observatory', note: 'قمر صناعي لمراقبة الشمس.', mb: 0.5 },
    { f: 'Parker Solar Probe/Parker Solar Probe.glb', ar: 'مسبار باركر الشمسي', en: 'Parker Solar Probe', note: 'مسبار لدراسة الغلاف الخارجي للشمس عن قرب.', mb: 0.44 },
    { f: 'Juno (B)/Juno (B).glb', ar: 'مركبة جونو', en: 'Juno', note: 'مركبة تدور حول كوكب المشتري.', mb: 0.26 },
    { f: 'Ingenuity Mars Helicopter/Ingenuity Mars Helicopter.glb', ar: 'مروحية إنجينيويتي', en: 'Ingenuity Mars Helicopter', note: 'مروحية تجريبية طارت على سطح المريخ.', mb: 2.02 },
    { f: 'Apollo Lunar Module/Apollo Lunar Module.glb', ar: 'وحدة الهبوط القمرية (أبولو)', en: 'Apollo Lunar Module', note: 'المركبة التي هبط بها رواد أبولو على القمر.', mb: 0.72 },
    { f: 'Cassini-Huygens (A)/Cassini-Huygens (A).glb', ar: 'كاسيني-هويجنز', en: 'Cassini-Huygens', note: 'مهمة لدراسة كوكب زحل وأقماره.', mb: 1.66 },
    { f: 'Landsat 8/Landsat 8.glb', ar: 'القمر لاندسات 8', en: 'Landsat 8', note: 'قمر صناعي لتصوير سطح الأرض، يُستخدم في الجيولوجيا والزراعة وتتبع تغيرات الأرض.', mb: 0.78 },
    { f: 'International Space Station (ISS) (B)/International Space Station (ISS) (B).glb', ar: 'محطة الفضاء الدولية', en: 'International Space Station', note: 'مختبر يدور حول الأرض يعمل فيه رواد من عدة دول.', mb: 0.48 },
];

const KIND = ['cartoon', 'stick', 'sphere'] as const;
type Kind = typeof KIND[number];
const KIND_AR: Record<Kind, string> = { cartoon: 'شريطي', stick: 'عصي', sphere: 'كرات' };

function MolViewer({ mol }: { mol: Mol }) {
    const box = React.useRef<HTMLDivElement>(null);
    const view = React.useRef<any>(null); // eslint-disable-line @typescript-eslint/no-explicit-any
    const [state, setState] = React.useState<'load' | 'ok' | 'err'>('load');
    const [kind, setKind] = React.useState<Kind>('cartoon');
    const [spin, setSpin] = React.useState(false);

    /* One viewer (one WebGL context) for the life of the page; models are swapped inside it. */
    React.useEffect(() => () => {
        const v = view.current; view.current = null;
        try { v?.spin(false); v?.clear(); v?.getCanvas?.()?.getContext?.('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext(); } catch { /* ignore */ }
    }, []);

    React.useEffect(() => {
        let dead = false; setState('load');
        (async () => {
            try {
                const [lib, txt] = await Promise.all([
                    import('3dmol'),
                    fetch(`https://files.rcsb.org/download/${mol.id}.pdb`).then((r) => { if (!r.ok) throw new Error('http'); return r.text(); }),
                ]);
                if (dead || !box.current) return;
                const L = ((lib as any).default && (lib as any).default.createViewer ? (lib as any).default : lib) as any; // eslint-disable-line @typescript-eslint/no-explicit-any
                if (!view.current) view.current = L.createViewer(box.current, { backgroundColor: '#f4f6f3' });
                const v = view.current; v.clear(); v.addModel(txt, 'pdb'); setState('ok');
            } catch { if (!dead) setState('err'); }
        })();
        return () => { dead = true; };
    }, [mol.id]);

    React.useEffect(() => {
        const v = view.current; if (!v || state !== 'ok') return;
        if (kind === 'cartoon') v.setStyle({}, { cartoon: { color: 'spectrum' } });
        else if (kind === 'stick') v.setStyle({}, { stick: { radius: 0.15 } });
        else v.setStyle({}, { sphere: { scale: 0.35 } });
        v.zoomTo(); v.render();
    }, [kind, state, mol.id]);
    /* Spin only while the user asked for it AND the viewer is on screen and the tab is visible. */
    const [onScreen, setOnScreen] = React.useState(true);
    React.useEffect(() => {
        const el = box.current; if (!el) return;
        const vis = () => setOnScreen(!document.hidden && seen.current);
        const seen = { current: true };
        const io = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver((es) => { seen.current = es[0].isIntersecting; vis(); }, { threshold: 0.05 }) : null;
        io?.observe(el); document.addEventListener('visibilitychange', vis);
        return () => { io?.disconnect(); document.removeEventListener('visibilitychange', vis); };
    }, []);
    React.useEffect(() => { const v = view.current; if (!v || state !== 'ok') return; if (spin && onScreen) v.spin('y', 0.6); else v.spin(false); }, [spin, onScreen, state, mol.id]);

    return <div>
        <div className="azu-3d-stage" role="img" aria-label={mol.en}>
            <div className="azu-3d-gl" ref={box} />
            {state === 'load' && <span className="azu-3d-msg">جارٍ التحميل...</span>}
            {state === 'err' && <span className="azu-3d-msg">تعذر تحميل المجسم الآن. جرّب تاني بعد شوية.</span>}
        </div>
        <div className="azu-pl-ctl">
            {KIND.map((k) => <button key={k} type="button" className={'azu-pl-btn' + (kind === k ? '' : ' is-ghost')} onClick={() => setKind(k)}>{KIND_AR[k]}</button>)}
            <button type="button" className="azu-pl-btn is-ghost" onClick={() => setSpin((s) => !s)}>{spin ? 'إيقاف الدوران' : 'دوران'}</button>
        </div>
    </div>;
}

function CraftViewer({ c }: { c: Craft }) {
    const [rotate, setRotate] = React.useState(false);
    const [ready, setReady] = React.useState(false);
    const [err, setErr] = React.useState(false);
    const ref = React.useRef<HTMLElement | null>(null);
    React.useEffect(() => { let d = false; import('@google/model-viewer').then(() => { if (!d) setReady(true); }).catch(() => setErr(true)); return () => { d = true; }; }, []);
    React.useEffect(() => {
        const el = ref.current; if (!el) return; setErr(false);
        const bad = () => setErr(true); el.addEventListener('error', bad); return () => el.removeEventListener('error', bad);
    }, [ready, c.f]);
    return <div className="azu-3d-stage">
        {ready && React.createElement('model-viewer', { key: c.f, ref, src: NASA(c.f), alt: c.en, 'camera-controls': '', ...(rotate ? { 'auto-rotate': '' } : {}), exposure: '1', style: { width: '100%', height: '100%', background: '#f4f6f3' } })}
        {(!ready || err) && <span className="azu-3d-msg">{err ? 'تعذر تحميل المجسم الآن. جرّب تاني بعد شوية.' : 'جارٍ التحميل...'}</span>}
        <button type="button" className="azu-pl-btn is-ghost azu-3d-rot" onClick={() => setRotate((r) => !r)}>{rotate ? 'إيقاف الدوران' : 'دوران'}</button>
    </div>;
}

export function Models3DPage() {
    const [tab, setTab] = React.useState<'mol' | 'space'>('mol');
    const [mi, setMi] = React.useState(0);
    const [ci, setCi] = React.useState(0);
    const m = MOLS[mi], c = CRAFT[ci];
    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: 'Home', to: '/' }, { label: 'Tools', to: '/tools' }, { label: '3D Models' }]} />
        <div className="azu-kicker">3D MODELS</div>
        <h1 className="azu-title">المجسمات ثلاثية الأبعاد</h1>
        <p className="azu-lead">لف المجسم بإصبعك أو بالماوس، وكبّر وصغّر. جزيئات حقيقية من قاعدة بيانات البروتين، ومجسمات مركبات ومراصد من ناسا.</p>
        <div className="azu-pl-ctl" dir="rtl">
            <button type="button" className={'azu-pl-btn' + (tab === 'mol' ? '' : ' is-ghost')} onClick={() => setTab('mol')}>جزيئات حيوية</button>
            <button type="button" className={'azu-pl-btn' + (tab === 'space' ? '' : ' is-ghost')} onClick={() => setTab('space')}>الفضاء (ناسا)</button>
        </div>
        {tab === 'mol' ? <>
            <MolViewer mol={m} />
            <div className="azu-3d-pick" dir="rtl">{MOLS.map((x, i) => <button key={x.id} type="button" className={'azu-3d-chip' + (i === mi ? ' is-on' : '')} onClick={() => setMi(i)}>{x.ar}</button>)}</div>
            <div className="azu-3d-info" dir="rtl"><h3>{m.ar} <span dir="ltr">· {m.en}</span></h3><p>{m.note}</p>
                <p className="azu-pt-note">رقم الإدخال في قاعدة بيانات البروتين: <b dir="ltr">{m.id}</b> · الدقة: <span dir="ltr">{m.res} Å</span> · <a href={`https://www.rcsb.org/structure/${m.id}`} target="_blank" rel="noopener noreferrer">المصدر في RCSB</a></p></div>
        </> : <>
            <CraftViewer c={c} />
            <div className="azu-3d-pick" dir="rtl">{CRAFT.map((x, i) => <button key={x.f} type="button" className={'azu-3d-chip' + (i === ci ? ' is-on' : '')} onClick={() => setCi(i)}>{x.ar}</button>)}</div>
            <div className="azu-3d-info" dir="rtl"><h3>{c.ar} <span dir="ltr">· {c.en}</span></h3><p>{c.note}</p>
                <p className="azu-pt-note">حجم الملف تقريبًا {c.mb} ميجابايت وبيتحمل لما تفتح المجسم بس.</p></div>
        </>}
        <p className="azu-pt-note" dir="rtl">المصادر: بيانات الجزيئات من <a href="https://www.rcsb.org" target="_blank" rel="noopener noreferrer">RCSB Protein Data Bank</a> (بيانات مفتوحة CC0). مجسمات الفضاء من <a href="https://github.com/nasa/NASA-3D-Resources" target="_blank" rel="noopener noreferrer">NASA 3D Resources</a> (ناسا تنشرها مجانًا وبدون حقوق نشر). الأسماء العربية والملاحظات القصيرة كتبناها ولم يراجعها متخصص بعد.</p>
    </section>;
}
