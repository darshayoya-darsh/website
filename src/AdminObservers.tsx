/* شاشة «إضافة مراقب»: مراقب واحد لمسؤولية واحدة، والمنصب هو اللي بيحدد الصلاحيات.
   مفيش تشيك بوكس تابات هنا: التابات بتتحسب من المسؤولية/المنصب، والصلاحيات من المنصب.
   الأساس المعتمد من مصطفى: مقرر أسرة (نشر/تعديل/حذف/موافقة) · مقرر مساعد (نشر/تعديل بدون حذف)
   · أمين لجنة (لجنته بس) · أمين مساعد (يبعت للاعتماد). */
import React from 'react';
import { addGrant, myGrants, removeGrant, setGrantActivityFlags, setGrantPosition } from './admin';
import { rest } from './api';
import { getAuth } from './auth';
import { ConfirmDialog } from './ConfirmDialog';
import { TOOLS } from './tools';
import type { Grant } from './admin';
import { FACULTIES } from './data';
import { COMMITTEES, committeeLabel } from './newtabs';
import { pickLang, cityLabel } from './labels';

type Duty = 'community' | 'alumni' | 'activities' | 'tools';

export type Position = {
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
export const POSITIONS: Position[] = [
    { id: 'head', ar: 'مقرر أسرة', en: 'Family head', committee: null, publish: true, remove: true, review: true, submit: false },
    { id: 'deputy', ar: 'مقرر مساعد الأسرة', en: 'Family deputy head', committee: null, publish: true, remove: false, review: false, submit: false },
    ...COMMITTEES.flatMap((c) => ([
        { id: `${c.id}_lead`, ar: `أمين ${c.ar}`, en: `${c.en} secretary`, committee: c.id, publish: true, remove: false, review: false, submit: false },
        { id: `${c.id}_dep`, ar: `أمين مساعد ${c.ar}`, en: `${c.en} assistant secretary`, committee: c.id, publish: false, remove: false, review: false, submit: true },
    ] as Position[])),
];

/* الأدوات اللي ممكن يكون عليها مراقب — نفس معرّفات تاب الأدوات في اللوحة. */
/* بند ١٤: القايمة من نفس مصدر الموقع (tools.ts) مش ليستة مكتوبة بالإيد. */
const TOOL_ITEMS: { id: string; ar: string; en: string }[] = TOOLS.map((t) => ({ id: t.id, ar: t.titleAr, en: t.title }));

/* صلاحيات المنصب في صف واحد — نفس الشكل اللي بيتحفظ في admin_grants. */
/* ٣٠ ديسمبر: can_delete مش عمود في الجدول أصلًا (admin.ts بيسيبه بره الـselect
   لنفس السبب) — ولو اتبعت في PATCH بيرجع 400 و«تعديل المنصب» يفشل كل مرة.
   الحذف في المنصة بيمشي مع النشر، مش بعلم لوحده. */
export const positionRights = (p: Position) => ({
    can_create: true,
    can_review: p.review,
    can_publish: p.publish,
});

/* مناصب ممكن تكون على الصف ده: على مستوى الأسرة أو على لجنته. */
const posOptionsFor = (g: Grant): Position[] =>
    POSITIONS.filter((p) => (String(g.scope) === 'faculty' ? p.committee === null : p.committee === (g.committee || '')));
const posFor = (g: Grant): Position => {
    const list = posOptionsFor(g);
    /* المطابقة بالنشر والاعتماد بس — can_delete مش موجود في الجدول، فمينفعش يفرّق. */
    return list.find((p) => p.publish === !!g.can_publish && p.review === !!g.can_review)
        || list[0] || POSITIONS[0];
};
const facOf = (id: string | null | undefined) => FACULTIES.find((f) => f.id === id);
const facultyLabelEn = (id: string) => (facOf(id)?.en || id);
const facultyLabelAr = (id: string) => (facOf(id)?.ar || id);
const posName = (p: Position) => pickLang(p.en, p.ar);
const posRightsText = (p: Position) => [
    p.publish ? pickLang('publishes', 'ينشر') : pickLang('sends for approval', 'يبعت للاعتماد'),
    pickLang('edits', 'يعدل'),
    p.remove ? pickLang('deletes', 'يحذف') : null,
    p.review ? pickLang('approves join requests', 'يوافق على طلبات الانضمام') : null,
].filter(Boolean).join(' · ');

const DUTIES: { id: Duty; ar: string; en: string; tab: string; noteAr: string; noteEn: string; blocked?: boolean }[] = [
    { id: 'community', ar: 'مراقب المجتمع', en: 'Community observer', tab: 'community', noteAr: 'جروبات المجتمع وروابطها والبلاغات.', noteEn: 'Community groups, their links and reports.' },
    { id: 'alumni', ar: 'مراقب الخريجين', en: 'Graduates observer', tab: 'alumadm', noteAr: 'تاب الخريجين كله: الدليل والموافقات وطلبات التواصل.', noteEn: 'The whole graduates tab: directory, approvals, contact requests.' },
    { id: 'activities', ar: 'مراقب الأنشطة', en: 'Activities observer', tab: 'actadm', noteAr: 'أنشطة كليته، والمنصب بيحدد لجنته وصلاحياته.', noteEn: 'His faculty activities; the position sets his committee and rights.' },
    /* ٢٩ ديسمبر: التعيين موقوف بقرار مصطفى — تاب الأدوات في اللوحة عرض فقط،
       فمنصب من غير إجراء بيفتح باب صلاحيات وهمية. */
    { id: 'tools', ar: 'مراقب الأدوات', en: 'Tools observer', tab: 'tools', blocked: true,
      noteAr: 'موقوف مؤقتًا: تاب الأدوات في اللوحة للعرض بس، فمفيش إجراء للمراقب هنا لحد ما تتبني شاشات تحرير.',
      noteEn: 'Paused for now: the Tools tab in the panel is read-only, so there is nothing for an observer to do until editing screens exist.' },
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
                    /* ٣٠ ديسمبر: العمود faculty مش بيقبل NULL على الحي ولا على التجريبي،
                       والصفوف القديمة متسجلة '' — فبنبعت '' مش null. */
                    faculty: '' as string,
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
                faculty: '' as string,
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
    const ready = duty !== 'tools' && email.includes('@') && (!needFaculty || !!faculty) && (!needCommittee || !!pos.committee);

    /* ٢٨ ديسمبر (بند ١٥): قايمة المناصب الحالية تحت الفورم، عشان السوبر أدمن يتأكد من
       الإضافة في نفس المكان بدل ما يروح شاشة تانية. */
    const [current, setCurrent] = React.useState<Grant[] | null>(null);
    /* ٢٩ ديسمبر (بند ١٦): تعديل منصب بعد الإنشاء. */
    const [postEdit, setPostEdit] = React.useState<number | null>(null);
    const [postDraft, setPostDraft] = React.useState('');
    /* ٣٠ ديسمبر: إزالة من المنصب. مفيش حد بيشيل منصبه هو — والقاعدة بترفضها كمان. */
    const [rmId, setRmId] = React.useState(0);
    const myEmail = (getAuth()?.user.email || '').trim().toLowerCase();
    const removeRow = async (id: number) => {
        setBusy(true); setErr(''); setOk('');
        try {
            await removeGrant(id);
            setOk(pickLang('Removed from the position.', 'اتشال من المنصب.'));
            setRmId(0);
            reloadCurrent();
        } catch {
            setErr(pickLang('Could not remove. Try again.', 'مش قادرين نشيله. جرّب تاني.'));
        } finally { setBusy(false); }
    };
    /* القايمة محتاجة can_create/can_review/can_delete عشان تعرف المنصب الحالي،
       وmyGrants مش بتقراهم — بنقرا الصفوف كاملة هنا، ولو القاعدة قديمة نرجع لـmyGrants. */
    const reloadCurrent = React.useCallback(() => {
        rest('/admin_grants?select=id,email,kind,scope,faculty,committee,can_create,can_publish,can_review,can_delete&order=created_at.desc&limit=200')
            .then((r) => r.json())
            .then((rows) => {
                const list = (Array.isArray(rows) ? rows : []) as Grant[];
                setCurrent(list.filter((r) => r.kind === 'family_officer'));
            })
            .catch(() => { myGrants().then((rows) => setCurrent(rows.filter((r) => r.kind === 'family_officer'))).catch(() => setCurrent([])); });
    }, []);
    React.useEffect(() => { reloadCurrent(); }, [reloadCurrent]);

    /* ٣٠ ديسمبر: منصب واحد لكل شخص. المفتاح هو نفس المفتاح اللي القاعدة بتمنع بيه
       التكرار (فهرس admin_grants_one_position)، عشان الرسالة والمنع يبقوا حاجة واحدة. */
    const positionKey = (g: Record<string, unknown>) => [
        String(g.email ?? '').trim().toLowerCase(),
        String(g.kind ?? ''), String(g.scope ?? ''),
        String(g.faculty ?? ''), String(g.committee ?? ''),
        String(g.section ?? ''), String(g.item ?? ''),
    ].join('|');
    /* اسم المنصب من الصف نفسه، مش من أوّل منصب في القايمة: مراقب المجتمع مش
       «مقرر أسرة»، والرسالة لازم تقول اللي اتكرر بالظبط. */
    const whereText = (g: Grant) => {
        const fac = g.faculty ? pickLang(facultyLabelEn(g.faculty), facultyLabelAr(g.faculty)) : null;
        if (g.kind === 'family_officer') {
            return [posName(posFor(g)), g.committee ? committeeLabel(g.committee) : null, fac].filter(Boolean).join(' · ');
        }
        const d = DUTIES.find((x) => x.id === g.section);
        const t = g.item ? TOOL_ITEMS.find((x) => x.id === g.item) : null;
        return [d ? pickLang(d.en, d.ar) : (g.section || ''), t ? pickLang(t.en, t.ar) : null].filter(Boolean).join(' · ');
    };
    /* طريق التغيير بيختلف: منصب الأسرة بيتعدل من القايمة تحت، ومراقب تاب بيتشال
       من «إضافة مشرف» ويتضاف من جديد. */
    const changeHint = (g: Grant) => (g.kind === 'family_officer'
        ? pickLang('To change it, use «Change position» in the current positions list below.', 'لو عايز تغيّره، استخدم «تعديل المنصب» في قائمة المناصب تحت.')
        : pickLang('To change it, remove it from «Add an admin» first, then add it again.', 'لو عايز تغيّره، امسحه من «إضافة مشرف» الأول وبعدها ضيفه من جديد.'));
    const dupText = (g: Grant) => pickLang(
        `${(g.email || '').trim()} already holds this exact position: ${whereText(g)}. It cannot be added twice. ${changeHint(g)}`,
        `${(g.email || '').trim()} متضاف بالفعل على نفس المنصب: ${whereText(g)}. مش هينفع يتضاف مرتين. ${changeHint(g)}`,
    );

    const add = async () => {
        if (!ready || busy) return;
        setErr(''); setOk(''); setBusy(true);
        try {
            /* السؤال قبل الكتابة: نفس الشخص بنفس المنصب ميتضافش تاني. */
            const key = positionKey(plan.row as unknown as Record<string, unknown>);
            const rows = await rest('/admin_grants?select=id,email,kind,scope,faculty,committee,section,item&limit=1000').then((r) => r.json());
            const dup = (Array.isArray(rows) ? rows as Grant[] : [])
                .find((r) => positionKey(r as unknown as Record<string, unknown>) === key);
            if (dup) { setErr(dupText(dup)); return; }
            await addGrant({ ...(plan.row as Record<string, unknown>), tabs: plan.tabs } as never);
            setOk(pickLang('Observer added.', 'المراقب اتضاف.'));
            setEmail('');
            reloadCurrent();
        } catch (e) {
            /* القاعدة بترفض التكرار بنفسها (فهرس فريد) — نفس الرسالة بالحرف. */
            const raw = String(e).toLowerCase();
            if (raw.includes('23505') || raw.includes('duplicate key')) {
                const again = (current || []).find((r) => positionKey(r as unknown as Record<string, unknown>) === positionKey(plan.row as unknown as Record<string, unknown>));
                setErr(again ? dupText(again) : pickLang('This email already holds this exact position. It cannot be added twice.', 'الإيميل ده متضاف بالفعل على نفس المنصب. مش هينفع يتضاف مرتين.'));
            } else setErr(pickLang('Could not add. Try again.', 'مش قادرين نضيف. جرّب تاني.'));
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
                {DUTIES.map((d) => <label key={d.id} className="azu-check" style={{ alignItems: 'flex-start', opacity: d.blocked ? 0.65 : 1 }}>
                    <input type="radio" name="obs-duty" checked={duty === d.id} disabled={d.blocked} onChange={() => setDuty(d.id)} />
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
                        {posName(posFor(g))}
                        {g.committee ? ` · ${committeeLabel(g.committee)}` : ''}{g.faculty ? ` — ${pickLang(facultyLabelEn(g.faculty), facultyLabelAr(g.faculty))}` : ''}
                    </span>
                    <span className="azu-admin-row-meta" dir="auto">{posRightsText(posFor(g))}</span>
                </div>
                <div className="azu-admin-row-actions">
                    <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy || posOptionsFor(g).length === 0}
                        onClick={() => { setPostEdit(g.id); setPostDraft(posFor(g).id); setErr(''); setOk(''); }}>{pickLang('Change position', 'تعديل المنصب')}</button>
                    <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy}
                        onClick={async () => {
                            setBusy(true); setErr(''); setOk('');
                            try { await setGrantActivityFlags(g.id, { publish: !g.can_publish }); reloadCurrent(); }
                            catch { setErr(pickLang('Could not change publishing. Try again.', 'مش قادرين نغيّر صلاحية النشر. جرّب تاني.')); }
                            finally { setBusy(false); }
                        }}>{g.can_publish ? pickLang('Withdraw publishing', 'اسحب النشر') : pickLang('Allow publishing', 'اسمح بالنشر')}</button>
                    {g.email.trim().toLowerCase() === myEmail
                        ? <span className="azu-admin-note" style={{ margin: 0 }}>{pickLang('Your own position is not removed from here.', 'منصبك انت مش بيتشال من هنا.')}</span>
                        : <button type="button" className="azu-btn azu-btn-danger azu-btn-sm" disabled={busy}
                            onClick={() => { setRmId(g.id); setErr(''); setOk(''); }}>{pickLang('Remove from the position', 'إزالة من المنصب')}</button>}
                </div>
                {postEdit === g.id && <div className="azu-admin-card" style={{ marginTop: 10 }}>
                    <label className="azu-field">{pickLang('Position', 'المنصب')}
                        <select className="azu-input" value={postDraft} onChange={(e) => setPostDraft(e.target.value)}>
                            {posOptionsFor(g).map((p) => <option key={p.id} value={p.id}>{posName(p)}</option>)}
                        </select>
                    </label>
                    <p className="azu-admin-note">{pickLang('Permissions from this position: ', 'صلاحيات المنصب ده: ')}{posRightsText(POSITIONS.find((p) => p.id === postDraft) || posFor(g))}</p>
                    <div className="azu-admin-row-actions">
                        <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busy} onClick={async () => {
                            const p = POSITIONS.find((x) => x.id === postDraft);
                            if (!p) return;
                            setBusy(true); setErr(''); setOk('');
                            try {
                                await setGrantPosition(g.id, { scope: p.committee ? 'committee' : 'faculty', committee: p.committee, ...positionRights(p) });
                                setOk(pickLang('Position updated.', 'المنصب اتحدث.')); setPostEdit(null); reloadCurrent();
                            } catch { setErr(pickLang('Could not change the position. Try again.', 'مش قادرين نغيّر المنصب. جرّب تاني.')); }
                            finally { setBusy(false); }
                        }}>{pickLang('Save position', 'حفظ المنصب')}</button>
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setPostEdit(null)}>{pickLang('Cancel', 'إلغاء')}</button>
                    </div>
                </div>}
            </div>)}
        </div>}

        {rmId !== 0 && (() => {
            const row = (current || []).find((x) => x.id === rmId);
            if (!row) return null;
            return <ConfirmDialog
                title={pickLang('Remove from the position', 'إزالة من المنصب')}
                text={pickLang(
                    `${row.email} will be removed from ${whereText(row)}. Their permissions are withdrawn immediately, and this cannot be undone.`,
                    `${row.email} هيتشال من منصب ${whereText(row)}. صلاحياته هتتسحب فورًا، ومفيش رجوع بعد كده.`,
                )}
                confirmLabel={pickLang('Confirm removal', 'تأكيد الإزالة')}
                busy={busy}
                onConfirm={() => removeRow(rmId)}
                onCancel={() => setRmId(0)} />;
        })()}

    </div>;
}
