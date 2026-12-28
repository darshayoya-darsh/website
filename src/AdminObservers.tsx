/* شاشة «إضافة مراقب»: مراقب واحد لمسؤولية واحدة، والمنصب هو اللي بيحدد الصلاحيات.
   مفيش تشيك بوكس تابات هنا: التابات بتتحسب من المسؤولية/المنصب، والصلاحيات من المنصب.
   الأساس المعتمد من مصطفى: مقرر أسرة (نشر/تعديل/حذف/موافقة) · مقرر مساعد (نشر/تعديل بدون حذف)
   · أمين لجنة (لجنته بس) · أمين مساعد (يبعت للاعتماد). */
import React from 'react';
import { addGrant, myGrants, setGrantActivityFlags } from './admin';
import type { Grant } from './admin';
import { FACULTIES } from './data';
import { COMMITTEES } from './newtabs';
import { pickLang, cityLabel } from './labels';

type Duty = 'community' | 'alumni' | 'activities' | 'tools';

type Position = {
    id: string;
    ar: string;
    en: string;
    committee: string | null;      // null = على مستوى الأسرة كلها
    publish: boolean;
    remove: boolean;
    review: boolean;
    submit: boolean;               // يبعت للاعتماد بدل ما ينشر
};

/* مناصب الأسرة: مقرر ومقرر مساعد على مستوى الكلية، وأمين/أمين مساعد لكل لجنة. */
const POSITIONS: Position[] = [
    { id: 'head', ar: 'مقرر أسرة', en: 'Family head', committee: null, publish: true, remove: true, review: true, submit: false },
    { id: 'deputy', ar: 'مقرر مساعد الأسرة', en: 'Family deputy head', committee: null, publish: true, remove: false, review: false, submit: false },
    ...COMMITTEES.flatMap((c) => ([
        { id: `${c.id}_lead`, ar: `أمين ${c.ar}`, en: `${c.en} secretary`, committee: c.id, publish: true, remove: false, review: false, submit: false },
        { id: `${c.id}_dep`, ar: `أمين مساعد ${c.ar}`, en: `${c.en} assistant secretary`, committee: c.id, publish: false, remove: false, review: false, submit: true },
    ] as Position[])),
];

/* الأدوات اللي ممكن يكون عليها مراقب — نفس معرّفات تاب الأدوات في اللوحة. */
const TOOL_ITEMS: { id: string; ar: string; en: string }[] = [
    { id: 'dictionary', ar: 'المعجم', en: 'Dictionary' },
    { id: 'grapher', ar: 'الجرافر', en: 'Grapher' },
    { id: 'deck', ar: 'صانع العروض', en: 'Deck maker' },
    { id: 'planner', ar: 'المخطط', en: 'Planner' },
    { id: 'calculator', ar: 'الحاسبة', en: 'Calculator' },
    { id: 'periodic', ar: 'الجدول الدوري', en: 'Periodic table' },
    { id: 'microscope', ar: 'الميكروسكوب', en: 'Microscope' },
    { id: 'sky', ar: 'السماء', en: 'Sky' },
    { id: 'models', ar: 'المجسمات', en: '3D models' },
    { id: 'study', ar: 'مساعد المذاكرة', en: 'Study helper' },
];

const DUTIES: { id: Duty; ar: string; en: string; tab: string; noteAr: string; noteEn: string }[] = [
    { id: 'community', ar: 'مراقب المجتمع', en: 'Community observer', tab: 'community', noteAr: 'جروبات المجتمع وروابطها والبلاغات.', noteEn: 'Community groups, their links and reports.' },
    { id: 'alumni', ar: 'مراقب الخريجين', en: 'Graduates observer', tab: 'alumadm', noteAr: 'تاب الخريجين كله: الدليل والموافقات وطلبات التواصل.', noteEn: 'The whole graduates tab: directory, approvals, contact requests.' },
    { id: 'activities', ar: 'مراقب الأنشطة', en: 'Activities observer', tab: 'actadm', noteAr: 'أنشطة كليته، والمنصب بيحدد لجنته وصلاحياته.', noteEn: 'His faculty activities; the position sets his committee and rights.' },
    { id: 'tools', ar: 'مراقب الأدوات', en: 'Tools observer', tab: 'tools', noteAr: 'الأداة اللي يختارها بس: محتواها وإعداداتها.', noteEn: 'Only the tool he picks: its content and settings.' },
];

export function AdminObservers() {
    const [duty, setDuty] = React.useState<Duty>('community');
    const [email, setEmail] = React.useState('');
    const [faculty, setFaculty] = React.useState('');
    const [position, setPosition] = React.useState('head');
    const [tool, setTool] = React.useState(TOOL_ITEMS[0].id);
    const [busy, setBusy] = React.useState(false);
    const [err, setErr] = React.useState('');
    const [ok, setOk] = React.useState('');
    const dutyDef = DUTIES.find((d) => d.id === duty)!;
    const pos = POSITIONS.find((p) => p.id === position) || POSITIONS[0];
    const toolDef = TOOL_ITEMS.find((x) => x.id === tool) || TOOL_ITEMS[0];

    /* الحساب كله في مكان واحد: من المسؤولية والمنصب لصف admin_grants. */
    const plan = React.useMemo(() => {
        const tabs = [dutyDef.tab];
        if (duty === 'activities') {
            const c = pos.committee;
            return {
                tabs,
                row: {
                    email: email.trim().toLowerCase(),
                    kind: 'family_officer',
                    scope: c ? 'committee' : 'faculty',
                    faculty,
                    committee: c,
                    section: 'activities',
                    item: null as string | null,
                    perms: 'full' as const,
                    can_create: true,
                    can_review: pos.review,
                    can_publish: pos.publish,
                },
            };
        }
        if (duty === 'tools') {
            return {
                tabs,
                row: {
                    email: email.trim().toLowerCase(),
                    kind: 'tab_admin',
                    scope: 'item',
                    faculty: null as string | null,
                    committee: null as string | null,
                    section: 'tools',
                    item: toolDef.id,
                    perms: 'full' as const,
                    can_create: true,
                    can_review: false,
                    can_publish: true,
                },
            };
        }
        return {
            tabs,
            row: {
                email: email.trim().toLowerCase(),
                kind: 'tab_admin',
                scope: 'section',
                faculty: null as string | null,
                committee: null as string | null,
                section: duty,
                item: null as string | null,
                perms: 'full' as const,
                can_create: true,
                can_review: duty === 'alumni',
                can_publish: true,
            },
        };
    }, [duty, email, faculty, pos, toolDef, dutyDef]);

    const needFaculty = duty === 'activities';
    const needCommittee = duty === 'activities' && !!pos.committee;
    const ready = email.includes('@') && (!needFaculty || !!faculty) && (!needCommittee || !!pos.committee);

    /* ٢٨ ديسمبر (بند ١٥): قايمة المناصب الحالية تحت الفورم، عشان السوبر أدمن يتأكد من
       الإضافة في نفس المكان بدل ما يروح شاشة تانية. */
    const [current, setCurrent] = React.useState<Grant[] | null>(null);
    const reloadCurrent = React.useCallback(() => {
        myGrants().then((rows) => setCurrent(rows.filter((r) => r.kind === 'family_officer'))).catch(() => setCurrent([]));
    }, []);
    React.useEffect(() => { reloadCurrent(); }, [reloadCurrent]);

    const add = async () => {
        if (!ready || busy) return;
        setErr(''); setOk(''); setBusy(true);
        try {
            await addGrant({ ...(plan.row as Record<string, unknown>), tabs: plan.tabs } as never);
            setOk(pickLang('Observer added.', 'المراقب اتضاف.'));
            setEmail('');
            reloadCurrent();
        } catch {
            setErr(pickLang('Could not add. Try again.', 'مش قادرين نضيف. جرّب تاني.'));
        } finally { setBusy(false); }
    };

    const rights = (p: Position) => [
        p.publish ? pickLang('publish', 'ينشر') : pickLang('submits for approval', 'يبعت للاعتماد'),
        pickLang('edits', 'يعدل'),
        p.review ? pickLang('approves join requests and reports', 'يوافق على طلبات الانضمام والبلاغات') : null,
    ].filter(Boolean).join(' · ');

    return <div className="azu-admin-card" dir="auto">
        <h3 className="azu-admin-h">{pickLang('Add an observer', 'إضافة مراقب')}</h3>
        <p className="azu-admin-note">{pickLang(
            'An observer looks after one part of the site only. Pick the responsibility, then the position: the position itself sets the permissions.',
            'المراقب بيشرف على جزء واحد بس من الموقع. اختار المسؤولية، وبعدها المنصب: المنصب نفسه هو اللي بيحدد الصلاحيات.',
        )}</p>

        <label className="azu-field">{pickLang('Observer email', 'إيميل المراقب')}
            <input className="azu-input" type="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder={pickLang('Observer email', 'إيميل المراقب')} />
        </label>

        <div className="azu-field">{pickLang('Responsibility (one only)', 'المسؤولية (واحدة بس)')}
            <div style={{ display: 'grid', gap: 6 }}>
                {DUTIES.map((d) => <label key={d.id} className="azu-check" style={{ alignItems: 'flex-start' }}>
                    <input type="radio" name="obs-duty" checked={duty === d.id} onChange={() => setDuty(d.id)} />
                    <span><strong>{pickLang(d.en, d.ar)}</strong><br /><span className="azu-admin-note" style={{ margin: 0 }}>{pickLang(d.noteEn, d.noteAr)}</span></span>
                </label>)}
            </div>
        </div>

        {duty === 'activities' && <>
            <label className="azu-field">{pickLang('Faculty', 'الكلية')}
                <select className="azu-input" value={faculty} onChange={(e) => setFaculty(e.target.value)}>
                    <option value="">{pickLang('Choose the faculty…', 'اختار الكلية…')}</option>
                    {FACULTIES.map((f) => <option key={f.id} value={f.id}>{pickLang(f.en, f.ar)} — {cityLabel(f.city)}</option>)}
                </select>
            </label>
            <label className="azu-field">{pickLang('Position', 'المنصب')}
                <select className="azu-input" value={position} onChange={(e) => setPosition(e.target.value)}>
                    {POSITIONS.map((p) => <option key={p.id} value={p.id}>{pickLang(p.en, p.ar)}</option>)}
                </select>
            </label>
            <p className="azu-admin-note">{pickLang('Permissions from this position: ', 'صلاحيات المنصب ده: ')}{rights(pos)}</p>
        </>}

        {duty === 'tools' && <label className="azu-field">{pickLang('Tool', 'الأداة')}
            <select className="azu-input" value={tool} onChange={(e) => setTool(e.target.value)}>
                {TOOL_ITEMS.map((x) => <option key={x.id} value={x.id}>{pickLang(x.en, x.ar)}</option>)}
            </select>
        </label>}

        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        {ok && <p className="azu-admin-note" style={{ fontWeight: 600 }}>{ok}</p>}
        {!ready && <p className="azu-admin-err" role="alert">{pickLang('Still needed: ', 'لسه ناقص: ')}{[
            !email.includes('@') && pickLang('the observer email', 'إيميل المراقب'),
            needFaculty && !faculty && pickLang('the faculty', 'الكلية'),
        ].filter(Boolean).join(pickLang(' · ', ' · '))}</p>}

        <button type="button" className="azu-btn azu-btn-primary" disabled={!ready || busy} onClick={add}>
            {busy ? pickLang('Adding…', 'بيتضاف…') : pickLang('Add observer', 'إضافة مراقب')}
        </button>

        {current && current.length > 0 && <div className="azu-admin-grants" style={{ marginTop: 16 }}>
            <h4 className="azu-admin-h" style={{ fontSize: 15 }}>{pickLang('Current positions', 'المناصب الحالية')} ({current.length})</h4>
            {current.map((g) => <div key={g.id} className="azu-admin-row">
                <div className="azu-admin-row-main">
                    <span className="azu-admin-row-title" dir="ltr">{g.email}</span>
                    <span className="azu-admin-row-meta" dir="auto">
                        {String(g.scope) === 'committee' ? pickLang('Committee secretary', 'أمين لجنة') : pickLang('Family officer', 'مقرر أسرة')}
                        {g.committee ? ` · ${g.committee}` : ''}{g.faculty ? ` · ${g.faculty}` : ''}
                        {' · '}{g.can_publish ? pickLang('publishes', 'ينشر') : pickLang('submits for approval', 'يبعت للاعتماد')}
                    </span>
                </div>
                <div className="azu-admin-row-actions">
                    <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy}
                        onClick={async () => {
                            setBusy(true); setErr(''); setOk('');
                            try { await setGrantActivityFlags(g.id, { publish: !g.can_publish }); reloadCurrent(); }
                            catch { setErr(pickLang('Could not change publishing. Try again.', 'مش قادرين نغيّر صلاحية النشر. جرّب تاني.')); }
                            finally { setBusy(false); }
                        }}>{g.can_publish ? pickLang('Withdraw publishing', 'اسحب النشر') : pickLang('Allow publishing', 'اسمح بالنشر')}</button>
                </div>
            </div>)}
        </div>}

    </div>;
}
