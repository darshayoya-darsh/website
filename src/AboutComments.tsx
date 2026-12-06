import React from 'react';
import { Link } from '@app/router';
import { useAuth, ensureFreshToken, SUPA_URL, SUPA_KEY } from './auth';

/* تعليقات صفحة About: للمسجلين بس، بتظهر فورًا، وفيها زر إبلاغ.
   المدير الأعلى بس يقدر يخفي/يمسح تعليق ويقفل التعليقات — الحماية في قاعدة البيانات. */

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

const when = (s: string) => { try { return new Date(s).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' }); } catch { return ''; } };

type Cmt = { id: number; name: string; body: string; created_at: string; mine: boolean; reported: boolean };
type ListState = { on: boolean; items: Cmt[] };

export function AboutComments() {
    const session = useAuth();
    const [data, setData] = React.useState<ListState | null>(null);
    const [body, setBody] = React.useState('');
    const [busy, setBusy] = React.useState(false);
    const [msg, setMsg] = React.useState('');
    const [err, setErr] = React.useState('');

    const load = React.useCallback(() => {
        rpc<ListState>('about_comments_list').then(setData).catch(() => setErr('Could not load comments right now. Try refreshing the page.'));
    }, []);
    React.useEffect(() => { load(); }, [load]);

    const send = async () => {
        setErr(''); setMsg('');
        const b = body.trim();
        if (b.length < 2) { setErr('Write a slightly longer comment.'); return; }
        setBusy(true);
        try {
            await rpc('about_comment_add', { p_body: b });
            setBody('');
            setMsg('Your comment is posted.');
            load();
        } catch (e) { setErr(e instanceof Error ? e.message : 'Something went wrong. Try again.'); }
        setBusy(false);
    };

    const report = async (id: number) => {
        setErr('');
        try { await rpc('about_comment_report', { p_id: id }); load(); }
        catch (e) { setErr(e instanceof Error ? e.message : 'Something went wrong. Try again.'); }
    };

    return <section className="azu-cmts" dir="auto">
        <h3 className="azu-cmts-h">Comments and feedback</h3>
        <p className="azu-cmts-lead">If you have an opinion or a note on the platform, write it here. Comments appear immediately, and only signed-in users can post.</p>

        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        {data && !data.on && <p className="azu-cmts-off">Comments are closed right now.</p>}

        {data && data.on && <>
            {session
                ? <div className="azu-cmts-form">
                    <label className="azu-field">Your comment
                        <textarea className="azu-input azu-cmts-text" rows={3} maxLength={800} value={body}
                            onChange={(e) => setBody(e.target.value)} placeholder="Write your opinion or note…" />
                    </label>
                    <div className="azu-cmts-formrow">
                        <span className="azu-cmts-count">{body.trim().length}/800</span>
                        <button type="button" className="azu-btn azu-btn-primary" disabled={busy || body.trim().length < 2} onClick={send}>
                            {busy ? 'Posting…' : 'Post comment'}</button>
                    </div>
                    {msg && <p className="azu-admin-note" role="status">{msg}</p>}
                </div>
                : <p className="azu-cmts-signin">To comment you need to be signed in: <Link to="/signin">Sign in</Link>.</p>}

            {data.items.length === 0
                ? <p className="azu-cmts-empty">No comments yet. Be the first to write one.</p>
                : <ul className="azu-cmts-list">
                    {data.items.map((c) => <li key={c.id} className="azu-cmt">
                        <div className="azu-cmt-head">
                            <span className="azu-cmt-name" dir="auto">{c.name}</span>
                            <span className="azu-cmt-when">{when(c.created_at)}</span>
                        </div>
                        <p className="azu-cmt-body" dir="auto">{c.body}</p>
                        {session && !c.mine && <div className="azu-cmt-actions">
                            {c.reported
                                ? <span className="azu-cmt-done">Reported</span>
                                : <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => report(c.id)}>Report</button>}
                        </div>}
                    </li>)}
                </ul>}
        </>}
        {!data && !err && <p className="azu-cmts-empty">One moment…</p>}
    </section>;
}

/* ---------- كارت المدير الأعلى ---------- */
type AdminCmt = { id: number; name: string; body: string; created_at: string; status: string; reports: number };
type AdminState = { on: boolean; items: AdminCmt[] };

export function AboutCommentsAdmin() {
    const [st, setSt] = React.useState<AdminState | null>(null);
    const [busy, setBusy] = React.useState(false);
    const [msg, setMsg] = React.useState('');
    const [err, setErr] = React.useState('');

    const load = React.useCallback(() => {
        rpc<AdminState>('about_comments_admin').then(setSt).catch((e) => setErr(e instanceof Error ? e.message : 'Could not load.'));
    }, []);
    React.useEffect(() => { load(); }, [load]);

    const act = async (fn: () => Promise<unknown>, ok: string) => {
        setErr(''); setMsg(''); setBusy(true);
        try { await fn(); setMsg(ok); load(); }
        catch (e) { setErr(e instanceof Error ? e.message : 'Something went wrong.'); }
        setBusy(false);
    };

    const n = st?.items.length || 0;
    const reported = (st?.items || []).filter((c) => c.reports > 0).length;
    return <div className="azu-admin-card" dir="auto">
        <h3 className="azu-admin-h">About page comments</h3>
        <p className="azu-admin-note">Comments appear to signed-in students straight away. From here you can close comments entirely, or hide or delete a comment. Hiding, deleting and closing are for the super admin only.</p>
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        {!st && !err && <p className="azu-admin-note">Loading…</p>}
        {st && <>
            <p className="azu-admin-note">Status: <b>{st.on ? 'open' : 'closed'}</b> · comments: <b>{n}</b> · reported: <b>{reported}</b></p>
            <p><button type="button" className="azu-btn azu-btn-outline" disabled={busy}
                onClick={() => act(() => rpc('about_comments_switch', { p_on: !st.on }), st.on ? 'Comments are now closed.' : 'Comments are now open.')}>
                {st.on ? 'Close comments' : 'Open comments'}</button></p>
            {n === 0 && <p className="azu-admin-note">No comments yet.</p>}
            {n > 0 && <ul className="azu-cmts-list">
                {st.items.map((c) => <li key={c.id} className="azu-cmt">
                    <div className="azu-cmt-head">
                        <span className="azu-cmt-name" dir="auto">{c.name}</span>
                        <span className="azu-cmt-when">{when(c.created_at)}{c.status === 'hidden' ? ' — hidden' : ''}{c.reports ? ` — reports: ${c.reports}` : ''}</span>
                    </div>
                    <p className="azu-cmt-body" dir="auto">{c.body}</p>
                    <div className="azu-cmt-actions">
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy}
                            onClick={() => act(() => rpc('about_comment_hide', { p_id: c.id, p_hide: c.status !== 'hidden' }), c.status === 'hidden' ? 'The comment is visible again.' : 'The comment is hidden.')}>
                            {c.status === 'hidden' ? 'Show' : 'Hide'}</button>
                        {' '}<button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy}
                            onClick={() => act(() => rpc('about_comment_delete', { p_id: c.id }), 'The comment was deleted.')}>Delete</button>
                    </div>
                </li>)}
            </ul>}
        </>}
        {msg && <p className="azu-admin-note" role="status">{msg}</p>}
    </div>;
}
