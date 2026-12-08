import { t, useLang } from './i18n';
import React from 'react';
import { t as tr, dateLoc } from './i18n';
import { Link } from '@app/router';
import { useAuth, ensureFreshToken, SUPA_URL, SUPA_KEY } from './auth';
import { humanErr } from './errs';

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

const when = (s: string) => { try { return new Date(s).toLocaleString(dateLoc(), { dateStyle: 'short', timeStyle: 'short' }); } catch { return ''; } };

type Cmt = { id: number; name: string; body: string; created_at: string; mine: boolean; reported: boolean };
type ListState = { on: boolean; items: Cmt[] };

export function AboutComments() {
    useLang();
    const session = useAuth();
    const [data, setData] = React.useState<ListState | null>(null);
    const [body, setBody] = React.useState('');
    const [busy, setBusy] = React.useState(false);
    const [msg, setMsg] = React.useState('');
    const [err, setErr] = React.useState('');

    const load = React.useCallback(() => {
        rpc<ListState>('about_comments_list').then(setData).catch(() => setErr(tr('adm.t.could_not_load_comments_right_now_try_refreshing_the_page')));
    }, []);
    React.useEffect(() => { load(); }, [load]);

    const send = async () => {
        setErr(''); setMsg('');
        const b = body.trim();
        if (b.length < 2) { setErr(tr('adm.t.write_a_slightly_longer_comment')); return; }
        setBusy(true);
        try {
            await rpc('about_comment_add', { p_body: b });
            setBody('');
            setMsg('Your comment is posted.');
            load();
        } catch (e) { setErr(humanErr(e, tr('adm.t.something_went_wrong_try_again'))); }
        setBusy(false);
    };

    const report = async (id: number) => {
        setErr('');
        try { await rpc('about_comment_report', { p_id: id }); load(); }
        catch (e) { setErr(humanErr(e, tr('adm.t.something_went_wrong_try_again'))); }
    };

    return <section className="azu-cmts" dir="auto">
        <h3 className="azu-cmts-h">{t('cmt.title')}</h3>
        <p className="azu-cmts-lead">{t('cmt.lead')}</p>

        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        {data && !data.on && <p className="azu-cmts-off">{t('cmt.closed')}</p>}

        {data && data.on && <>
            {session
                ? <div className="azu-cmts-form">
                    <label className="azu-field">{t('cmt.label')}
                        <textarea className="azu-input azu-cmts-text" rows={3} maxLength={800} value={body}
                            onChange={(e) => setBody(e.target.value)} placeholder={t('cmt.ph')} />
                    </label>
                    <div className="azu-cmts-formrow">
                        <span className="azu-cmts-count">{body.trim().length}/800</span>
                        <button type="button" className="azu-btn azu-btn-primary" disabled={busy || body.trim().length < 2} onClick={send}>
                            {busy ? t('cmt.posting') : t('cmt.post')}</button>
                    </div>
                    {msg && <p className="azu-admin-note" role="status">{msg}</p>}
                </div>
                : <p className="azu-cmts-signin">{tr('adm.t.to_comment_you_need_to_be_signed_in')} <Link to="/signin">{tr('adm.t.sign_in')}</Link>.</p>}

            {data.items.length === 0
                ? <p className="azu-cmts-empty">{tr('adm.t.no_comments_yet_be_the_first_to_write_one')}</p>
                : <ul className="azu-cmts-list">
                    {data.items.map((c) => <li key={c.id} className="azu-cmt">
                        <div className="azu-cmt-head">
                            <span className="azu-cmt-name" dir="auto">{c.name}</span>
                            <span className="azu-cmt-when">{when(c.created_at)}</span>
                        </div>
                        <p className="azu-cmt-body" dir="auto">{c.body}</p>
                        {session && !c.mine && <div className="azu-cmt-actions">
                            {c.reported
                                ? <span className="azu-cmt-done">{tr('adm.t.reported')}</span>
                                : <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => report(c.id)}>{tr('adm.t.report')}</button>}
                        </div>}
                    </li>)}
                </ul>}
        </>}
        {!data && !err && <p className="azu-cmts-empty">{tr('adm.t.one_moment')}</p>}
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
        rpc<AdminState>('about_comments_admin').then(setSt).catch((e) => setErr(humanErr(e, tr('adm.t.could_not_load'))));
    }, []);
    React.useEffect(() => { load(); }, [load]);

    const act = async (fn: () => Promise<unknown>, ok: string) => {
        setErr(''); setMsg(''); setBusy(true);
        try { await fn(); setMsg(ok); load(); }
        catch (e) { setErr(humanErr(e, tr('adm.t.something_went_wrong'))); }
        setBusy(false);
    };

    const n = st?.items.length || 0;
    const reported = (st?.items || []).filter((c) => c.reports > 0).length;
    return <div className="azu-admin-card" dir="auto">
        <h3 className="azu-admin-h">{tr('adm.t.about_page_comments')}</h3>
        <p className="azu-admin-note">{tr('adm.t.comments_appear_to_signed_in_students_straight_away_from_her')}</p>
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        {!st && !err && <p className="azu-admin-note">{tr('adm.t.loading')}</p>}
        {st && <>
            <p className="azu-admin-note">{tr('adm.t.status')} <b>{st.on ? 'مفتوحة' : 'مقفولة'}</b> · تعليقات: <b>{n}</b> · تم الإبلاغ: <b>{reported}</b></p>
            <p><button type="button" className="azu-btn azu-btn-outline" disabled={busy}
                onClick={() => act(() => rpc('about_comments_switch', { p_on: !st.on }), st.on ? tr('adm.t.comments_closed_now') : tr('adm.t.comments_open_now'))}>
                {st.on ? tr('adm.t.close_comments') : tr('adm.t.open_comments')}</button></p>
            {n === 0 && <p className="azu-admin-note">{tr('adm.t.no_comments_yet')}</p>}
            {n > 0 && <ul className="azu-cmts-list">
                {st.items.map((c) => <li key={c.id} className="azu-cmt">
                    <div className="azu-cmt-head">
                        <span className="azu-cmt-name" dir="auto">{c.name}</span>
                        <span className="azu-cmt-when">{when(c.created_at)}{c.status === 'hidden' ? ` — ${tr('adm.t.hidden_mark')}` : ''}{c.reports ? ` — ${tr('adm.t.reports_n', { n: c.reports })}` : ''}</span>
                    </div>
                    <p className="azu-cmt-body" dir="auto">{c.body}</p>
                    <div className="azu-cmt-actions">
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy}
                            onClick={() => act(() => rpc('about_comment_hide', { p_id: c.id, p_hide: c.status !== 'hidden' }), c.status === 'hidden' ? 'The comment is visible again.' : 'The comment is hidden.')}>
                            {c.status === 'hidden' ? 'Show' : 'Hide'}</button>
                        {' '}<button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy}
                            onClick={() => act(() => rpc('about_comment_delete', { p_id: c.id }), 'The comment was deleted.')}>{tr('adm.t.delete')}</button>
                    </div>
                </li>)}
            </ul>}
        </>}
        {msg && <p className="azu-admin-note" role="status">{msg}</p>}
    </div>;
}
