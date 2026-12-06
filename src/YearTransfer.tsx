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
    { id: 'promoted', title: 'انتقلت للسنة التالية', note: 'سنتك على المنصة هتزيد سنة، ومقرراتك هتتغيّر للسنة الجديدة.' },
    { id: 'stayed', title: 'لسه في سنتي', note: 'سنتك زي ما هي. لو مسارك اتغيّر اختاره من تحت.' },
    { id: 'graduated', title: 'تخرجت', note: 'حسابك هيفضل يفتح المنصة عادي زي أي طالب.' },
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
        if (needTrack && !track) { setErr('اختر مسارك الأول.'); return; }
        setBusy(true);
        try {
            const t = choice === 'graduated' ? null : (tracks.length === 1 ? tracks[0].track : (track || null));
            await rpc('yt_reply', { p_choice: choice, p_track: t });
            setMsg('اتسجّل ردّك. تقدر تعدّله لحد ما الإدارة تنفّذ.');
            load();
        } catch (e) { setErr(e instanceof Error ? e.message : 'Something went wrong.'); }
        setBusy(false);
    };

    const head = <>
        <div className="azu-kicker">NEW ACADEMIC YEAR</div>
        <h1 className="azu-title">سجّل حالتك</h1>
    </>;

    if (!session) {
        return <section className="azu-section azu-flow">{head}
            <p dir="auto">الصفحة دي للطلبة المسجلين. سجّل الدخول الأول.</p>
            <p><Link to="/signin" className="azu-btn azu-btn-primary">Sign in</Link></p>
        </section>;
    }

    return <section className="azu-section azu-flow">{head}
        {err && <p className="azu-admin-err" dir="auto" role="alert">{err}</p>}
        {!data && !err && <p dir="auto">One moment…</p>}
        {data && !data.cycle && <p dir="auto">مفيش إعلان مفتوح دلوقتي. لما تبدأ الإدارة العام الدراسي الجديد هتلاقي إشعار وصفحة التسجيل هنا.</p>}
        {data && data.cycle && <>
            <p className="azu-admin-note" dir="auto">العام الدراسي: <b>{data.cycle.label}</b></p>
            {data.cycle.status === 'executed' && <p dir="auto">اتنفّذت ردود الطلبة اللي ردوا. لو ردّك اتنفّذ، سنتك ومسارك اتحدّثوا بالفعل. تقدر تراجع صفحة <Link to="/academic">Academic</Link>.</p>}
            {data.cycle.status === 'undone' && <p dir="auto">الإدارة رجّعت التغييرات. بياناتك زي ما كانت، والتسجيل مقفول في الدورة دي.</p>}
            {open && <>
                <fieldset className="azu-fieldset" dir="auto">
                    <legend>حالتك في العام الجديد</legend>
                    {CHOICES.map((c) => <label key={c.id} className="azu-choice">
                        <input type="radio" name="yt-choice" checked={choice === c.id} onChange={() => { setChoice(c.id); setTrack(''); }} />
                        <span><b>{c.title}</b><br /><small>{c.note}</small></span>
                    </label>)}
                </fieldset>
                {needTrack && <label className="azu-field" dir="auto">مسارك الجديد
                    <select className="azu-input" value={track} onChange={(e) => setTrack(e.target.value)}>
                        <option value="">Choose…</option>
                        {tracks.map((t) => <option key={t.track} value={t.track}>{t.track}</option>)}
                    </select>
                </label>}
                {choice === 'promoted' && <p className="azu-admin-note" dir="auto">سنتك هتتحوّل من {u?.year || '—'} لـ {nextYear} لما الإدارة تنفّذ.</p>}
                <p><button type="button" className="azu-btn azu-btn-primary" disabled={busy} onClick={send}>{busy ? 'بنسجّل…' : (data.reply ? 'عدّل ردّي' : 'سجّل ردّي')}</button></p>
            </>}
            {data.reply && <p className="azu-admin-note" dir="auto" role="status">ردّك الحالي: <b>{CHOICES.find((c) => c.id === data.reply?.choice)?.title}</b>{data.reply.new_track ? ` — المسار: ${data.reply.new_track}` : ''}.</p>}
            {msg && <p className="azu-admin-note" dir="auto" role="status">{msg}</p>}
        </>}
    </section>;
}

/* ---------- كارت المدير الأعلى ---------- */
type Counts = { students: number; replied: number; pending: number; promoted: number; stayed: number; graduated: number };
type LogRow = { ts: string; action: string; actor_email: string | null; detail: Record<string, unknown> };
type AdminState = { cycle: { id: number; label: string; status: string; created_at: string; executed_at: string | null; executed_count: number | null; undone_at: string | null } | null; counts: Counts; log: LogRow[] };

const ACTION_AR: Record<string, string> = {
    'year_transfer.announce': 'إعلان',
    'year_transfer.execute': 'تنفيذ',
    'year_transfer.undo': 'تراجع',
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
        <h3 className="azu-admin-h">العام الدراسي الجديد</h3>
        <p className="azu-admin-note">إعلان واحد للكل، وكل طالب بيسجّل حالته بنفسه من صفحة «سجّل حالتك». التنفيذ بيطبّق ردود اللي ردوا بس — اللي مردّش بياناته زي ما هي. مفيش أي لمس لحسابات المشرفين.</p>

        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        {!st && !err && <p className="azu-admin-note">جاري التحميل…</p>}

        {st && !c && <>
            <p className="azu-admin-note">مفيش دورة مفتوحة. الطلبة النشطين: <b>{n?.students ?? 0}</b>.</p>
            <label className="azu-field">اسم العام الدراسي
                <input className="azu-input" value={label} onChange={(e) => setLabel(e.target.value)} maxLength={40} />
            </label>
            <p><button type="button" className="azu-btn azu-btn-primary" disabled={busy || !label.trim()}
                onClick={() => act(() => rpc('yt_announce', { p_label: label.trim() }), 'اتعمل الإعلان واتبعت إشعار واحد لكل الطلبة.')}>
                {busy ? 'بنبعت…' : 'ابعت الإعلان للكل'}</button></p>
        </>}

        {st && c && <>
            <p className="azu-admin-note">الدورة: <b>{c.label}</b> — الحالة: <b>{c.status === 'announced' ? 'معلنة ومستنية تنفيذ' : c.status === 'executed' ? 'اتنفّذت' : 'اتلغت بتراجع'}</b>{c.executed_at ? ` (تنفيذ: ${when(c.executed_at)})` : ''}</p>
            <ul className="azu-admin-note">
                <li>طلبة نشطين: <b>{n?.students}</b></li>
                <li>ردّوا: <b>{n?.replied}</b> · لسه مردّوش: <b>{n?.pending}</b></li>
                <li>انتقلت للسنة التالية: <b>{n?.promoted}</b> · لسه في سنتي: <b>{n?.stayed}</b> · تخرجت: <b>{n?.graduated}</b></li>
                {c.status !== 'announced' && <li>حسابات اتغيّرت في التنفيذ: <b>{c.executed_count ?? 0}</b></li>}
            </ul>

            {c.status === 'announced' && <>
                <label className="azu-field">للتأكيد اكتب كلمة «تنفيذ»
                    <input className="azu-input" value={word} onChange={(e) => setWord(e.target.value)} placeholder="تنفيذ" />
                </label>
                <p><button type="button" className="azu-btn azu-btn-primary" disabled={busy || word.trim() !== 'تنفيذ'}
                    onClick={() => act(() => rpc('yt_execute', { p_confirm: 'تنفيذ' }), 'اتنفّذت ردود اللي ردوا بس. الزر اتقفل بعد التنفيذ.')}>
                    {busy ? 'بننفّذ…' : 'تنفيذ ردود اللي ردوا'}</button></p>
            </>}

            {c.status === 'executed' && <>
                <p className="azu-admin-note">الزر مقفول بعد التنفيذ. لو محتاج ترجّع كل حاجة زي ما كانت، استخدم التراجع (بيرجّع السنة والمسار من النسخة المحفوظة قبل التنفيذ).</p>
                {!confirmUndo
                    ? <p><button type="button" className="azu-btn azu-btn-outline" disabled={busy} onClick={() => setConfirmUndo(true)}>تراجع عن التنفيذ</button></p>
                    : <p><button type="button" className="azu-btn azu-btn-primary" disabled={busy}
                        onClick={() => act(() => rpc('yt_undo'), 'اترجّعت بيانات كل الحسابات اللي اتغيّرت.')}>
                        {busy ? 'بنرجّع…' : 'أيوة، رجّع كل حاجة زي ما كانت'}</button>
                        {' '}<button type="button" className="azu-btn azu-btn-outline" disabled={busy} onClick={() => setConfirmUndo(false)}>Cancel</button></p>}
            </>}

            {c.status === 'undone' && <p className="azu-admin-note">الدورة دي اتلغت بتراجع. تقدر تعمل إعلان جديد من فوق بعد ما تخلص.</p>}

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
