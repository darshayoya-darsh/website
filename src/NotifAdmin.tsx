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
        if (title.trim().length < 2) { setErr(pickLang('The first line is required.', 'السطر الأول مطلوب.')); return; }
        if (!/^\d{2}:\d{2}$/.test(time)) { setErr(pickLang('Enter the time as HH:MM.', 'اكتب الوقت بصيغة سس:دد.')); return; }
        setBusy(true);
        try {
            await weeklySave({ enabled: on, weekday: Number(day), at_time: time, title, body });
            setMsg(on ? pickLang('Saved. The weekly notification is ON.', 'اتحفظ. إشعار الأسبوع شغال.') : pickLang('Saved. The weekly notification is OFF.', 'اتحفظ. إشعار الأسبوع مقفول.'));
        } catch { setErr(pickLang('Could not save. Try again.', 'مش قادرين نحفظ. جرّب تاني.')); }
        finally { setBusy(false); }
    };
    const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    const DAYS_AR = ['الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة', 'السبت', 'الحد'];
    return <div className="azu-admin-card">
        <div className="azu-admin-h"><Icon name="bell" size={18} /> {pickLang('Weekly notification', 'إشعار الأسبوع')}</div>
        <p className="azu-admin-note" dir="auto">{pickLang('One fixed message for every student, once a week, in the notification bell. It never repeats on login or on a second device. Times are Cairo time. Edits apply from the next send. Turn it off to stop it. A notification already sent can be removed from the notifications list.', 'رسالة واحدة ثابتة لكل الطلبة، مرة كل أسبوع، في جرس الإشعارات. مش بتتكرر عند الدخول ولا على جهاز تاني. المواعيد بتوقيت القاهرة. التعديلات بتسري من الإرسال اللي بعده. اقفلها عشان توقفها. الإشعار اللي اتبعت ممكن يتمسح من قايمة الإشعارات.')}</p>
        {!ready && !err && <p className="azu-admin-note">{pickLang('One moment…', 'لحظة…')}</p>}
        {ready && <div className="azu-admin-newsform" dir="auto">
            <label className="azu-admin-check"><input type="checkbox" checked={on} onChange={(e) => setOn(e.target.checked)} /> <span>{pickLang('Send it every week', 'ابعته كل أسبوع')}</span></label>
            <div className="azu-admin-row-actions" style={{ flexWrap: 'wrap', gap: 8 }}>
                <label className="azu-field"><span>{pickLang('Day', 'اليوم')}</span>
                    <select value={day} onChange={(e) => setDay(e.target.value)}>{DAYS.map((d, i) => <option key={d} value={i + 1}>{pickLang(d, DAYS_AR[i])}</option>)}</select>
                </label>
                <label className="azu-field"><span>{pickLang('Time (Cairo)', 'الوقت (القاهرة)')}</span>
                    <input type="time" value={time} onChange={(e) => setTime(e.target.value)} dir="ltr" />
                </label>
            </div>
            <label className="azu-field"><span>{pickLang('First line', 'السطر الأول')}</span>
                <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={140} dir="auto" />
            </label>
            <label className="azu-field"><span>{pickLang('Second paragraph', 'الفقرة التانية')}</span>
                <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={4} maxLength={600} dir="auto" />
            </label>
            <p className="azu-admin-note" dir="auto">{pickLang('First possible send:', 'أول إرسال ممكن:')} {new Date(first).toLocaleString(dateLoc(), { timeZone: 'Africa/Cairo', dateStyle: 'full', timeStyle: 'short' })} ({pickLang('Cairo', 'القاهرة')})</p>
            <p className="azu-admin-note" dir="auto">{pickLang('Last weekly notice created:', 'آخر إنشاء للإشعار الأسبوعي:')} {lastSent ? new Date(lastSent).toLocaleString(dateLoc(), { timeZone: 'Africa/Cairo', dateStyle: 'full', timeStyle: 'short' }) : pickLang('never', 'أبدًا')} ({pickLang('Cairo', 'القاهرة')})</p>
            {msg && <div className="azu-admin-ok" dir="auto">{msg}</div>}
            <button type="button" className="azu-btn azu-btn-primary" onClick={save} disabled={busy}>{busy ? pickLang('Saving…', 'بيتحفظ…') : pickLang('Save', 'حفظ')}</button>
        </div>}
        {err && <div className="azu-admin-err" dir="auto" role="alert">{err}</div>}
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
            <div className="azu-admin-h"><Icon name="clock" size={18} /> {pickLang('Notification settings', 'إعدادات الإشعارات')}</div>
            <div className="azu-admin-newsform" dir="auto">
                <label className="azu-field"><span>{pickLang('Daily limit per student (automatic notifications)', 'الحد اليومي لكل طالب (الإشعارات التلقائية)')}</span>
                    <input value={cap} onChange={(e) => setCap(e.target.value)} inputMode="numeric" />
                </label>
                <label className="azu-admin-check">
                    <input type="checkbox" checked={digest} onChange={(e) => setDigest(e.target.checked)} /> <span>{pickLang('Weekly digest (Sunday morning)', 'الملخص الأسبوعي (صباح الحد)')}</span>
                </label>
                <p className="azu-admin-note" dir="auto">{pickLang('The limit prevents repeat noise: once the number is reached, extra automatic notifications are collected into the weekly digest.', 'الحد بيمنع الزحمة: أول ما الرقم يوصل، الإشعارات التلقائية الزيادة بتتجمع في الملخص الأسبوعي.')}</p>
                {setMsg && <div className="azu-admin-ok" dir="auto">{setMsg}</div>}
                {setErr && <div className="azu-admin-err" dir="auto" role="alert">{setErr}</div>}
                <button type="button" className="azu-btn azu-btn-outline" onClick={saveSet} disabled={savingSet}>{savingSet ? pickLang('Saving…', 'بيتحفظ…') : pickLang('Save setting', 'حفظ الإعداد')}</button>
            </div>
        </div>
    </div>;
}
