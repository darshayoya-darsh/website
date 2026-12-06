import React from 'react';
import { Link } from '@app/router';
import { useAuth } from './auth';
import { fetchMe, joinRace, leaveRace, fetchBoard, useRaceTick, type Me, type Row } from './studyRace';
import { humanErr } from './errs';

const fmt = (m: number) => (m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} m` : `${m} m`);

export function StudyRace() {
    const session = useAuth();
    const tick = useRaceTick();
    const [me, setMe] = React.useState<Me | null>(null);
    const [period, setPeriod] = React.useState<'week' | 'all'>('week');
    const [rows, setRows] = React.useState<Row[] | null>(null);
    const [agree, setAgree] = React.useState(false);
    const [leaving, setLeaving] = React.useState(false);
    const [err, setErr] = React.useState('');
    const [busy, setBusy] = React.useState(false);
    const [stamp, setStamp] = React.useState(0);

    const reload = React.useCallback(async () => {
        try { setErr(''); const m = await fetchMe(); setMe(m); if (m?.joined) setRows(await fetchBoard(period)); }
        catch (e) { setErr(humanErr(e)); }
    }, [period]);
    React.useEffect(() => { if (session) void reload(); else { setMe(null); setRows(null); } }, [session?.user.id, period, stamp, tick, reload]);

    const wrap = async (f: () => Promise<unknown>) => { setBusy(true); setErr(''); try { await f(); setStamp((n) => n + 1); } catch (e) { setErr(humanErr(e)); } finally { setBusy(false); } };

    return <div className="azu-pl-race" dir="auto">
        <h3 className="azu-pl-h">Study race</h3>
        {!session && <p className="azu-pt-note">The race is for registered platform members only. <Link to="/signin">Sign in</Link> to take part. The timer above works for you without an account.</p>}
        {session && me && !me.joined && <div className="azu-pl-card">
            <p>The minutes the timer counts in completed study rounds are added to your account and ranked against other members. Taking part is optional, and nothing is sent to the server before you join. You can leave at any time with the leave button, which deletes your name and minutes from the board. The board is shown to registered members only, not to visitors or search engines.</p>
            <p className="azu-pt-note">You will appear on the board under your account name: <b>{session.user.fullName || 'not set'}</b>. If the name is wrong, edit it from your account page first.</p>
            <label className="azu-pl-chk"><input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} /> I agree that my real name (my account name) and my study minutes are shown to the other registered members of the platform, and I can leave at any time with the leave button.</label>
            <button type="button" className="azu-pl-btn" disabled={!agree || busy || !(session.user.fullName || '').trim()} onClick={() => wrap(() => joinRace())}>Join the race</button>
        </div>}
        {session && me?.joined && <>
            <p className="azu-pt-note">You are in the race as: <b>{me.nickname}</b>. This week: <b>{fmt(me.week_minutes)}</b> · Total: <b>{fmt(me.total_minutes)}</b></p>
            <div className="azu-pl-ctl">
                <button type="button" className={'azu-pl-btn' + (period === 'week' ? '' : ' is-ghost')} onClick={() => setPeriod('week')}>This week</button>
                <button type="button" className={'azu-pl-btn' + (period === 'all' ? '' : ' is-ghost')} onClick={() => setPeriod('all')}>All time</button>
            </div>
            {rows && (rows.length ? <ol className="azu-pl-board">{rows.map((r) => <li key={r.rank + r.nickname} className={r.is_me ? 'is-me' : ''}><span className="r">{r.rank}</span><span className="n">{r.nickname}{r.is_me ? ' (you)' : ''}</span><span className="m">{fmt(r.minutes)}</span></li>)}</ol>
                : <p className="azu-pt-note">Nobody has logged minutes yet. Start a study round above.</p>)}
            <p className="azu-pt-note">Minutes are the timer time recorded on the server for study rounds (not proof that you actually studied). The week starts on Saturday, Cairo time. A round you stop is counted for the time that actually passed, and a round where you close the page before it ends is not counted. The maximum is 16 hours per day.</p>
        </>}
        {session && me?.joined && <div className="azu-pl-ctl">
            {!leaving
                ? <button type="button" className="azu-pl-btn is-ghost" disabled={busy} onClick={() => setLeaving(true)}>Leave the race</button>
                : <><span className="azu-pt-note">Your name and minutes will be deleted from the board permanently. Are you sure?</span>
                    <button type="button" className="azu-pl-btn" disabled={busy} onClick={() => { void wrap(async () => { await leaveRace(); setLeaving(false); }); }}>Yes, leave</button>
                    <button type="button" className="azu-pl-btn is-ghost" disabled={busy} onClick={() => setLeaving(false)}>Cancel</button></>}
        </div>}
        {err && <p className="azu-pl-err" role="alert">{err}</p>}
    </div>;
}
