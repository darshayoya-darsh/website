import React from 'react';
import { Link } from '@app/router';
import { useAuth, ensureFreshToken, SUPA_URL, SUPA_KEY } from './auth';
import { Crumb } from './ui';
import { Icon } from './Icon';
import { humanErr } from './errs';
import { t, useLang } from './i18n';
import { pickLang, pickList } from './labels';
import { EXP_AR, EXP_FIELDS_AR, EXP_PLACES_AR } from './ar3';

/* "تجارب وخبرات": students and graduates share real experience (training, skills, work).
   Entries are published only after the super admin approves them (table experiences, RLS). */

type Exp = { id: number; created_at: string; title: string; field: string; place: string; body: string; author_name: string | null; author_kind: 'student' | 'graduate'; status: 'pending' | 'published' | 'rejected' };
const COLS = 'id,created_at,title,field,place,body,author_name,author_kind,status';
const FIELDS = ['Internship', 'Skill', 'Work', 'Research', 'Programming', 'Data analysis', 'Lab', 'Languages', 'Study and exams'];
const PLACES = ['Cairo', 'Giza', 'Alexandria', 'Qalyubia', 'Gharbia', 'Dakahlia', 'Sharqia', 'Monufia', 'Kafr El-Sheikh', 'Beheira', 'Damietta', 'Port Said', 'Ismailia', 'Suez', 'Fayoum', 'Beni Suef', 'Minya', 'Asyut', 'Sohag', 'Qena', 'Luxor', 'Aswan', 'Red Sea', 'New Valley', 'Matrouh', 'North Sinai', 'South Sinai', 'Online'];
const KIND_AR = { student: 'Student', graduate: 'Graduate' };
const kindLabel = (k: 'student' | 'graduate') => pickLang(KIND_AR[k], k === 'student' ? EXP_AR.student : EXP_AR.graduate);

async function call(path: string, init: RequestInit = {}, authed = false): Promise<Response> {
    const token = authed ? await ensureFreshToken() : SUPA_KEY;
    const r = await fetch(`${SUPA_URL}/rest/v1${path}`, { ...init, headers: { apikey: SUPA_KEY, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...(init.headers || {}) } });
    if (!r.ok) {
        const d = await r.json().catch(() => ({}));
        throw new Error(r.status === 403 || d.code === '42501' ? pickLang('You do not have permission for this action.', EXP_AR.permission) : (d.message || pickLang('Something went wrong. Try again.', EXP_AR.failed)));
    }
    return r;
}

function ExpCard({ e, children, reaction }: { e: Exp; children?: React.ReactNode; reaction?: React.ReactNode }) {
    useLang();
    const [open, setOpen] = React.useState(false);
    const long = e.body.length > 260;
    return <article className="azu-exp" dir="auto">
        <div className="azu-exp-tags"><span className="azu-tag">{e.field}</span><span className="azu-exp-place">{e.place}</span></div>
        <h3 className="azu-exp-title">{e.title}</h3>
        <p className="azu-exp-body">{open || !long ? e.body : e.body.slice(0, 260) + '…'}</p>
        {long && <button type="button" className="azu-exp-more" onClick={() => setOpen(!open)}>{open ? pickLang('Show less', EXP_AR.readLess) : pickLang('Read more', EXP_AR.readMore)}</button>}
        {reaction ? <div className="azu-exp-foot">
            <div className="azu-exp-by">{e.author_name ? `${e.author_name} · ` : ''}{kindLabel(e.author_kind)}</div>
            {reaction}
        </div> : <div className="azu-exp-by">{e.author_name ? `${e.author_name} · ` : ''}{kindLabel(e.author_kind)}</div>}
        {children}
    </article>;
}

/* One heart per registered user per experience; the count is kept server-side
   (table experience_hearts + security-definer RPCs, RLS) so nobody can fake it. */
function HeartBtn({ n, mine, busy, onToggle }: { n: number | null; mine: boolean; busy: boolean; onToggle: () => void }) {
    useLang();
    return <button type="button" className={`azu-heart${mine ? ' is-on' : ''}`} disabled={busy || n === null} onClick={onToggle}
        aria-pressed={mine} aria-label={mine ? pickLang('Remove like', EXP_AR.unlike) : pickLang('Like', EXP_AR.like)} title={mine ? pickLang('Remove like', EXP_AR.unlike) : pickLang('Like', EXP_AR.like)}>
        <Icon name="heart" size={17} />
        <span className="azu-heart-n">{n === null ? '–' : n}</span>
    </button>;
}

function ShareForm({ onDone }: { onDone: () => void }) {
    useLang();
    const session = useAuth();
    const [f, setF] = React.useState({ title: '', field: '', place: '', body: '', author_name: '', author_kind: 'student' as 'student' | 'graduate' });
    const [busy, setBusy] = React.useState(false);
    const [err, setErr] = React.useState('');
    const [ok, setOk] = React.useState('');
    const set = (k: keyof typeof f, v: string) => setF((x) => ({ ...x, [k]: v }));
    if (!session) return <div className="azu-notice"><span className="azu-tag">{pickLang('Share your experience', EXP_AR.shareTitle)}</span>
        <p dir="auto">{pickLang('Sign in first to share your experience. ', EXP_AR.needSignIn + ' ')}<Link to="/signin">{pickLang('Sign in', EXP_AR.signIn)}</Link></p></div>;
    const submit = async () => {
        setErr(''); setOk('');
        if (f.title.trim().length < 4) return setErr(pickLang('Write a title of at least 4 characters.', EXP_AR.errTitle));
        if (!f.field.trim()) return setErr(pickLang('Choose or type the field.', EXP_AR.errField));
        if (!f.place.trim()) return setErr(pickLang('Write the place or governorate where you learned it.', EXP_AR.errPlace));
        if (f.body.trim().length < 40) return setErr(pickLang('Describe your experience in at least 40 characters.', EXP_AR.errBody));
        setBusy(true);
        try {
            await call('/experiences', { method: 'POST', body: JSON.stringify({ title: f.title.trim(), field: f.field.trim(), place: f.place.trim(), body: f.body.trim(), author_name: f.author_name.trim() || null, author_kind: f.author_kind }), headers: { Prefer: 'return=minimal' } }, true);
            setOk(pickLang('Your experience arrived. It is reviewed before it appears on the page.', EXP_AR.ok));
            setF({ title: '', field: '', place: '', body: '', author_name: '', author_kind: f.author_kind });
            onDone();
        } catch (e) { setErr(humanErr(e, pickLang('Something went wrong.', EXP_AR.failed))); }
        setBusy(false);
    };
    return <div className="azu-admin-card" dir="auto">
        <h3 className="azu-admin-h">{pickLang('Share your experience', EXP_AR.shareTitle)}</h3>
        <p className="azu-admin-note">{pickLang('Write a real experience from an internship, a skill or a job you learned from. Experiences are reviewed before publishing, and adverts or promotion are rejected.', EXP_AR.shareNote)}</p>
        <div className="azu-admin-grid">
            <label className="azu-field">{pickLang('Experience title', EXP_AR.fTitle)}<input className="azu-input" maxLength={120} value={f.title} onChange={(e) => set('title', e.target.value)} /></label>
            <label className="azu-field">{pickLang('Field', EXP_AR.fField)}<input className="azu-input" list="exp-fields" maxLength={60} value={f.field} onChange={(e) => set('field', e.target.value)} /></label>
            <label className="azu-field">{pickLang('Place / governorate where you learned it', EXP_AR.fPlace)}<input className="azu-input" list="exp-places" maxLength={80} value={f.place} onChange={(e) => set('place', e.target.value)} /></label>
            <label className="azu-field">{pickLang('You', EXP_AR.fYou)}<select className="azu-input" value={f.author_kind} onChange={(e) => set('author_kind', e.target.value)}><option value="student">{kindLabel('student')}</option><option value="graduate">{kindLabel('graduate')}</option></select></label>
        </div>
        <label className="azu-field">{pickLang('The experience', EXP_AR.fBody)}<textarea className="azu-input" rows={6} maxLength={4000} value={f.body} onChange={(e) => set('body', e.target.value)} placeholder={pickLang('What did you do? What did you learn? What would you tell a colleague?', EXP_AR.fBodyPh)} /></label>
        <label className="azu-field">{pickLang('Name to show (optional, leave it empty to stay anonymous)', EXP_AR.fName)}<input className="azu-input" maxLength={60} value={f.author_name} onChange={(e) => set('author_name', e.target.value)} /></label>
        <datalist id="exp-fields">{pickList(FIELDS, EXP_FIELDS_AR).map((x) => <option key={x} value={x} />)}</datalist>
        <datalist id="exp-places">{pickList(PLACES, EXP_PLACES_AR).map((x) => <option key={x} value={x} />)}</datalist>
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        {ok && <p className="azu-admin-ok" role="status">{ok}</p>}
        <button type="button" className="azu-btn azu-btn-primary" disabled={busy} onClick={submit}>{busy ? pickLang('Sending…', EXP_AR.sending) : pickLang('Send for review', EXP_AR.send)}</button>
    </div>;
}

function Review({ onChange }: { onChange: () => void }) {
    const [rows, setRows] = React.useState<Exp[]>([]);
    const [msg, setMsg] = React.useState('');
    const load = React.useCallback(async () => {
        try { setRows(await (await call(`/experiences?select=${COLS}&status=eq.pending&order=created_at.asc&limit=100`, {}, true)).json()); }
        catch (e) { setMsg(humanErr(e, 'Could not load.')); }
    }, []);
    React.useEffect(() => { load(); }, [load]);
    const act = async (e: Exp, status: 'published' | 'rejected') => {
        setMsg('');
        try {
            await call(`/experiences?id=eq.${e.id}`, { method: 'PATCH', body: JSON.stringify({ status, reviewed_at: new Date().toISOString() }), headers: { Prefer: 'return=minimal' } }, true);
            setMsg(status === 'published' ? 'The experience is published.' : 'The experience was rejected.'); await load(); onChange();
        } catch (er) { setMsg(humanErr(er, 'Something went wrong.')); }
    };
    return <div className="azu-admin-card" dir="auto">
        <h3 className="azu-admin-h">Review experiences ({rows.length})</h3>
        <p className="azu-admin-note">Super admin only. Approving publishes it to every visitor at once.</p>
        {msg && <p className="azu-admin-note" role="status">{msg}</p>}
        {rows.length === 0 && <p className="azu-sched-empty">No pending experiences.</p>}
        {rows.map((e) => <ExpCard key={e.id} e={e}>
            <div className="azu-admin-row-actions">
                <button type="button" className="azu-btn azu-btn-primary" onClick={() => act(e, 'published')}>Publish</button>
                <button type="button" className="azu-btn azu-btn-outline" onClick={() => act(e, 'rejected')}>Reject</button>
            </div>
        </ExpCard>)}
    </div>;
}

export function ExperiencesPage() {
    useLang();
    const session = useAuth();
    const [rows, setRows] = React.useState<Exp[] | null>(null);
    const [err, setErr] = React.useState('');
    const [field, setField] = React.useState('');
    const [place, setPlace] = React.useState('');
    const [hearts, setHearts] = React.useState<Record<number, { n: number; mine: boolean }> | null>(null);
    const [heartBusy, setHeartBusy] = React.useState(0);
    const [heartMsg, setHeartMsg] = React.useState('');
    const load = React.useCallback(() => {
        call(`/experiences?select=${COLS}&status=eq.published&order=created_at.desc&limit=200`).then((r) => r.json()).then(setRows).catch(() => setErr(pickLang('Could not load experiences right now. Try again in a moment.', EXP_AR.loadErr)));
    }, []);
    const loadHearts = React.useCallback(() => {
        call('/rpc/exp_heart_counts', { method: 'POST' }, !!session).then((r) => r.json()).then((h: { exp_id: number; n: number; mine: boolean }[]) => {
            const m: Record<number, { n: number; mine: boolean }> = {};
            h.forEach((x) => { m[x.exp_id] = { n: x.n, mine: x.mine }; });
            setHearts(m);
        }).catch(() => { setHearts(null); setHeartMsg(pickLang('Could not load reactions. Reload the page to try again.', EXP_AR.heartsErr)); });
    }, [session?.user.id]);
    React.useEffect(() => { load(); }, [load]);
    React.useEffect(() => { loadHearts(); }, [loadHearts]);
    const toggleHeart = async (id: number) => {
        setHeartMsg('');
        if (!session) { setHeartMsg(pickLang('Sign in first to react.', EXP_AR.signInToReact)); return; }
        if (heartBusy) return;
        setHeartBusy(id);
        try {
            const res: { n: number; mine: boolean }[] = await (await call('/rpc/exp_heart_toggle', { method: 'POST', body: JSON.stringify({ p_id: id }) }, true)).json();
            if (res[0]) setHearts((h) => ({ ...h, [id]: { n: res[0].n, mine: res[0].mine } }));
        } catch (e) { loadHearts(); setHeartMsg(humanErr(e, pickLang('Something went wrong.', EXP_AR.failed))); }
        setHeartBusy(0);
    };
    const fields = [...new Set((rows || []).map((r) => r.field))];
    const places = [...new Set((rows || []).map((r) => r.place))];
    const shown = (rows || []).filter((r) => (!field || r.field === field) && (!place || r.place === place));
    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: t('crumb.home'), to: '/' }, { label: pickLang('Experiences', EXP_AR.kicker) }]} />
        <div className="azu-kicker">{pickLang('EXPERIENCES', EXP_AR.kicker)}</div>
        <h1 className="azu-title">{pickLang('Experiences', EXP_AR.title)}</h1>
        <p className="azu-intro" dir="auto">{pickLang('Real experiences from students and graduates in internships, skills and work. Every one is reviewed before publishing.', EXP_AR.intro)}</p>
        {session?.user.role === 'admin' && <Review onChange={load} />}
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        {rows && fields.length > 1 && <div className="azu-filters" dir="auto">
            <button type="button" className={`azu-filter${!field ? ' is-on' : ''}`} onClick={() => setField('')}>{pickLang('All fields', EXP_AR.allFields)}</button>
            {fields.map((x) => <button key={x} type="button" className={`azu-filter${field === x ? ' is-on' : ''}`} onClick={() => setField(x)}>{x}</button>)}
        </div>}
        {rows && places.length > 1 && <div className="azu-filters" dir="auto">
            <button type="button" className={`azu-filter${!place ? ' is-on' : ''}`} onClick={() => setPlace('')}>{pickLang('All places', EXP_AR.allPlaces)}</button>
            {places.map((x) => <button key={x} type="button" className={`azu-filter${place === x ? ' is-on' : ''}`} onClick={() => setPlace(x)}>{x}</button>)}
        </div>}
        {!rows && !err && <p className="azu-admin-note" dir="auto">{pickLang('One moment…', EXP_AR.loading)}</p>}
        {rows && rows.length === 0 && <p className="azu-sched-empty" dir="auto">{pickLang('No published experiences yet. The first ones are coming soon, and you can share yours below.', EXP_AR.empty)}</p>}
        {rows && rows.length > 0 && shown.length === 0 && <p className="azu-sched-empty" dir="auto">{pickLang('No experiences match this choice.', EXP_AR.noMatch)}</p>}
        <div className="azu-exp-grid">{shown.map((e) => <ExpCard key={e.id} e={e} reaction={
            <HeartBtn n={hearts ? (hearts[e.id]?.n ?? 0) : null} mine={!!hearts?.[e.id]?.mine} busy={heartBusy === e.id} onToggle={() => toggleHeart(e.id)} />
        } />)}</div>
        {heartMsg && <p className="azu-admin-note" role="status" dir="auto">{heartMsg} {!session && <Link to="/signin">{pickLang('Sign in', EXP_AR.signIn)}</Link>}</p>}
        <ShareForm onDone={() => undefined} />
    </section>;
}
