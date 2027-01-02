/* شاشة «إضافة مراقب»: مراقب واحد لمسؤولية واحدة، والمنصب هو اللي بيحدد الصلاحيات.
   مفيش تشيك بوكس تابات هنا: التابات بتتحسب من المسؤولية/المنصب، والصلاحيات من المنصب.
   الأساس المعتمد من مصطفى: مقرر أسرة (نشر/تعديل/حذف/موافقة) · مقرر مساعد (نشر/تعديل بدون حذف)
   · أمين لجنة (لجنته بس) · أمين مساعد (يبعت للاعتماد). */
import React from 'react';
import { addGrant, addScopedSuper, myGrants, setGrantActivityFlags, setGrantPosition, removeGrant, positionNames } from './admin';
import { rest } from './api';
import { TOOLS } from './tools';
import type { Grant } from './admin';
import { FACULTIES } from './data';
import { COMMITTEES, committeeLabel } from './newtabs';
import { ConfirmDialog } from './ConfirmDialog';
import { TAB_DEFS } from './AdminPage';
import { pickLang, cityLabel } from './labels';

type Duty = 'community' | 'alumni' | 'activities' | 'tools' | 'super';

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
export const positionRights = (p: Position) => ({
    can_create: true,
    can_review: p.review,
    can_publish: p.publish,
    can_delete: p.remove,
});

/* مناصب ممكن تكون على الصف ده: على مستوى الأسرة أو على لجنته. */
const posOptionsFor = (g: Grant): Position[] =>
    POSITIONS.filter((p) => (String(g.scope) === 'faculty' ? p.committee === null : p.committee === (g.committee || '')));
const posFor = (g: Grant): Position => {
    const list = posOptionsFor(g);
    /* ٣١ ديسمبر: لو الصف محفوظ بمعرّف المنصب، هو المصدر — مش استنتاج من الصلاحيات. */
    const byId = list.find((p) => p.id === (g as Grant & { position?: string | null }).position);
    if (byId) return byId;
    return list.find((p) => p.publish === !!g.can_publish && p.remove === !!g.can_delete && p.review === !!g.can_review)
        || list[0] || POSITIONS[0];
};
const facOf = (id: string | null | undefined) => FACULTIES.find((f) => f.id === id);
const facultyLabelEn = (id: string) => (facOf(id)?.en || id);
const facultyLabelAr = (id: string) => (facOf(id)?.ar || id);
/* الاسم من الكتالوج لو موجود، وإلا من قايمة الكود. */
const posName = (p: Position, cat?: Map<string, { ar: string; en: string }>) => {
    const c = cat?.get(p.id);
    return c ? pickLang(c.en, c.ar) : pickLang(p.en, p.ar);
};
const posRightsText = (p: Position) => [
    p.publish ? pickLang('publishes', 'ينشر') : pickLang('sends for approval', 'يبعت للاعتماد'),
    pickLang('edits', 'يعدل'),
    p.remove ? pickLang('deletes', 'يحذف') : null,
    p.review ? pickLang('approves join requests', 'يوافق على طلبات الانضمام') : null,
].filter(Boolean).join(' · ');

/* ٣١ ديسمبر: اسم مسؤولية المراقب — تأكيد الإزالة لازم يقول هو مين ومسؤول عن إيه. */
const OBSERVER_DUTY: Record<string, { ar: string; en: string }> = {
    community: { ar: 'مراقب المجتمع', en: 'Community observer' },
    alumni: { ar: 'مراقب الخريجين', en: 'Graduates observer' },
    activities: { ar: 'مراقب الأنشطة', en: 'Activities observer' },
    tools: { ar: 'مراقب الأدوات', en: 'Tools observer' },
};
const observerDuty = (g: Grant) => {
    const sec = OBSERVER_DUTY[String(g.section || '')];
    const base = sec ? pickLang(sec.en, sec.ar) : (String(g.section || '') || pickLang('Observer', 'مراقب'));
    if (!g.item) return base;
    const t = TOOL_ITEMS.find((x) => x.id === g.item);
    return t ? `${base} · ${pickLang(t.en, t.ar)}` : `${base} · ${g.item}`;
};

const DUTIES: { id: Duty; ar: string; en: string; tab: string; noteAr: string; noteEn: string; blocked?: boolean }[] = [
    { id: 'community', ar: 'مراقب المجتمع', en: 'Community observer', tab: 'community', noteAr: 'جروبات المجتمع وروابطها والبلاغات.', noteEn: 'Community groups, their links and reports.' },
    { id: 'alumni', ar: 'مراقب الخريجين', en: 'Graduates observer', tab: 'alumadm', noteAr: 'تاب الخريجين كله: الدليل والموافقات وطلبات التواصل.', noteEn: 'The whole graduates tab: directory, approvals, contact requests.' },
    { id: 'activities', ar: 'مراقب الأنشطة', en: 'Activities observer', tab: 'actadm', noteAr: 'أنشطة كليته، والمنصب بيحدد لجنته وصلاحياته.', noteEn: 'His faculty activities; the position sets his committee and rights.' },
    /* ٢٩ ديسمبر: التعيين موقوف بقرار مصطفى — تاب الأدوات في اللوحة عرض فقط،
       فمنصب من غير إجراء بيفتح باب صلاحيات وهمية. */
    /* ٣١ ديسمبر: مصطفى قرر إن مراقب الأدوات شغال: أداة واحدة يختارها وبصلاحية كاملة
       عليها. الفورم كان لسه مقفول عليه ومكتوب «موقوف مؤقتًا». */
    { id: 'tools', ar: 'مراقب الأدوات', en: 'Tools observer', tab: 'tools',
      noteAr: 'أداة واحدة: المراقب بيشرف على تاب الأداة اللي تختارها.',
      noteEn: 'One tool: the observer looks after the tab of the tool you pick.' },
    /* ٢ يناير: سوبر أدمن بصلاحيات محدودة — الحساب لازم يكون مسجّل، والتابات بتتحفظ
       في admin_grants مع الصف. من غير الصف ده الحساب بيدخل على «مالكش نطاق متعيّن». */
    { id: 'super', ar: 'سوبر أدمن', en: 'Super admin', tab: 'admins',
      noteAr: 'تابات مختارة بس. الحساب لازم يكون مسجّل بالفعل.',
      noteEn: 'Only the tabs you tick. The account must already be registered.' },
];

export function AdminObservers() {
    /* بند ١: أسماء المناصب من الكتالوج في الداتابيز، مع رجوع لقايمة الكود. */
    const [cat, setCat] = React.useState<Map<string, { ar: string; en: string }>>(new Map());
    React.useEffect(() => { positionNames().then(setCat).catch(() => { /* القايمة من الكود */ }); }, []);
    const [duty, setDuty] = React.useState<Duty>('community');
    /* سوبر أدمن بصلاحيات محدودة: التابات والصلاحيات اللي هتتحفظ في admin_grants. */
    const [superTabs, setSuperTabs] = React.useState<string[]>([]);
    const [superCreate, setSuperCreate] = React.useState(true);
    const [superPublish, setSuperPublish] = React.useState(false);
    const [superReview, setSuperReview] = React.useState(false);
    const [superDelete, setSuperDelete] = React.useState(false);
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
                    /* ٣١ ديسمبر: المنصب نفسه بيتحفظ بالمعرّف، عشان الاسم في اللوحة
                       يبقى من المنصب مش من صلاحيات النشر. */
                    position: pos.id,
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
                    /* ٣١ ديسمبر: العمود faculty مش بيقبل NULL، وكان بيرفض الإضافة
                       كلها برسالة «مش قادرين نضيف». '' زي ما الصفوف القديمة متسجلة. */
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
    /* ٣١ ديسمبر: الشرط `duty !== 'tools'` كان بيخلّي زرار الإضافة مقفول دايمًا لمراقب
       الأدوات، والرسالة بتطلع «لسه ناقص:» من غير ما تسمّي حقل — لأن مفيش حقل ناقص فعلًا. */
    const ready = email.includes('@') && (!needFaculty || !!faculty) && (!needCommittee || !!pos.committee) && (duty !== 'super' || superTabs.length > 0);
    /* ٣١ ديسمبر: الرسالة لازم تسمّي الحقل دايمًا — لو مفيش حقل ناقص ما ينفعش تطلع فاضية. */
    const missing = [
        !email.includes('@') && pickLang('the observer email', 'إيميل المراقب'),
        needFaculty && !faculty && pickLang('the faculty', 'الكلية'),
        duty === 'super' && !superTabs.length && pickLang('at least one tab', 'تاب واحد على الأقل'),
    ].filter(Boolean) as string[];

    /* ٢٨ ديسمبر (بند ١٥): قايمة المناصب الحالية تحت الفورم، عشان السوبر أدمن يتأكد من
       الإضافة في نفس المكان بدل ما يروح شاشة تانية. */
    const [current, setCurrent] = React.useState<Grant[] | null>(null);
    /* ٢٩ ديسمبر (بند ١٦): تعديل منصب بعد الإنشاء. */
    const [postEdit, setPostEdit] = React.useState<number | null>(null);
    /* ٣١ ديسمبر: إزالة مراقب — بتأكيد بيفتح ConfirmDialog باسم الحساب ومسؤوليته. */
    const [rmId, setRmId] = React.useState<number | null>(null);
    const [rmBusy, setRmBusy] = React.useState(false);
    const [postDraft, setPostDraft] = React.useState('');
    /* القايمة محتاجة can_create/can_review/can_delete عشان تعرف المنصب الحالي،
       وmyGrants مش بتقراهم — بنقرا الصفوف كاملة هنا، ولو القاعدة قديمة نرجع لـmyGrants. */
    const reloadCurrent = React.useCallback(() => {
        rest('/admin_grants?select=id,email,kind,scope,faculty,committee,section,item,can_create,can_publish,can_review,can_delete&order=created_at.desc&limit=200')
            .then((r) => r.json())
            .then((rows) => {
                const list = (Array.isArray(rows) ? rows : []) as Grant[];
                /* ٣١ ديسمبر: بنحتفظ بكل الصفوف — مناصب الأنشطة والمراقبين — عشان
                   المراقب يبان هنا ويتشال من نفس الشاشة اللي اتضاف منها. */
                setCurrent(list);
            })
            .catch(() => { myGrants().then((rows) => setCurrent(rows)).catch(() => setCurrent([])); });
    }, []);
    React.useEffect(() => { reloadCurrent(); }, [reloadCurrent]);

    const add = async () => {
        if (!ready || busy) return;
        setErr(''); setOk(''); setBusy(true);
        try {
            if (duty === 'super') {
                await addScopedSuper({ email, tabs: superTabs, canCreate: superCreate, canPublish: superPublish, canReview: superReview, canDelete: superDelete });
                setOk(pickLang(`${email.trim()} is now a super admin with the tabs you chose.`, `${email.trim()} بقى سوبر أدمن بالتابات اللي اخترتها.`));
                setSuperTabs([]);
            } else {
                await addGrant({ ...(plan.row as Record<string, unknown>), tabs: plan.tabs } as never);
                setOk(pickLang('Observer added.', 'المراقب اتضاف.'));
            }
            setEmail('');
            reloadCurrent();
        } catch {
            setErr(pickLang('Could not add. Try again.', 'مش قادرين نضيف. جرّب تاني.'));
        } finally { setBusy(false); }
    };

    const positions = (current || []).filter((r) => r.kind === 'family_officer');
    const observers = (current || []).filter((r) => r.kind !== 'family_officer' && (r.scope === 'section' || r.scope === 'item'));

    const removeObserver = async (id: number) => {
        setRmBusy(true); setErr(''); setOk('');
        try {
            await removeGrant(id);
            setOk(pickLang('The observer was removed.', 'المراقب اتشال.'));
            setRmId(null);
            reloadCurrent();
        } catch (e) {
            /* بند ٢: الرفض من القاعدة (غير جذر) بيتقال صريح بدل «جرّب تاني». */
            setErr(String((e as Error)?.message || '') === 'deletion_forbidden'
                ? pickLang('Removing a position is for the root admin only.', 'مسح منصب للسوبر الأساسي بس.')
                : pickLang('Could not remove the observer. Try again.', 'مش قادرين نشيل المراقب. جرّب تاني.'));
        }
        finally { setRmBusy(false); }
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

        {duty === 'super' && <>
            <div className="azu-minihead">{pickLang('Tabs this account opens', 'التابات اللي الحساب هيفتحها')}</div>
            {TAB_DEFS.map((g) => <div key={g.group} style={{ marginBottom: 8 }}>
                <div className="azu-admin-row-meta">{pickLang(g.groupEn, g.group)}</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                    {g.tabs.map((t) => <label key={t.id} className="azu-check">
                        <input type="checkbox" checked={superTabs.includes(t.id)} onChange={() => setSuperTabs((cur) => cur.includes(t.id) ? cur.filter((x) => x !== t.id) : [...cur, t.id])} />
                        <span>{pickLang(t.en, t.ar)}</span>
                    </label>)}
                </div>
            </div>)}
            <div className="azu-minihead">{pickLang('Permissions', 'الصلاحيات')}</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 8 }}>
                <label className="azu-check"><input type="checkbox" checked={superCreate} onChange={(e) => setSuperCreate(e.target.checked)} /><span>{pickLang('Create and edit', 'إضافة وتعديل')}</span></label>
                <label className="azu-check"><input type="checkbox" checked={superPublish} onChange={(e) => setSuperPublish(e.target.checked)} /><span>{pickLang('Publish', 'نشر')}</span></label>
                <label className="azu-check"><input type="checkbox" checked={superReview} onChange={(e) => setSuperReview(e.target.checked)} /><span>{pickLang('Review', 'مراجعة')}</span></label>
                <label className="azu-check"><input type="checkbox" checked={superDelete} onChange={(e) => setSuperDelete(e.target.checked)} /><span>{pickLang('Delete', 'حذف')}</span></label>
            </div>
        </>}

        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        {ok && <p className="azu-admin-note" style={{ fontWeight: 600 }}>{ok}</p>}
        {!ready && <p className="azu-admin-err" role="alert">{pickLang('Still needed: ', 'لسه ناقص: ')}
            {missing.length ? missing.join(pickLang(' · ', ' · ')) : pickLang('the observer email', 'إيميل المراقب')}</p>}

        <button type="button" className="azu-btn azu-btn-primary" disabled={!ready || busy} onClick={add}>
            {busy ? pickLang('Adding…', 'بيتضاف…') : pickLang('Add observer', 'إضافة مراقب')}
        </button>

        {positions.length > 0 && <div className="azu-admin-grants" style={{ marginTop: 16 }}>
            <h4 className="azu-admin-h" style={{ fontSize: 15 }}>{pickLang('Current positions', 'المناصب الحالية')} ({positions.length})</h4>
            {positions.map((g) => <div key={g.id} className="azu-admin-row">
                <div className="azu-admin-row-main">
                    <span className="azu-admin-row-title" dir="ltr">{g.email}</span>
                    <span className="azu-admin-row-meta" dir="auto">
                        {posName(posFor(g), cat)}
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
                </div>
                {postEdit === g.id && <div className="azu-admin-card" style={{ marginTop: 10 }}>
                    <label className="azu-field">{pickLang('Position', 'المنصب')}
                        <select className="azu-input" value={postDraft} onChange={(e) => setPostDraft(e.target.value)}>
                            {posOptionsFor(g).map((p) => <option key={p.id} value={p.id}>{posName(p, cat)}</option>)}
                        </select>
                    </label>
                    <p className="azu-admin-note">{pickLang('Permissions from this position: ', 'صلاحيات المنصب ده: ')}{posRightsText(POSITIONS.find((p) => p.id === postDraft) || posFor(g))}</p>
                    <div className="azu-admin-row-actions">
                        <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busy} onClick={async () => {
                            const p = POSITIONS.find((x) => x.id === postDraft);
                            if (!p) return;
                            setBusy(true); setErr(''); setOk('');
                            try {
                                await setGrantPosition(g.id, { scope: p.committee ? 'committee' : 'faculty', committee: p.committee, position: p.id, ...positionRights(p) });
                                setOk(pickLang('Position updated.', 'المنصب اتحدث.')); setPostEdit(null); reloadCurrent();
                            } catch { setErr(pickLang('Could not change the position. Try again.', 'مش قادرين نغيّر المنصب. جرّب تاني.')); }
                            finally { setBusy(false); }
                        }}>{pickLang('Save position', 'حفظ المنصب')}</button>
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setPostEdit(null)}>{pickLang('Cancel', 'إلغاء')}</button>
                    </div>
                </div>}
            </div>)}
        </div>}

        {observers.length > 0 && <div className="azu-admin-grants" style={{ marginTop: 16 }}>
            <h4 className="azu-admin-h" style={{ fontSize: 15 }}>{pickLang('Current observers', 'المراقبون الحاليون')} ({observers.length})</h4>
            {observers.map((g) => <div key={g.id} className="azu-admin-row">
                <div className="azu-admin-row-main">
                    <span className="azu-admin-row-title" dir="ltr">{g.email}</span>
                    <span className="azu-admin-row-meta" dir="auto">{observerDuty(g)}</span>
                </div>
                <div className="azu-admin-row-actions">
                    <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy}
                        onClick={() => { setRmId(g.id); setErr(''); setOk(''); }}>{pickLang('Remove the observer', 'إزالة المراقب')}</button>
                </div>
            </div>)}
        </div>}

        {rmId !== null && (() => {
            const g = (current || []).find((x) => x.id === rmId);
            const who = g ? g.email : '';
            const dutyText = g ? observerDuty(g) : '';
            return <ConfirmDialog
                title={pickLang('Remove an observer', 'إزالة مراقب')}
                text={pickLang(
                    `«${who}» will lose the ${dutyText} responsibility right away and go back to a normal account.`,
                    `«${who}» هيتشال من ${dutyText} على طول، وحسابه هيرجع عادي زي أي حساب.`,
                )}
                confirmLabel={pickLang('Confirm removal', 'تأكيد الإزالة')}
                busy={rmBusy}
                onConfirm={() => { if (rmId !== null) removeObserver(rmId); }}
                onCancel={() => setRmId(null)}
            />;
        })()}

    </div>;
}
