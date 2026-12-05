import React from 'react';
import { Link } from '@app/router';
import { useAuth } from './auth';
import { fetchMe, joinRace, leaveRace, fetchBoard, useRaceTick, type Me, type Row } from './studyRace';

const fmt = (m: number) => (m >= 60 ? `${Math.floor(m / 60)} س ${m % 60} د` : `${m} د`);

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
        try { setErr(''); const m = await fetchMe(); setMe(m); if (m.joined) setRows(await fetchBoard(period)); }
        catch (e) { setErr((e as Error).message); }
    }, [period]);
    React.useEffect(() => { if (session) void reload(); else { setMe(null); setRows(null); } }, [session?.user.id, period, stamp, tick, reload]);

    const wrap = async (f: () => Promise<unknown>) => { setBusy(true); setErr(''); try { await f(); setStamp((n) => n + 1); } catch (e) { setErr((e as Error).message); } finally { setBusy(false); } };

    return <div className="azu-pl-race" dir="auto">
        <h3 className="azu-pl-h">سباق المذاكرة</h3>
        {!session && <p className="azu-pt-note">السباق لأعضاء المنصة المسجلين بس. <Link to="/signin">سجّل دخولك</Link> عشان تشارك. المؤقت فوق شغال لك من غير حساب.</p>}
        {session && me && !me.joined && <div className="azu-pl-card">
            <p>الدقايق اللي بيعدّها المؤقت في جولات المذاكرة المكتملة بتتجمع لحسابك وتترتب مع باقي الأعضاء. المشاركة اختيارية، ولا حاجة بتتبعت للخادم قبل ما تنضم. تقدر تنسحب في أي وقت بزر الانسحاب، وده بيمسح اسمك ودقايقك من اللوحة. اللوحة بتظهر للأعضاء المسجلين فقط، ومش للزوار ولا محركات البحث.</p>
            <p className="azu-pt-note">هتظهر في اللوحة باسم حسابك: <b>{session.user.fullName || 'غير مكتوب'}</b>. لو الاسم غلط عدّله من صفحة حسابك الأول.</p>
            <label className="azu-pl-chk"><input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} /> موافق إن اسمي الحقيقي (اسم حسابي) ودقايق مذاكرتي يظهروا لباقي الأعضاء المسجلين في المنصة، وأقدر أنسحب في أي وقت بزر الانسحاب.</label>
            <button type="button" className="azu-pl-btn" disabled={!agree || busy || !(session.user.fullName || '').trim()} onClick={() => wrap(() => joinRace())}>انضم للسباق</button>
        </div>}
        {session && me?.joined && <>
            <p className="azu-pt-note">أنت في السباق باسمك: <b>{me.nickname}</b>. هذا الأسبوع: <b>{fmt(me.week_minutes)}</b> · الإجمالي: <b>{fmt(me.total_minutes)}</b></p>
            <div className="azu-pl-ctl">
                <button type="button" className={'azu-pl-btn' + (period === 'week' ? '' : ' is-ghost')} onClick={() => setPeriod('week')}>الأسبوع</button>
                <button type="button" className={'azu-pl-btn' + (period === 'all' ? '' : ' is-ghost')} onClick={() => setPeriod('all')}>كل الوقت</button>
            </div>
            {rows && (rows.length ? <ol className="azu-pl-board">{rows.map((r) => <li key={r.rank + r.nickname} className={r.is_me ? 'is-me' : ''}><span className="r">{r.rank}</span><span className="n">{r.nickname}{r.is_me ? ' (أنت)' : ''}</span><span className="m">{fmt(r.minutes)}</span></li>)}</ol>
                : <p className="azu-pt-note">لسه محدش سجّل دقايق. ابدأ جولة مذاكرة فوق.</p>)}
            <p className="azu-pt-note">الدقايق هي وقت المؤقت المسجّل على الخادم لجولات المذاكرة (مش دليل إنك فعلاً بتذاكر). الأسبوع يبدأ السبت بتوقيت القاهرة. الجولة اللي توقفها بتتحسب بالوقت اللي مرّ فعلاً، والجولة اللي تقفل الصفحة قبل نهايتها مش بتتحسب. أقصى حد 16 ساعة في اليوم.</p>
        </>}
        {session && me?.joined && <div className="azu-pl-ctl">
            {!leaving
                ? <button type="button" className="azu-pl-btn is-ghost" disabled={busy} onClick={() => setLeaving(true)}>انسحب من السباق</button>
                : <><span className="azu-pt-note">هيتمسح اسمك ودقايقك من اللوحة نهائيًا. متأكد؟</span>
                    <button type="button" className="azu-pl-btn" disabled={busy} onClick={() => { void wrap(async () => { await leaveRace(); setLeaving(false); }); }}>أيوه، انسحب</button>
                    <button type="button" className="azu-pl-btn is-ghost" disabled={busy} onClick={() => setLeaving(false)}>إلغاء</button></>}
        </div>}
        {err && <p className="azu-pl-err" role="alert">{err}</p>}
    </div>;
}
