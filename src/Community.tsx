/* Community tab.
   Student side: exactly one WhatsApp link, the first open group of their own
   faculty, and nothing else. Admin side: the faculty's groups, their counts,
   their state, and the link history. Every rule is enforced in the database
   (community_my_link / community_panel); these screens only show it. */
import React from 'react';
import { Link } from '@app/router';
import { Icon } from './Icon';
import { useAuth } from './auth';
import { fmtDate } from './newtabs';
import { pickLang, cityLabel } from './labels';
import { useLang } from './i18n';
import { FACULTIES } from './data';
import {
    myLink, reportLink, loadPanel, createGroup, setCount, setGroupStatus, rotateLink, reorderGroups, communityError,
    groupStatusText, isGirlsFaculty,
    type MyLink, type CommunityPanel, type CommunityGroup, type GroupKind, type GroupStatus,
} from './community';

const L = pickLang;
const facultyLabel = (id: string | null | undefined) => {
    const f = FACULTIES.find((x) => x.id === id);
    return f ? `${L(f.en, f.ar)} — ${cityLabel(f.city)}` : L('your faculty', 'كليتك');
};

/* ---------------- student ---------------- */
export function CommunityPage() {
    useLang();
    const auth = useAuth();
    const [st, setSt] = React.useState<{ loading: boolean; data?: MyLink; err?: string }>({ loading: true });

    const load = React.useCallback(async () => {
        setSt({ loading: true });
        try { setSt({ loading: false, data: await myLink() }); }
        catch (e) { setSt({ loading: false, err: communityError(e) }); }
    }, []);

    React.useEffect(() => { if (auth) load(); }, [auth?.user.id, load]);

    /* A report goes to the group itself, not to the general contact form: three
       different accounts in 24 hours close the group, and the next one shows. */
    const [rep, setRep] = React.useState<{ busy?: boolean; text?: string; bad?: boolean }>({});
    const sendReport = async (id: number) => {
        setRep({ busy: true });
        try {
            const r = await reportLink(id);
            setRep({
                text: r.already_closed
                    ? L('This group is already closed. Reload the page and you will get the next one.', 'الجروب ده مقفول خلاص. اعمل تحديث للصفحة وهتاخد اللي بعده.')
                    : L(`Report sent. ${r.reports} of 3 reports so far: when three different accounts report it in 24 hours, the group closes and the next one appears.`,
                        `البلاغ وصل. ${r.reports} من 3 بلاغات لحد دلوقتي: لما تلات حسابات مختلفة تبلّغ في ٢٤ ساعة، الجروب بيتقفل واللي بعده بيظهر.`),
            });
            await load();
        } catch (e) { setRep({ text: communityError(e), bad: true }); }
        finally { setRep((x) => ({ ...x, busy: false })); }
    };

    return <section className="azu-section azu-flow">
        <div className="azu-kicker">{L('COMMUNITY', 'المجتمع')}</div>
        <h2 className="azu-title">{L('Your faculty on WhatsApp', 'كليتك على واتساب')}</h2>
        <p className="azu-intro">{L(
            'One group for your faculty, one link. When a group fills up, the next one opens and this page gives you the new link automatically.',
            'جروب واحد لكليتك، ولينك واحد. لما الجروب يتملي، بيتفتح اللي بعده والصفحة دي بتديك اللينك الجديد لوحدها.',
        )}</p>

        {!auth && <div className="azu-comm-card">
            <h3 className="azu-comm-h">{L('Sign in to see your group link', 'سجّل الدخول عشان تشوف لينك جروبك')}</h3>
            <p className="azu-comm-p">{L(
                'The link belongs to your faculty, so it only shows on your own account.',
                'اللينك مرتبط بكليتك، فبيظهر على حسابك انت بس.',
            )}</p>
            <Link className="azu-cbtn primary" to="/signin">{L('Sign in', 'تسجيل الدخول')}</Link>
        </div>}

        {auth && st.loading && <div className="azu-comm-card is-quiet" role="status">
            <span className="azu-comm-spin" aria-hidden="true" />
            <span>{L('Checking your group link…', 'بنجيب لينك جروبك…')}</span>
        </div>}

        {auth && !st.loading && st.err && <div className="azu-comm-card is-error" role="alert">
            <h3 className="azu-comm-h">{L('We could not get your link', 'مقدرناش نجيب لينكك')}</h3>
            <p className="azu-comm-p">{st.err}</p>
            <button type="button" className="azu-cbtn" onClick={load}>{L('Try again', 'جرّب تاني')}</button>
        </div>}

        {auth && !st.loading && st.data && !st.data.faculty && <div className="azu-comm-card">
            <h3 className="azu-comm-h">{L('Add your faculty first', 'كمّل بيانات كليتك الأول')}</h3>
            <p className="azu-comm-p">{L(
                'Your account has no faculty yet, and the link is chosen by faculty.',
                'حسابك لسه مفيهوش كلية، واللينك بيتحدد بالكلية.',
            )}</p>
            <Link className="azu-cbtn primary" to="/account">{L('Complete your profile', 'كمّل بياناتك')}</Link>
        </div>}

        {auth && !st.loading && st.data && st.data.faculty && st.data.has_group && <div className="azu-comm-card is-live">
            <div className="azu-comm-top">
                <div>
                    <div className="azu-comm-eyebrow">{L('YOUR FACULTY GROUP', 'جروب كليتك')}</div>
                    <h3 className="azu-comm-label" dir="ltr">{st.data.label}</h3>
                    <div className="azu-comm-sub">{facultyLabel(st.data.faculty)}</div>
                </div>
                <span className="azu-comm-pill is-open">{L('Open now', 'مفتوح دلوقتي')}</span>
            </div>
            <p className="azu-comm-p">{L(
                'This is the only group you see. Other groups in your faculty stay hidden, so nobody has to guess which one to join.',
                'ده الجروب الوحيد اللي بيظهرلك. باقي جروبات كليتك مخفية، فمحدش يحتار يدخل فين.',
            )}</p>
            <div className="azu-comm-warn">
                <Icon name="shield" size={16} />
                <span>{isGirlsFaculty(st.data.faculty)
                    ? L('Everyone in the group sees the phone number of every member. Join only if you are fine with that; you can leave at any time.',
                        'كل اللي في الجروب بيشوفوا رقم تليفون بعض. ادخلي بس لو ده مقبول عندك، وتقدري تخرجي في أي وقت.')
                    : L('Everyone in the group sees the phone number of every member. Join only if you are fine with that.',
                        'كل اللي في الجروب بيشوفوا رقم تليفون بعض. ادخل بس لو ده مقبول عندك.')}</span>
            </div>
            <div className="azu-comm-actions">
                <a className="azu-cbtn primary" href={st.data.invite_url} target="_blank" rel="noopener noreferrer">
                    <Icon name="whatsapp" size={16} /> {L('Open the group', 'افتح الجروب')}
                </a>
                <button type="button" className="azu-cbtn ghost" disabled={!!rep.busy} onClick={() => sendReport(st.data!.id!)}>
                    {rep.busy ? L('Sending…', 'بيتبعت…') : L('The link does not work', 'اللينك مش شغّال')}
                </button>
            </div>
            <p className="azu-comm-fine">{L(
                'WhatsApp may say the group is full if it filled up after this page loaded. Reload the page and you will get the next group.',
                'ممكن واتساب يقول الجروب متملي لو امتلى بعد ما الصفحة فتحت. اعمل تحديث للصفحة وهتاخد الجروب اللي بعده.',
            )}</p>
        </div>}

        {rep.text && <div className={`azu-comm-card ${rep.bad ? 'is-error' : 'is-quiet'}`} role="status">
            <p className="azu-comm-p">{rep.text}</p>
        </div>}

        {auth && !st.loading && st.data && st.data.faculty && !st.data.has_group && <div className="azu-comm-card">
            <h3 className="azu-comm-h">{L('No group is open right now', 'مفيش جروب مفتوح دلوقتي')}</h3>
            <p className="azu-comm-p">{L(
                'Either the groups are full or the first one has not opened yet. This page will show the link as soon as one is open, and there is nothing for you to do until then.',
                'يا إما الجروبات متملية، يا إما أول جروب لسه مفتحش. الصفحة دي هتعرض اللينك أول ما يتفتح جروب، ومفيش حاجة مطلوبة منك لحد ساعتها.',
            )}</p>
            <div className="azu-comm-actions">
                <button type="button" className="azu-cbtn" onClick={load}>{L('Check again', 'اتأكد تاني')}</button>
                <Link className="azu-cbtn ghost" to="/report">{L('Tell us', 'بلّغنا')}</Link>
            </div>
        </div>}

        <div className="azu-comm-notes">
            <h3 className="azu-comm-h">{L('How this works', 'إزاي الحكاية شغالة')}</h3>
            <ul className="azu-ticks">
                <li>{L('Groups are numbered per faculty: 1, 2, 3. You always get the first one that is still open.',
                    'الجروبات مرقّمة لكل كلية: ١، ٢، ٣. وانت بتاخد أول واحد لسه مفتوح.')}</li>
                <li>{L('A full group disappears from here on its own; the next one takes its place.',
                    'الجروب المتملي بيختفي من هنا لوحده، واللي بعده بياخد مكانه.')}</li>
                <li>{L('The platform does not know the member count live. It is updated by the faculty supervisor.',
                    'المنصة مش بتعرف عدد الأعضاء لحظيًا. العدد بيتحدّث من مشرف الكلية.')}</li>
                <li>{L('Approving members and removing them happen inside WhatsApp, not here.',
                    'قبول الأعضاء وطردهم بيحصلوا جوّه واتساب، مش هنا.')}</li>
            </ul>
        </div>
    </section>;
}

/* ---------------- admin ---------------- */
export function AdminCommunity() {
    useLang();
    const auth = useAuth();
    const isSuper = auth?.user.role === 'admin';
    const [fac, setFac] = React.useState<string>(auth?.user.faculty || 'boys-cairo');
    const [st, setSt] = React.useState<{ loading: boolean; data?: CommunityPanel; err?: string }>({ loading: true });
    const [busy, setBusy] = React.useState('');
    const [msg, setMsg] = React.useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
    const [kind, setKind] = React.useState<GroupKind>('students');
    const [url, setUrl] = React.useState('');
    const [capacity, setCapacity] = React.useState('1000');
    const [note, setNote] = React.useState('');
    const [counts, setCounts] = React.useState<Record<number, string>>({});
    const [editing, setEditing] = React.useState<number | null>(null);
    const [newUrl, setNewUrl] = React.useState('');
    const [reason, setReason] = React.useState('');

    const load = React.useCallback(async (f: string) => {
        setSt({ loading: true });
        try { setSt({ loading: false, data: await loadPanel(f) }); }
        catch (e) { setSt({ loading: false, err: communityError(e) }); }
    }, []);
    React.useEffect(() => { if (auth) load(fac); }, [auth?.user.id, fac, load]);

    const act = async (key: string, fn: () => Promise<unknown>, okText: string) => {
        setBusy(key); setMsg(null);
        try { await fn(); setMsg({ kind: 'ok', text: okText }); await load(fac); }
        catch (e) { setMsg({ kind: 'err', text: communityError(e) }); }
        finally { setBusy(''); }
    };

    /* Reopening also clears today's reports and, when the count sits at the
       capacity, lowers it one below, so the answer has to be read and shown. */
    const reopen = async (g: CommunityGroup) => {
        setBusy(`s${g.id}`); setMsg(null);
        try {
            const r = await setGroupStatus(g.id, 'open');
            const bits: string[] = [L('Group is open again.', 'الجروب رجع مفتوح.')];
            if (r.count_lowered) bits.push(L(`The count was lowered to ${r.member_count} so students see it again; correct it if it is different.`, `العدد اتنزّل لـ${r.member_count} عشان الطلبة يشوفوا الجروب تاني؛ صحّحه لو غير كده.`));
            if (r.reports_cleared) bits.push(L(`Today's ${r.reports_cleared} report${r.reports_cleared === 1 ? '' : 's'} were cleared.`, `بلاغات النهاردة (${r.reports_cleared}) اتمسحت.`));
            setMsg({ kind: 'ok', text: bits.join(' ') });
            await load(fac);
        } catch (e) { setMsg({ kind: 'err', text: communityError(e) }); }
        finally { setBusy(''); }
    };

    const groups = st.data?.groups || [];
    const byKind = (k: GroupKind) => groups.filter((g) => g.kind === k).sort((a, b) => a.seq - b.seq);
    const move = (g: CommunityGroup, dir: -1 | 1) => {
        const list = byKind(g.kind).map((x) => x.id);
        const i = list.indexOf(g.id); const j = i + dir;
        if (i < 0 || j < 0 || j >= list.length) return;
        [list[i], list[j]] = [list[j], list[i]];
        return act(`move-${g.id}`, () => reorderGroups(fac, g.kind, list), L('Order saved.', 'الترتيب اتحفظ.'));
    };

    const submitNew = (e: React.FormEvent) => {
        e.preventDefault();
        if (!url.trim()) return;
        /* السعة ليها حد أدنى ١٠ في قاعدة البيانات. قبل كده كان أي رقم أقل بيروح للسيرفر
           ويرجع «حصل خطأ، جرّب تاني» من غير ما يقول السبب. */
        const cap = Number(capacity) || 1000;
        if (!Number.isFinite(cap) || cap < 10 || cap > 1024) {
            setMsg({ kind: 'err', text: L('Capacity must be between 10 and 1024.', 'السعة لازم تكون بين ١٠ و١٠٢٤.') });
            return;
        }
        act('create', async () => {
            await createGroup({ faculty: fac, kind, url, capacity: cap, note });
            setUrl(''); setNote('');
        }, L('Group added.', 'الجروب اتضاف.'));
    };

    return <div className="azu-comm-admin">
        <h3 className="azu-admin-h">{L('Community groups', 'جروبات المجتمع')}</h3>
        <p className="azu-admin-note">{L(
            'Students see one link: the first open group of their faculty. You see every group, its count and its state. Member counts are typed by you, because WhatsApp has no free way to read them.',
            'الطالب بيشوف لينك واحد: أول جروب مفتوح في كليته. وانت بتشوف كل الجروبات وعددها وحالتها. العدد بتكتبه بنفسك، لأن واتساب مفيش طريقة مجانية تقراها بيها.',
        )}</p>

        {isSuper && <label className="azu-field">{L('Faculty', 'الكلية')}
            <select className="azu-input" value={fac} onChange={(e) => setFac(e.target.value)}>
                {FACULTIES.map((f) => <option key={f.id} value={f.id}>{facultyLabel(f.id)}</option>)}
            </select>
        </label>}
        {!isSuper && <p className="azu-admin-note"><b>{facultyLabel(fac)}</b></p>}

        {msg && <p className={msg.kind === 'ok' ? 'azu-admin-note' : 'azu-admin-err'} role="status">{msg.text}</p>}

        {st.loading && <p className="azu-admin-note" role="status">{L('Loading…', 'بيحمّل…')}</p>}
        {!st.loading && st.err && <div className="azu-comm-card is-error" role="alert">
            <h3 className="azu-comm-h">{L('This panel is for the faculty supervisor', 'اللوحة دي لمشرف الكلية')}</h3>
            <p className="azu-comm-p">{st.err}</p>
        </div>}

        {!st.loading && !st.err && <>
            <form className="azu-comm-form" onSubmit={submitNew}>
                <h4 className="azu-comm-formh">{L('Add a group', 'أضف جروب')}</h4>
                <div className="azu-comm-formgrid">
                    <label className="azu-field">{L('Type', 'النوع')}
                        <select className="azu-input" value={kind} onChange={(e) => setKind(e.target.value as GroupKind)}>
                            <option value="students">{L('Students group', 'جروب طلبة')}</option>
                            <option value="admins">{L('Admins group', 'جروب أدمنز')}</option>
                        </select>
                    </label>
                    <label className="azu-field">{L('WhatsApp invite link', 'لينك دعوة واتساب')}
                        <input className="azu-input" dir="ltr" inputMode="url" placeholder="https://chat.whatsapp.com/..." value={url} onChange={(e) => setUrl(e.target.value)} maxLength={300} />
                    </label>
                    <label className="azu-field">{L('Capacity', 'السعة')}
                        <input className="azu-input" dir="ltr" inputMode="numeric" value={capacity} onChange={(e) => setCapacity(e.target.value)} maxLength={4} />
                    </label>
                    <label className="azu-field">{L('Note (optional)', 'ملاحظة (اختياري)')}
                        <input className="azu-input" value={note} onChange={(e) => setNote(e.target.value)} maxLength={120} />
                    </label>
                </div>
                <button type="submit" className="azu-cbtn primary" disabled={busy === 'create' || !url.trim()}>
                    <Icon name="add" size={15} /> {busy === 'create' ? L('Adding…', 'بيضيف…') : L('Add the group', 'أضف الجروب')}
                </button>
                <p className="azu-comm-fine">{L(
                    'The number and the name are set by the server: AZU-SBC-1, AZU-SBC-2, and AZU-SBC-ADMINS for the admins group.',
                    'الرقم والاسم بيتحددوا من السيرفر: AZU-SBC-1 وAZU-SBC-2، وجروب الأدمنز اسمه AZU-SBC-ADMINS.',
                )}</p>
            </form>

            {(() => {
                const openStudents = groups.filter((g) => g.kind === 'students' && g.status === 'open' && g.member_count < g.capacity);
                if (openStudents.length !== 1) return null;
                return <div className="azu-comm-card is-quiet">
                    <h3 className="azu-comm-h">{L('No backup group is ready', 'مفيش جروب احتياطي جاهز')}</h3>
                    <p className="azu-comm-p">{L(
                        `Only ${openStudents[0].label} is open now. When it fills, students get a clear "no group is open" message until you add the next one. Create the next group in WhatsApp and add it here ahead of time, so the switch happens on its own.`,
                        `دلوقتي مفتوح ${openStudents[0].label} بس. لما يتملى، الطلبة هيشوفوا رسالة "مفيش جروب مفتوح" لحد ما تضيف اللي بعده. اعمل الجروب اللي بعده في واتساب وضيفه هنا قبل الوقت، عشان التبديل يحصل لوحده.`,
                    )}</p>
                </div>;
            })()}

            {groups.length === 0 && <div className="azu-comm-card is-quiet">
                <h3 className="azu-comm-h">{L('No groups in this faculty yet', 'لسه مفيش جروبات في الكلية دي')}</h3>
                <p className="azu-comm-p">{L(
                    'Create the group in WhatsApp first, then paste its invite link above. Until then students see a clear message that no group is open.',
                    'اعمل الجروب في واتساب الأول، وبعدين الصق لينك الدعوة فوق. لحد ساعتها الطالب بيشوف رسالة واضحة إن مفيش جروب مفتوح.',
                )}</p>
            </div>}

            {(['students', 'admins'] as GroupKind[]).map((k) => {
                const list = byKind(k);
                if (!list.length) return null;
                return <div key={k} className="azu-comm-block">
                    <h4 className="azu-comm-formh">{k === 'students' ? L('Students groups', 'جروبات الطلبة') : L('Admins group', 'جروب الأدمنز')}</h4>
                    {list.map((g, i) => <div key={g.id} className="azu-comm-row">
                        <div className="azu-comm-rowhead">
                            <span className="azu-comm-label sm" dir="ltr">{g.label}</span>
                            <span className={`azu-comm-pill is-${g.status}`}>{groupStatusText(g.status)}</span>
                            <span className="azu-comm-count" dir="ltr">{g.member_count} / {g.capacity}</span>
                            {!!g.report_count && <span className="azu-comm-pill is-paused">
                                {L(`${g.report_count} report${g.report_count === 1 ? '' : 's'} in 24h`,
                                   `${g.report_count} بلاغ في ٢٤ ساعة`)}
                            </span>}
                        </div>
                        <div className="azu-comm-rowacts">
                            <input className="azu-input sm" dir="ltr" inputMode="numeric" aria-label={L('Member count', 'عدد الأعضاء')}
                                value={counts[g.id] ?? String(g.member_count)}
                                onChange={(e) => setCounts({ ...counts, [g.id]: e.target.value.replace(/[^0-9]/g, '') })} />
                            <button type="button" className="azu-cbtn sm" disabled={busy === `c${g.id}`}
                                onClick={() => act(`c${g.id}`, () => setCount(g.id, Number(counts[g.id] ?? g.member_count)), L('Count saved.', 'العدد اتحفظ.'))}>
                                {L('Save count', 'احفظ العدد')}
                            </button>
                            {g.status !== 'archived' && <button type="button" className="azu-cbtn sm" disabled={busy === `s${g.id}`}
                                onClick={() => (g.status === 'open' ? act(`s${g.id}`, () => setGroupStatus(g.id, 'paused'), L('Group paused.', 'الجروب اتوقف.')) : reopen(g))}>
                                {g.status === 'open' ? L('Pause', 'إيقاف') : L('Reopen', 'تشغيل')}
                            </button>}
                            {g.status !== 'archived' && <button type="button" className="azu-cbtn sm" disabled={busy === `f${g.id}`}
                                onClick={() => act(`f${g.id}`, () => setGroupStatus(g.id, 'full'), L('Marked full.', 'اتعلّم إنه متملي.'))}>
                                {L('Mark full', 'علّمه متملي')}
                            </button>}
                            {g.status !== 'archived' && <button type="button" className="azu-cbtn sm danger" disabled={busy === `a${g.id}`}
                                onClick={() => act(`a${g.id}`, () => setGroupStatus(g.id, 'archived'), L('Group archived.', 'الجروب اترشف.'))}>
                                {L('Archive', 'أرشف')}
                            </button>}
                            <button type="button" className="azu-cbtn sm" onClick={() => { setEditing(editing === g.id ? null : g.id); setNewUrl(''); setReason(''); }}>
                                {L('Change link', 'تغيير اللينك')}
                            </button>
                            {i > 0 && <button type="button" className="azu-cbtn sm ghost" aria-label={L('Move up', 'حرّك لفوق')} disabled={busy === `move-${g.id}`} onClick={() => move(g, -1)}><Icon name="up" size={13} /></button>}
                            {i < list.length - 1 && <button type="button" className="azu-cbtn sm ghost" aria-label={L('Move down', 'حرّك لتحت')} disabled={busy === `move-${g.id}`} onClick={() => move(g, 1)}><Icon name="down" size={13} /></button>}
                        </div>
                        {editing === g.id && <div className="azu-comm-inline">
                            <label className="azu-field">{L('New link', 'اللينك الجديد')}
                                <input className="azu-input" dir="ltr" inputMode="url" value={newUrl} onChange={(e) => setNewUrl(e.target.value)} placeholder="https://chat.whatsapp.com/..." maxLength={300} />
                            </label>
                            <label className="azu-field">{L('Reason (required)', 'السبب (إلزامي)')}
                                <select className="azu-input" value={reason} onChange={(e) => setReason(e.target.value)}>
                                    <option value="">{L('Choose', 'اختار')}</option>
                                    <option value="leaked">{L('The link leaked', 'اللينك اتسرب')}</option>
                                    <option value="broken">{L('The link stopped working', 'اللينك باظ')}</option>
                                    <option value="reorganise">{L('Reorganising', 'إعادة تنظيم')}</option>
                                </select>
                            </label>
                            <button type="button" className="azu-cbtn primary sm" disabled={!newUrl.trim() || !reason || busy === `l${g.id}`}
                                onClick={() => act(`l${g.id}`, async () => { await rotateLink(g.id, newUrl, reason); setEditing(null); }, L('Link changed and the old one is in the history.', 'اللينك اتغير والقديم في السجل.'))}>
                                {L('Save the new link', 'احفظ اللينك الجديد')}
                            </button>
                        </div>}
                    </div>)}
                </div>;
            })}

            <div className="azu-comm-block">
                <h4 className="azu-comm-formh">{L('Faculty supervisors', 'مشرفو الكلية')}</h4>
                {(!st.data?.admins || st.data.admins.length === 0)
                    ? <p className="azu-admin-note">{L(
                        'No primary or backup supervisor is assigned for this faculty yet. The super admin assigns them; until then nobody gets the notice when a group closes after reports.',
                        'لسه مفيش مشرف أساسي ولا بديل متعيّن للكلية دي. السوبر أدمن هو اللي بيعيّنهم؛ ولحد ساعتها محدش بياخد إشعار لما جروب يتقفل بعد بلاغات.',
                    )}</p>
                    : <ul className="azu-ticks">{st.data.admins.map((a) => <li key={a.role}>
                        <b>{a.role === 'primary' ? L('Primary', 'أساسي') : L('Backup', 'بديل')}</b>: {a.full_name || a.email || a.profile_id}
                    </li>)}</ul>}
            </div>

            <div className="azu-comm-block">
                <h4 className="azu-comm-formh">{L('Link history', 'سجل اللينكات')}</h4>
                {(!st.data?.link_history || st.data.link_history.length === 0)
                    ? <p className="azu-admin-note">{L('No link has been changed yet.', 'لسه مفيش لينك اتغير.')}</p>
                    : <ul className="azu-comm-hist">{st.data.link_history.map((h, i) => <li key={`${h.group_id}-${i}`}>
                        <span className="azu-comm-hist-when azu-date">{fmtDate(h.changed_at)}</span>
                        <span className="azu-comm-hist-reason">{h.reason || L('no reason given', 'بدون سبب')}</span>
                        <span className="azu-comm-hist-url" dir="ltr">{h.old_url.slice(0, 42)}…</span>
                    </li>)}</ul>}
            </div>
        </>}
    </div>;
}
