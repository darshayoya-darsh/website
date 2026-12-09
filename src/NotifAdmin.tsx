import React from 'react';
import { FACULTIES, DEPARTMENTS, YEAR_NAMES } from './data';
import { Icon } from './Icon';
import { notifSend, notifSettingsGet, notifSettingsSave, weeklyGet, weeklySave, weeklyLastSent } from './notif';
import { ConfirmDialog } from './ConfirmDialog';
import { humanErr } from './errs';
import { NotifScheduled } from './NotifScheduled';
import { useLang } from './i18n';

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
        weeklyLastSent().then(setLastSent).catch(() => { /* يسيبها فاضية */ });
        weeklyGet().then((w) => { setOn(w.enabled); setDay(String(w.weekday)); setTime(w.at_time.slice(0, 5)); setTitle(w.title); setBody(w.body); setFirst(w.first_at); setReady(true); })
            .catch(() => setErr('Could not load the weekly notification.'));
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
            <p className="azu-admin-note" dir="ltr">First possible send: {new Date(first).toLocaleString('en-GB', { timeZone: 'Africa/Cairo', dateStyle: 'full', timeStyle: 'short' })} (Cairo)</p>
            <p className="azu-admin-note" dir="ltr">Last sent: {lastSent ? new Date(lastSent).toLocaleString('en-GB', { timeZone: 'Africa/Cairo', dateStyle: 'full', timeStyle: 'short' }) : 'never'} (Cairo)</p>
            {err && <div className="azu-admin-err" dir="auto">{err}</div>}
            {msg && <div className="azu-admin-ok" dir="auto">{msg}</div>}
            <button type="button" className="azu-btn azu-btn-primary" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
        </div>}
        {ready && err && <div className="azu-admin-err" dir="auto">{err}</div>}
    </div>;
}

export function NotifAdmin() {
    const lang = useLang();
    const [title, setTitle] = React.useState('');
    const [body, setBody] = React.useState('');
    const [link, setLink] = React.useState('');
    const [faculty, setFaculty] = React.useState('');
    const [department, setDepartment] = React.useState('');
    const [year, setYear] = React.useState('');
    const [busy, setBusy] = React.useState(false);
    const [err, setErr] = React.useState('');
    const [ok, setOk] = React.useState('');
    const [cap, setCap] = React.useState('5');
    const [digest, setDigest] = React.useState(true);
    const [savingSet, setSavingSet] = React.useState(false);
    const [setMsg, setSetMsg] = React.useState('');
    const [askSend, setAskSend] = React.useState(false);

    React.useEffect(() => {
        notifSettingsGet().then((s) => { setCap(String(s.daily_cap)); setDigest(!!s.digest_enabled); }).catch(() => { /* الافتراضي 5 */ });
    }, []);

    const askNow = (e: React.FormEvent) => {
        e.preventDefault();
        setErr(''); setOk('');
        if (!title.trim()) { setErr('A title is required.'); return; }
        setAskSend(true);
    };
    const send = async () => {
        setAskSend(false);
        setErr(''); setOk('');
        if (!title.trim()) { setErr('A title is required.'); return; }
        setBusy(true);
        try {
            const id = await notifSend({
                title: title.trim(),
                body: body.trim(),
                link: link.trim() || null,
                faculty: faculty || null,
                department: department || null,
                year: year ? Number(year) : null,
            });
            setOk(`Sent immediately (notification ID ${id}).`);
            setTitle(''); setBody(''); setLink('');
        } catch (ex) {
            setErr(humanErr(ex, 'Could not send.'));
        } finally {
            setBusy(false);
        }
    };

    const saveSet = async () => {
        setSetMsg(''); setErr('');
        const n = Number(cap);
        if (!Number.isFinite(n) || n < 1 || n > 50) { setErr('The daily limit must be a number from 1 to 50.'); return; }
        setSavingSet(true);
        try {
            await notifSettingsSave({ daily_cap: Math.round(n), digest_enabled: digest });
            setSetMsg('The setting was saved.');
        } catch (ex) {
            setErr(humanErr(ex, 'Could not save.'));
        } finally {
            setSavingSet(false);
        }
    };

    const scope = [faculty ? FACULTIES.find((f) => f.id === faculty)?.ar : 'All faculties', department ? DEPARTMENTS.find((d) => d.id === department)?.ar : 'All departments', year ? YEAR_NAMES[Number(year)] : 'All years'].join(' — ');

    return <div className="azu-admin-grid">
        <NotifScheduled lang={lang} />
        <div className="azu-admin-card">
            <div className="azu-admin-h"><Icon name="bell" size={18} /> Manual notification</div>
            <p className="azu-admin-note" dir="auto">Delivered immediately to the target students, and shown in the notification bell and on the notifications page.</p>
            <form onSubmit={askNow} className="azu-admin-newsform" dir="auto">
                <label className="azu-field"><span>Title</span>
                    <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} placeholder="Example: course registration is open" />
                </label>
                <label className="azu-field"><span>Text (optional)</span>
                    <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={4} maxLength={600} placeholder="Short details" />
                </label>
                <label className="azu-field"><span>Link (optional)</span>
                    <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="/academic or https://…" />
                </label>
                <div className="azu-admin-row-actions" style={{ flexWrap: 'wrap', gap: 8 }}>
                    <label className="azu-field"><span>Faculty</span>
                        <select value={faculty} onChange={(e) => { setFaculty(e.target.value); setDepartment(''); setYear(''); }}>
                            <option value="">All faculties</option>
                            {FACULTIES.map((f) => <option key={f.id} value={f.id}>{f.ar} — {f.city}</option>)}
                        </select>
                    </label>
                    <label className="azu-field"><span>Department</span>
                        <select value={department} onChange={(e) => setDepartment(e.target.value)}>
                            <option value="">All departments</option>
                            {DEPARTMENTS.map((d) => <option key={d.id} value={d.id}>{d.ar}</option>)}
                        </select>
                    </label>
                    <label className="azu-field"><span>Year</span>
                        <select value={year} onChange={(e) => setYear(e.target.value)}>
                            <option value="">All years</option>
                            {[1, 2, 3, 4].map((y) => <option key={y} value={y}>{YEAR_NAMES[y]}</option>)}
                        </select>
                    </label>
                </div>
                <div className="azu-admin-note" dir="auto">Recipients: {scope}</div>
                {err && <div className="azu-admin-err" dir="auto">{err}</div>}
                {ok && <div className="azu-admin-ok" dir="auto">{ok}</div>}
                <button type="submit" className="azu-btn azu-btn-primary" disabled={busy}>{busy ? 'Sending…' : 'Send now'}</button>
            </form>
            {askSend && <ConfirmDialog
                title="Send this notification now"
                text="It goes out immediately to the students below and cannot be recalled after sending."
                items={[
                    `Title: ${title.trim()}`,
                    ...(body.trim() ? [`Text: ${body.trim().length > 90 ? `${body.trim().slice(0, 87)}…` : body.trim()}`] : []),
                    `Recipients: ${scope}`,
                    ...(link.trim() ? [`Link: ${link.trim()}`] : []),
                ]}
                confirmLabel="Send now" busy={busy} onConfirm={() => void send()} onCancel={() => setAskSend(false)} />}
        </div>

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
                <button type="button" className="azu-btn azu-btn-outline" onClick={saveSet} disabled={savingSet}>{savingSet ? 'Saving…' : 'Save setting'}</button>
            </div>
        </div>
    </div>;
}
