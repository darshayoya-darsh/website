import React from 'react';
import { t as tr, dateLoc } from './i18n';
import { FACULTIES, DEPARTMENTS, YEAR_NAMES } from './data';
import { Icon } from './Icon';
import { notifSend, notifSettingsGet, notifSettingsSave, weeklyGet, weeklySave } from './notif';
import { ConfirmDialog } from './ConfirmDialog';
import { humanErr } from './errs';

/* تبويب الإشعارات في لوحة المشرفين: إرسال يدوي فوري + إعداد الحد اليومي.
   الإرسال مسموح للسوبر أدمن فقط، وقاعدة البيانات تفرض ذلك أيضًا. */

function WeeklyNoticeCard() {
    const [on, setOn] = React.useState(false);
    const [day, setDay] = React.useState('4');
    const [time, setTime] = React.useState('19:00');
    const [title, setTitle] = React.useState('');
    const [body, setBody] = React.useState('');
    const [first, setFirst] = React.useState('');
    const [ready, setReady] = React.useState(false);
    const [busy, setBusy] = React.useState(false);
    const [msg, setMsg] = React.useState('');
    const [err, setErr] = React.useState('');
    React.useEffect(() => {
        weeklyGet().then((w) => { setOn(w.enabled); setDay(String(w.weekday)); setTime(w.at_time.slice(0, 5)); setTitle(w.title); setBody(w.body); setFirst(w.first_at); setReady(true); })
            .catch(() => setErr(tr('adm.t.could_not_load_the_weekly_notification')));
    }, []);
    const save = async () => {
        setErr(''); setMsg('');
        if (title.trim().length < 2) { setErr(tr('adm.t.the_first_line_is_required')); return; }
        if (!/^\d{2}:\d{2}$/.test(time)) { setErr(tr('adm.t.enter_the_time_as_hh_mm')); return; }
        setBusy(true);
        try {
            await weeklySave({ enabled: on, weekday: Number(day), at_time: time, title, body });
            setMsg(on ? tr('adm.t.saved_the_weekly_notification_is_on') : tr('adm.t.saved_weekly_off'));
        } catch { setErr(tr('adm.t.could_not_save_try_again')); }
        finally { setBusy(false); }
    };
    const DAYS = ['adm.t.day_mon', 'adm.t.day_tue', 'adm.t.day_wed', 'adm.t.day_thu', 'adm.t.day_fri', 'adm.t.day_sat', 'adm.t.day_sun'];
    return <div className="azu-admin-card">
        <div className="azu-admin-h"><Icon name="bell" size={18} /> {tr('adm.t.weekly_notification')}</div>
        <p className="azu-admin-note" dir="auto">{tr('adm.t.one_fixed_message_for_every_student_once_a_week_in_the_notif')}</p>
        {!ready && !err && <p className="azu-admin-note">{tr('adm.t.one_moment')}</p>}
        {ready && <div className="azu-admin-newsform" dir="auto">
            <label className="azu-admin-check"><input type="checkbox" checked={on} onChange={(e) => setOn(e.target.checked)} /> <span>{tr('adm.t.send_it_every_week')}</span></label>
            <div className="azu-admin-row-actions" style={{ flexWrap: 'wrap', gap: 8 }}>
                <label className="azu-field"><span>{tr('adm.t.day')}</span>
                    <select value={day} onChange={(e) => setDay(e.target.value)}>{DAYS.map((d, i) => <option key={d} value={i + 1}>{tr(d)}</option>)}</select>
                </label>
                <label className="azu-field"><span>{tr('adm.t.time_cairo')}</span>
                    <input type="time" value={time} onChange={(e) => setTime(e.target.value)} dir="ltr" />
                </label>
            </div>
            <label className="azu-field"><span>{tr('adm.t.first_line')}</span>
                <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={140} dir="auto" />
            </label>
            <label className="azu-field"><span>{tr('adm.t.second_paragraph')}</span>
                <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={4} maxLength={600} dir="auto" />
            </label>
            <p className="azu-admin-note" dir="auto">{tr('adm.t.first_possible_send')}: {new Date(first).toLocaleString(dateLoc(), { timeZone: 'Africa/Cairo', dateStyle: 'full', timeStyle: 'short' })} (Cairo)</p>
            {err && <div className="azu-admin-err" dir="auto">{err}</div>}
            {msg && <div className="azu-admin-ok" dir="auto">{msg}</div>}
            <button type="button" className="azu-btn azu-btn-primary" onClick={save} disabled={busy}>{busy ? tr('adm.t.saving') : tr('adm.t.save')}</button>
        </div>}
        {ready && err && <div className="azu-admin-err" dir="auto">{err}</div>}
    </div>;
}

export function NotifAdmin() {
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
        if (!title.trim()) { setErr(tr('adm.t.a_title_is_required')); return; }
        setAskSend(true);
    };
    const send = async () => {
        setAskSend(false);
        setErr(''); setOk('');
        if (!title.trim()) { setErr(tr('adm.t.a_title_is_required')); return; }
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
            setErr(humanErr(ex, tr('adm.t.could_not_send')));
        } finally {
            setBusy(false);
        }
    };

    const saveSet = async () => {
        setSetMsg(''); setErr('');
        const n = Number(cap);
        if (!Number.isFinite(n) || n < 1 || n > 50) { setErr(tr('adm.t.the_daily_limit_must_be_a_number_from_1_to_50')); return; }
        setSavingSet(true);
        try {
            await notifSettingsSave({ daily_cap: Math.round(n), digest_enabled: digest });
            setSetMsg(tr('adm.t.the_setting_was_saved'));
        } catch (ex) {
            setErr(humanErr(ex, tr('adm.t.could_not_save')));
        } finally {
            setSavingSet(false);
        }
    };

    const scope = [faculty ? FACULTIES.find((f) => f.id === faculty)?.ar : tr('adm.t.all_faculties'), department ? DEPARTMENTS.find((d) => d.id === department)?.ar : tr('adm.t.all_departments'), year ? YEAR_NAMES[Number(year)] : tr('adm.t.all_years')].join(' — ');

    return <div className="azu-admin-grid">
        <div className="azu-admin-card">
            <div className="azu-admin-h"><Icon name="bell" size={18} /> {tr('adm.t.manual_notification')}</div>
            <p className="azu-admin-note" dir="auto">{tr('adm.t.delivered_immediately_to_the_target_students_and_shown_in_th')}</p>
            <form onSubmit={askNow} className="azu-admin-newsform" dir="auto">
                <label className="azu-field"><span>{tr('adm.t.title')}</span>
                    <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} placeholder={tr('adm.t.example_course_registration_is_open')} />
                </label>
                <label className="azu-field"><span>{tr('adm.t.text_optional')}</span>
                    <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={4} maxLength={600} placeholder={tr('adm.t.short_details')} />
                </label>
                <label className="azu-field"><span>{tr('adm.t.link_optional')}</span>
                    <input value={link} onChange={(e) => setLink(e.target.value)} placeholder={tr('adm.t.academic_or_https')} />
                </label>
                <div className="azu-admin-row-actions" style={{ flexWrap: 'wrap', gap: 8 }}>
                    <label className="azu-field"><span>{tr('adm.t.faculty')}</span>
                        <select value={faculty} onChange={(e) => { setFaculty(e.target.value); setDepartment(''); setYear(''); }}>
                            <option value="">{tr('adm.t.all_faculties')}</option>
                            {FACULTIES.map((f) => <option key={f.id} value={f.id}>{f.ar} — {f.city}</option>)}
                        </select>
                    </label>
                    <label className="azu-field"><span>{tr('adm.t.department')}</span>
                        <select value={department} onChange={(e) => setDepartment(e.target.value)}>
                            <option value="">{tr('adm.t.all_departments')}</option>
                            {DEPARTMENTS.map((d) => <option key={d.id} value={d.id}>{d.ar}</option>)}
                        </select>
                    </label>
                    <label className="azu-field"><span>{tr('adm.t.year')}</span>
                        <select value={year} onChange={(e) => setYear(e.target.value)}>
                            <option value="">{tr('adm.t.all_years')}</option>
                            {[1, 2, 3, 4].map((y) => <option key={y} value={y}>{YEAR_NAMES[y]}</option>)}
                        </select>
                    </label>
                </div>
                <div className="azu-admin-note" dir="auto">{tr('adm.t.recipients')}: {scope}</div>
                {err && <div className="azu-admin-err" dir="auto">{err}</div>}
                {ok && <div className="azu-admin-ok" dir="auto">{ok}</div>}
                <button type="submit" className="azu-btn azu-btn-primary" disabled={busy}>{busy ? tr('adm.t.sending') : tr('adm.t.send_now')}</button>
            </form>
            {askSend && <ConfirmDialog
                title={tr('adm.t.send_this_notification_now')}
                text="It goes out immediately to the students below and cannot be recalled after sending."
                items={[
                    `Title: ${title.trim()}`,
                    ...(body.trim() ? [`Text: ${body.trim().length > 90 ? `${body.trim().slice(0, 87)}…` : body.trim()}`] : []),
                    `${tr('adm.t.recipients')}: ${scope}`,
                    ...(link.trim() ? [`Link: ${link.trim()}`] : []),
                ]}
                confirmLabel={tr('adm.t.send_now')} busy={busy} onConfirm={() => void send()} onCancel={() => setAskSend(false)} />}
        </div>

        <WeeklyNoticeCard />

        <div className="azu-admin-card">
            <div className="azu-admin-h"><Icon name="clock" size={18} /> {tr('adm.t.notification_settings')}</div>
            <div className="azu-admin-newsform" dir="auto">
                <label className="azu-field"><span>{tr('adm.t.daily_limit_per_student_automatic_notifications')}</span>
                    <input value={cap} onChange={(e) => setCap(e.target.value)} inputMode="numeric" />
                </label>
                <label className="azu-admin-check">
                    <input type="checkbox" checked={digest} onChange={(e) => setDigest(e.target.checked)} /> <span>{tr('adm.t.weekly_digest_sunday_morning')}</span>
                </label>
                <p className="azu-admin-note" dir="auto">{tr('adm.t.the_limit_prevents_repeat_noise_once_the_number_is_reached_e')}</p>
                {setMsg && <div className="azu-admin-ok" dir="auto">{setMsg}</div>}
                <button type="button" className="azu-btn azu-btn-outline" onClick={saveSet} disabled={savingSet}>{savingSet ? tr('adm.t.saving') : tr('adm.t.save_setting')}</button>
            </div>
        </div>
    </div>;
}
