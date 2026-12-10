import React from 'react';
import { FACULTIES, DEPARTMENTS, YEAR_NAMES } from './data';
import { Icon } from './Icon';
import { notifSettingsGet, notifSettingsSave, weeklyGet, weeklySave, weeklyLastScheduled } from './notif';
import { NotifScheduled } from './NotifScheduled';
import { useLang, dateLoc } from './i18n';
import { pickLang } from './labels';

/* تبويب الإشعارات في لوحة المشرفين: إرسال يدوي فوري + إعداد الحد اليومي.
   الإرسال مسموح للسوبر أدمن فقط، وقاعدة البيانات تفرض ذلك أيضًا. */

function WeeklyNoticeCard() {
    const [on, setOn] = React.useState(false);
    const [day, setDay] = React.useState('4');
    const [time, setTime] = React.useState('19:00');
    const [title, setTitle] = React.useState('');
    const [body, setBody] = React.useState('');
    const [first, setFirst] = React.useState('');
    const [lastSent, setLastSent] = React.useState<string | null>(null);
    const [ready, setReady] = React.useState(false);
    const [busy, setBusy] = React.useState(false);
    const [msg, setMsg] = React.useState('');
    const [err, setErr] = React.useState('');
    React.useEffect(() => {
        weeklyLastScheduled().then(setLastSent).catch(() => { /* يسيبها فاضية */ });
        weeklyGet().then((w) => { setOn(w.enabled); setDay(String(w.weekday)); setTime(w.at_time.slice(0, 5)); setTitle(w.title); setBody(w.body); setFirst(w.first_at); setReady(true); })
            .catch((ex) => { console.error('[notifications] weekly load failed', ex); setErr(pickLang('Could not load the weekly notification. Reload the page and try again.', 'مش قادرين نحمل إشعار الأسبوع. حدّث الصفحة وجرّب تاني.')); });
    }, []);
    const save = async () => {
        setErr(''); setMsg('');
        if (title.trim().length < 2) { setErr('The first line is required.'); return; }
        if (!/^\d{2}:\d{2}$/.test(time)) { setErr('Enter the time as HH:MM.'); return; }
        setBusy(true);
        try {
            await weeklySave({ enabled: on, weekday: Number(day), at_time: time, title, body });
            setMsg(on ? 'Saved. The weekly notification is ON.' : 'Saved. The weekly notification is OFF.');
        } catch { setErr('Could not save. Try again.'); }
        finally { setBusy(false); }
    };
    const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    return <div className="azu-admin-card">
        <div className="azu-admin-h"><Icon name="bell" size={18} /> Weekly notification</div>
        <p className="azu-admin-note" dir="auto">One fixed message for every student, once a week, in the notification bell. It never repeats on login or on a second device. Times are Cairo time. Edits apply from the next send. Turn it off to stop it. A notification already sent can be removed from the notifications list.</p>
        {!ready && !err && <p className="azu-admin-note">One moment…</p>}
        {ready && <div className="azu-admin-newsform" dir="auto">
            <label className="azu-admin-check"><input type="checkbox" checked={on} onChange={(e) => setOn(e.target.checked)} /> <span>Send it every week</span></label>
            <div className="azu-admin-row-actions" style={{ flexWrap: 'wrap', gap: 8 }}>
                <label className="azu-field"><span>Day</span>
                    <select value={day} onChange={(e) => setDay(e.target.value)}>{DAYS.map((d, i) => <option key={d} value={i + 1}>{d}</option>)}</select>
                </label>
                <label className="azu-field"><span>Time (Cairo)</span>
                    <input type="time" value={time} onChange={(e) => setTime(e.target.value)} dir="ltr" />
                </label>
            </div>
            <label className="azu-field"><span>First line</span>
                <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={140} dir="auto" />
            </label>
            <label className="azu-field"><span>Second paragraph</span>
                <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={4} maxLength={600} dir="auto" />
            </label>
            <p className="azu-admin-note" dir="ltr">First possible send: {new Date(first).toLocaleString(dateLoc(), { timeZone: 'Africa/Cairo', dateStyle: 'full', timeStyle: 'short' })} (Cairo)</p>
            <p className="azu-admin-note" dir="ltr">Last weekly notice created: {lastSent ? new Date(lastSent).toLocaleString(dateLoc(), { timeZone: 'Africa/Cairo', dateStyle: 'full', timeStyle: 'short' }) : 'never'} (Cairo)</p>
            {err && <div className="azu-admin-err" dir="auto">{err}</div>}
            {msg && <div className="azu-admin-ok" dir="auto">{msg}</div>}
            <button type="button" className="azu-btn azu-btn-primary" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
        </div>}
        {err && <div className="azu-admin-err" dir="auto">{err}</div>}
    </div>;
}

export function NotifAdmin() {
    const lang = useLang();
    const [cap, setCap] = React.useState('5');
    const [digest, setDigest] = React.useState(true);
    const [savingSet, setSavingSet] = React.useState(false);
    const [setMsg, setSetMsg] = React.useState('');
    const [setErr, setSetErr] = React.useState('');

    React.useEffect(() => {
        notifSettingsGet().then((s) => { setCap(String(s.daily_cap)); setDigest(!!s.digest_enabled); }).catch(() => { /* الافتراضي 5 */ });
    }, []);

    const saveSet = async () => {
        setSetMsg(''); setSetErr('');
        const n = Number(cap);
        if (!Number.isFinite(n) || n < 1 || n > 50) { setSetErr(pickLang('The daily limit must be a number from 1 to 50.', 'الحد اليومي لازم يكون رقم من 1 لـ50.')); return; }
        setSavingSet(true);
        try {
            await notifSettingsSave({ daily_cap: Math.round(n), digest_enabled: digest });
            setSetMsg(pickLang('The setting was saved.', 'الإعداد اتحفظ.'));
        } catch (ex) {
            console.error('[notifications] save settings failed', ex);
            setSetErr(pickLang('Could not save the setting. Try again.', 'مش قادرين نحفظ الإعداد. جرّب تاني.'));
        } finally {
            setSavingSet(false);
        }
    };

    /* الإرسال الفوري والمجدول بقوا في كارت واحد فوق؛ الكارت القديم اتشال عشان مفيش مكانين لنفس الحاجة. */
    return <div className="azu-admin-grid">
        <NotifScheduled lang={lang} />
        <WeeklyNoticeCard />
        <div className="azu-admin-card">
            <div className="azu-admin-h"><Icon name="clock" size={18} /> Notification settings</div>
            <div className="azu-admin-newsform" dir="auto">
                <label className="azu-field"><span>Daily limit per student (automatic notifications)</span>
                    <input value={cap} onChange={(e) => setCap(e.target.value)} inputMode="numeric" />
                </label>
                <label className="azu-admin-check">
                    <input type="checkbox" checked={digest} onChange={(e) => setDigest(e.target.checked)} /> <span>Weekly digest (Sunday morning)</span>
                </label>
                <p className="azu-admin-note" dir="auto">The limit prevents repeat noise: once the number is reached, extra automatic notifications are collected into the weekly digest.</p>
                {setMsg && <div className="azu-admin-ok" dir="auto">{setMsg}</div>}
                {setErr && <div className="azu-admin-err" dir="auto">{setErr}</div>}
                <button type="button" className="azu-btn azu-btn-outline" onClick={saveSet} disabled={savingSet}>{savingSet ? 'Saving…' : 'Save setting'}</button>
            </div>
        </div>
    </div>;
}
