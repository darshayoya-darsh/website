import React from 'react';
import { Link } from '@app/router';
import { useAuth, ensureFreshToken, SUPA_URL, SUPA_KEY } from './auth';
import { bylawTracksFor } from './bylaw';

/* العام الدراسي الجديد — التصميم المعتمد:
   إعلان واحد للكل → كل طالب بيسجّل حالته بنفسه (انتقلت / لسه في سنتي / تخرجت) ويختار مساره
   → المدير الأعلى بيشوف الأرقام ويدوس تنفيذ → التنفيذ بيطبّق ردود اللي ردوا بس
   → فيه snapshot وزر تراجع، والزر بيتقفل بعد التنفيذ، وكل عملية في سجل النشاط.
   الحماية في قاعدة البيانات نفسها (security definer + فحص role = 'admin'). */

async function rpc<T>(name: string, body: Record<string, unknown> = {}): Promise<T> {
    const token = await ensureFreshToken();
    const r = await fetch(`${SUPA_URL}/rest/v1/rpc/${name}`, {
        method: 'POST',
        headers: { apikey: SUPA_KEY, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
    });
    if (!r.ok) {
        const d = await r.json().catch(() => ({}));
        throw new Error(typeof d.message === 'string' ? d.message : 'Something went wrong. Try again.');
    }
    return r.json();
}

type Choice = 'promoted' | 'stayed' | 'graduated';
const CHOICES: { id: Choice; title: string; note: string }[] = [
    { id: 'promoted', title: 'I moved up a year', note: 'Your year on the platform goes up by one and your courses change to the new year.' },
    { id: 'stayed', title: 'I am staying in my year', note: 'Your year stays the same. If your track changed, pick it below.' },
    { id: 'graduated', title: 'I graduated', note: 'Your account still opens the platform like any student.' },
];

type MyState = { cycle: { id: number; label: string; status: string } | null; reply: { choice: Choice; new_track: string | null; replied_at: string } | null };

/* ---------- صفحة الطالب: سجّل حالتك ---------- */
export function YearStatusPage() {
    const session = useAuth();
    const u = session?.user;
    const [data, setData] = React.useState<MyState | null>(null);
    const [choice, setChoice] = React.useState<Choice>('promoted');
    const [track, setTrack] = React.useState('');
    const [busy, setBusy] = React.useState(false);
    const [msg, setMsg] = React.useState('');
    const [err, setErr] = React.useState('');

    const load = React.useCallback(() => {
        rpc<MyState>('yt_my')
            .then((d) => {
                setData(d);
                if (d.reply) { setChoice(d.reply.choice); setTrack(d.reply.new_track || ''); }
            })
            .catch((e) => setErr(e instanceof Error ? e.message : 'Could not load.'));
    }, []);
    React.useEffect(() => { if (session) load(); }, [session, load]);

    const open = data?.cycle?.status === 'announced';
    const nextYear = choice === 'promoted' ? Math.min((u?.year || 1) + 1, 4) : (u?.year || 1);
    const tracks = u?.faculty && u?.department ? bylawTracksFor(u.faculty, u.department, nextYear) : [];
    const needTrack = choice !== 'graduated' && tracks.length > 1;

    const send = async () => {
        setErr(''); setMsg('');
        if (needTrack && !track) { setErr('Choose your track first.'); return; }
        setBusy(true);
        try {
            const t = choice === 'graduated' ? null : (tracks.length === 1 ? tracks[0].track : (track || null));
            await rpc('yt_reply', { p_choice: choice, p_track: t });
            setMsg('Your answer is saved. You can change it until the administration applies it.');
            load();
        } catch (e) { setErr(e instanceof Error ? e.message : 'Something went wrong.'); }
        setBusy(false);
    };

    const head = <>
        <div className="azu-kicker">NEW ACADEMIC YEAR</div>
        <h1 className="azu-title">Record your status</h1>
    </>;

    if (!session) {
        return <section className="azu-section azu-flow">{head}
            <p dir="auto">This page is for registered students. Sign in first.</p>
            <p><Link to="/signin" className="azu-btn azu-btn-primary">Sign in</Link></p>
        </section>;
    }

    return <section className="azu-section azu-flow">{head}
        {err && <p className="azu-admin-err" dir="auto" role="alert">{err}</p>}
        {!data && !err && <p dir="auto">One moment…</p>}
        {data && !data.cycle && <p dir="auto">There is no open announcement right now. When the administration starts the new academic year, you will get a notification and the sign-up page will appear here.</p>}
        {data && data.cycle && <>
            <p className="azu-admin-note" dir="auto">Academic year: <b>{data.cycle.label}</b></p>
            {data.cycle.status === 'executed' && <p dir="auto">The answers of students who replied have been applied. If yours was applied, your year and track are already updated. You can check the <Link to="/academic">Academic</Link> page.</p>}
            {data.cycle.status === 'undone' && <p dir="auto">The administration undid the changes. Your details are as they were, and sign-up is closed for this cycle.</p>}
            {open && <>
                <fieldset className="azu-fieldset" dir="auto">
                    <legend>Your status in the new year</legend>
                    {CHOICES.map((c) => <label key={c.id} className="azu-choice">
                        <input type="radio" name="yt-choice" checked={choice === c.id} onChange={() => { setChoice(c.id); setTrack(''); }} />
                        <span><b>{c.title}</b><br /><small>{c.note}</small></span>
                    </label>)}
                </fieldset>
                {needTrack && <label className="azu-field" dir="auto">Your new track
                    <select className="azu-input" value={track} onChange={(e) => setTrack(e.target.value)}>
                        <option value="">Choose…</option>
                        {tracks.map((t) => <option key={t.track} value={t.track}>{t.track}</option>)}
                    </select>
                </label>}
                {choice === 'promoted' && <p className="azu-admin-note" dir="auto">Your year moves from {u?.year || '—'} to {nextYear} when the administration applies it.</p>}
                <p><button type="button" className="azu-btn azu-btn-primary" disabled={busy} onClick={send}>{busy ? 'Saving…' : (data.reply ? 'Edit my answer' : 'Save my answer')}</button></p>
            </>}
            {data.reply && <p className="azu-admin-note" dir="auto" role="status">Your current answer: <b>{CHOICES.find((c) => c.id === data.reply?.choice)?.title}</b>{data.reply.new_track ? ` — track: ${data.reply.new_track}` : ''}.</p>}
            {msg && <p className="azu-admin-note" dir="auto" role="status">{msg}</p>}
        </>}
    </section>;
}

/* ---------- كارت المدير الأعلى ---------- */
type Counts = { students: number; replied: number; pending: number; promoted: number; stayed: number; graduated: number };
type LogRow = { ts: string; action: string; actor_email: string | null; detail: Record<string, unknown> };
type AdminState = { cycle: { id: number; label: string; status: string; created_at: string; executed_at: string | null; executed_count: number | null; undone_at: string | null } | null; counts: Counts; log: LogRow[] };

const ACTION_AR: Record<string, string> = {
    'year_transfer.announce': 'Announcement',
    'year_transfer.execute': 'Applied',
    'year_transfer.undo': 'Undone',
};
const when = (s: string) => { try { return new Date(s).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' }); } catch { return s; } };

export function YearTransfer() {
    const [st, setSt] = React.useState<AdminState | null>(null);
    const [label, setLabel] = React.useState(() => { const y = new Date().getFullYear(); return `${y}/${y + 1}`; });
    const [word, setWord] = React.useState('');
    const [confirmUndo, setConfirmUndo] = React.useState(false);
    const [busy, setBusy] = React.useState(false);
    const [msg, setMsg] = React.useState('');
    const [err, setErr] = React.useState('');

    const load = React.useCallback(() => {
        rpc<AdminState>('yt_state').then(setSt).catch((e) => setErr(e instanceof Error ? e.message : 'Could not load.'));
    }, []);
    React.useEffect(() => { load(); }, [load]);

    const act = async (fn: () => Promise<unknown>, ok: string) => {
        setErr(''); setMsg(''); setBusy(true);
        try { await fn(); setMsg(ok); setWord(''); setConfirmUndo(false); load(); }
        catch (e) { setErr(e instanceof Error ? e.message : 'Something went wrong.'); }
        setBusy(false);
    };

    const c = st?.cycle;
    const n = st?.counts;
    return <div className="azu-admin-card" dir="auto">
        <h3 className="azu-admin-h">New academic year</h3>
        <p className="azu-admin-note">One announcement for everyone, and every student records their own status from the Record your status page. Applying it changes only the students who replied; anyone who did not reply keeps their details. Supervisor accounts are not touched.</p>

        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        {!st && !err && <p className="azu-admin-note">Loading…</p>}

        {st && !c && <>
            <p className="azu-admin-note">There is no open cycle. Active students: <b>{n?.students ?? 0}</b>.</p>
            <label className="azu-field">Academic year name
                <input className="azu-input" value={label} onChange={(e) => setLabel(e.target.value)} maxLength={40} />
            </label>
            <p><button type="button" className="azu-btn azu-btn-primary" disabled={busy || !label.trim()}
                onClick={() => act(() => rpc('yt_announce', { p_label: label.trim() }), 'The announcement was made and one notification was sent to every student.')}>
                {busy ? 'Sending…' : 'Send the announcement to everyone'}</button></p>
        </>}

        {st && c && <>
            <p className="azu-admin-note">Cycle: <b>{c.label}</b> — status: <b>{c.status === 'announced' ? 'announced, waiting to be applied' : c.status === 'executed' ? 'applied' : 'cancelled by undo'}</b>{c.executed_at ? ` (applied: ${when(c.executed_at)})` : ''}</p>
            <ul className="azu-admin-note">
                <li>Active students: <b>{n?.students}</b></li>
                <li>Replied: <b>{n?.replied}</b> · Not yet: <b>{n?.pending}</b></li>
                <li>Moved up a year: <b>{n?.promoted}</b> · Staying: <b>{n?.stayed}</b> · Graduated: <b>{n?.graduated}</b></li>
                {c.status !== 'announced' && <li>Accounts changed when applied: <b>{c.executed_count ?? 0}</b></li>}
            </ul>

            {c.status === 'announced' && <>
                <label className="azu-field">To confirm, type the word «تنفيذ»
                    <input className="azu-input" value={word} onChange={(e) => setWord(e.target.value)} placeholder="تنفيذ" />
                </label>
                <p><button type="button" className="azu-btn azu-btn-primary" disabled={busy || word.trim() !== 'تنفيذ'}
                    onClick={() => act(() => rpc('yt_execute', { p_confirm: 'تنفيذ' }), 'Only the answers of students who replied were applied. The button is now locked.')}>
                    {busy ? 'Applying…' : 'Apply the answers of students who replied'}</button></p>
            </>}

            {c.status === 'executed' && <>
                <p className="azu-admin-note">The button is locked after applying. If you need to put everything back, use Undo, which restores the year and track from the snapshot saved before applying.</p>
                {!confirmUndo
                    ? <p><button type="button" className="azu-btn azu-btn-outline" disabled={busy} onClick={() => setConfirmUndo(true)}>Undo the changes</button></p>
                    : <p><button type="button" className="azu-btn azu-btn-primary" disabled={busy}
                        onClick={() => act(() => rpc('yt_undo'), 'Every changed account was restored.')}>
                        {busy ? 'Restoring…' : 'Yes, put everything back' }</button>
                        {' '}<button type="button" className="azu-btn azu-btn-outline" disabled={busy} onClick={() => setConfirmUndo(false)}>Cancel</button></p>}
            </>}

            {c.status === 'undone' && <p className="azu-admin-note">This cycle was cancelled by an undo. You can make a new announcement above once you are done.</p>}

            {(st.log || []).length > 0 && <div className="azu-admin-note">
                <b>Activity log</b>
                <ul>{st.log.map((r, i) => <li key={i}>{when(r.ts)} — {ACTION_AR[r.action] || r.action} — {r.actor_email || '—'}</li>)}</ul>
            </div>}
        </>}

        {msg && <p className="azu-admin-note" role="status">{msg}</p>}
    </div>;
}

/* تنبيه صغير للطالب اللي من غير مسار: بيكمل عادي، بس بنذكّره. */
export function TrackNotice() {
    const session = useAuth();
    const u = session?.user;
    if (!u || u.role !== 'student') return null;
    if (u.track) return null;
    return <div className="azu-track-notice" dir="auto" role="status">
        <span>You have not chosen your track yet. You can carry on as normal, and pick your track from the <Link to="/academic">Academic</Link> page whenever you like.</span>
    </div>;
}
