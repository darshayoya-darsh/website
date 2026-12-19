import React from 'react';
import { FACULTIES, DEPARTMENTS, YEAR_NAMES } from './data';
import { Icon } from './Icon';
import { notifSend, notifAudience, schedCreate, schedList, schedCancel, schedReschedule, type ScheduledNotif } from './notif';
import { ConfirmDialog } from './ConfirmDialog';
import { pickLang, cityLabel } from './labels';
import { plural } from './plural';

/* تبويب الإشعارات: مُرسِل واحد واضح يفصل بين الإرسال الفوري والإرسال المجدول،
   مع معاينة الرسالة زي ما الطالب هيشوفها في الجرس، وقائمة المجدول وحالته. */

const TZS = [
    { id: 'Africa/Cairo', ar: 'القاهرة', en: 'Cairo' },
    { id: 'Asia/Riyadh', ar: 'الرياض', en: 'Riyadh' },
    { id: 'Asia/Dubai', ar: 'دبي', en: 'Dubai' },
    { id: 'UTC', ar: 'التوقيت العالمي', en: 'UTC' },
];

/* يوم وساعة في منطقة زمنية معيّنة -> اللحظة المطلقة. الحساب بالفرق الفعلي للمنطقة
   في ذلك التاريخ، فالتوقيت الصيفي مظبوط. */
export function zonedToInstant(dateStr: string, timeStr: string, tz: string): Date | null {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr) || !/^\d{2}:\d{2}$/.test(timeStr)) return null;
    const naive = new Date(`${dateStr}T${timeStr}:00Z`);
    if (Number.isNaN(naive.getTime())) return null;
    const fmt = new Intl.DateTimeFormat('en-US', { timeZone: tz, hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const p: Record<string, string> = {};
    for (const part of fmt.formatToParts(naive)) p[part.type] = part.value;
    const asTz = Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day), Number(p.hour) % 24, Number(p.minute), Number(p.second));
    return new Date(naive.getTime() - (asTz - naive.getTime()));
}

export function formatInTz(iso: string, tz: string, lang: 'ar' | 'en'): string {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    try {
        return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', {
            timeZone: tz, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true,
        }).format(d);
    } catch { return d.toISOString(); }
}

/* لحظة مطلقة -> يوم وساعة في منطقة زمنية، لتعبئة حقول التعديل بقيم الصف الحالية. */
export function partsInTz(iso: string, tz: string): { date: string; time: string } {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return { date: '', time: '' };
    try {
        const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false });
        const p: Record<string, string> = {};
        for (const part of fmt.formatToParts(d)) p[part.type] = part.value;
        return { date: `${p.year}-${p.month}-${p.day}`, time: `${String(Number(p.hour) % 24).padStart(2, '0')}:${p.minute}` };
    } catch { return { date: '', time: '' }; }
}

function tomorrow(): string {
    const d = new Date(Date.now() + 86400000);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function NotifScheduled({ lang }: { lang: 'ar' | 'en' }) {
    const L = (en: string, ar: string) => pickLang(en, ar);
    const [kind, setKind] = React.useState<'now' | 'later'>('now');
    const [title, setTitle] = React.useState('');
    const [body, setBody] = React.useState('');
    const [link, setLink] = React.useState('');
    const [faculty, setFaculty] = React.useState('');
    const [department, setDepartment] = React.useState('');
    const [year, setYear] = React.useState('');
    const [date, setDate] = React.useState(tomorrow());
    const [time, setTime] = React.useState('19:00');
    const [tz, setTz] = React.useState('Africa/Cairo');
    const [busy, setBusy] = React.useState(false);
    const [err, setErr] = React.useState('');
    const [ok, setOk] = React.useState('');
    const [ask, setAsk] = React.useState(false);
    const [rows, setRows] = React.useState<ScheduledNotif[] | null>(null);
    const [listErr, setListErr] = React.useState('');
    /* تعديل ميعاد صف مجدول: صف واحد بس مفتوح للتعديل في نفس الوقت. */
    const [editId, setEditId] = React.useState<number | null>(null);
    const [editDate, setEditDate] = React.useState('');
    const [editTime, setEditTime] = React.useState('');
    const [editTz, setEditTz] = React.useState('Africa/Cairo');
    const [editBusy, setEditBusy] = React.useState(false);

    const load = React.useCallback(() => {
        schedList().then((r) => { setRows(r); setListErr(''); }).catch(() => { setRows([]); setListErr(L('Could not load the scheduled list.', 'مش قادرين نحمل قائمة الإشعارات المجدولة.')); });
    }, []);
    React.useEffect(() => { load(); }, [load]);

    const instant = kind === 'now' ? zonedToInstant(date, time, tz) : null;
    const sendAt = kind === 'later' ? zonedToInstant(date, time, tz) : null;
    const past = !!sendAt && sendAt.getTime() <= Date.now();
    /* اسم الكلية/القسم بلغة الواجهة الحالية: الواجهة الإنجليزية كانت بتوري الاسم
       العربي، والاختيار نفسه بالإنجليزي — فالسطر كان بيخلط اللغتين. */
    const facultyName = (id: string) => {
        const f = FACULTIES.find((x) => x.id === id);
        if (!f) return id;
        return lang === 'ar' ? f.ar : `${f.en} — ${f.city}`;
    };
    const deptName = (id: string) => {
        const d = DEPARTMENTS.find((x) => x.id === id);
        if (!d) return id;
        return lang === 'ar' ? d.ar : d.en;
    };
    const scope = [
        faculty ? facultyName(faculty) : L('All faculties', 'كل الكليات'),
        department ? deptName(department) : L('All departments', 'كل الأقسام'),
        year ? YEAR_NAMES[Number(year)] : L('All years', 'كل السنوات'),
    ].join(' — ');

    const check = (): string => {
        if (title.trim().length < 2) return L('Write the first line of the message.', 'اكتب أول سطر في الرسالة.');
        if (kind === 'later') {
            if (!sendAt) return L('Choose a valid date and time.', 'اختار تاريخ ووقت صحيحين.');
            if (past) return L('That moment has already passed. Choose a coming date and time.', 'الوقت ده فات. اختار تاريخ ووقت جايين.');
        }
        return '';
    };

    /* رقم المستلمين بيتحسب مع كل تغيير في الجمهور، عشان المعاينة اللي فوق
       وصندوق التأكيد يقولوا نفس الرقم بالظبط. */
    const [reach, setReach] = React.useState<number | null>(null);
    React.useEffect(() => {
        let alive = true;
        setReach(null);
        notifAudience(faculty || null, department || null, year ? Number(year) : null)
            .then((n) => { if (alive) setReach(n); })
            .catch(() => { if (alive) setReach(null); });
        return () => { alive = false; };
    }, [faculty, department, year]);
    const reachText = reach === null ? '' : plural(reach,
        { one: '{n} account will get it', other: '{n} accounts will get it' },
        { one: 'حساب واحد هيوصله', two: 'حسابين هيوصلهم', few: '{n} حسابات هيوصلهم', many: '{n} حساب هيوصله' });
    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        setErr(''); setOk('');
        const bad = check();
        if (bad) { setErr(bad); return; }
        setAsk(true);
    };

    const go = async () => {
        setAsk(false); setErr(''); setOk('');
        const bad = check();
        if (bad) { setErr(bad); return; }
        setBusy(true);
        try {
            if (kind === 'now') {
                await notifSend({
                    title: title.trim(), body: body.trim(), link: link.trim() || null,
                    faculty: faculty || null, department: department || null, year: year ? Number(year) : null,
                });
                setOk(L('Sent now. It is in the students\u2019 bell already.', 'اتبعت دلوقتي. الإشعار بقى في جرس الطلاب.'));
            } else {
                await schedCreate({
                    title: title.trim(), body: body.trim(), link: link.trim() || null,
                    faculty: faculty || null, department: department || null, year: year ? Number(year) : null,
                    send_at: sendAt!.toISOString(), tz,
                });
                setOk(L('Scheduled. It goes out at the time below.', 'اتحجز. هيتبعت في الميعاد اللي تحت.'));
                load();
            }
            setTitle(''); setBody(''); setLink('');
        } catch (ex) {
            /* الخطأ الحقيقي في الكونسول بس؛ الشاشة بتقول جملة بسيطة. */
            console.error('[notifications] send failed', ex);
            setErr(kind === 'now'
                ? L('The notification was not sent. Try again.', 'الإشعار ما اتبعتش. جرّب تاني.')
                : L('The scheduled notification was not saved. Try again.', 'الإشعار المجدول ما اتحفظش. جرّب تاني.'));
        } finally { setBusy(false); }
    };

    const cancel = async (id: number) => {
        setErr(''); setOk('');
        try {
            const n = await schedCancel(id);
            setOk(n > 0 ? L('The scheduled message was canceled.', 'الإشعار المجدول اتلغى.') : L('This message was already sent or canceled, so nothing changed.', 'الإشعار ده اتبعت أو اتلغى قبل كده، فمفيش حاجة اتغيرت.'));
            load();
        }
        catch (ex) { console.error('[notifications] cancel failed', ex); setErr(L('The scheduled notification was not canceled. Try again.', 'الإلغاء ما تمش. جرّب تاني.')); }
    };

    const startEdit = (r: ScheduledNotif) => {
        const p = partsInTz(r.send_at, r.tz);
        setEditId(r.id); setEditDate(p.date); setEditTime(p.time);
        setEditTz(TZS.some((z) => z.id === r.tz) ? r.tz : 'Africa/Cairo');
        setErr(''); setOk('');
    };
    const stopEdit = () => { setEditId(null); };

    const saveEdit = async (id: number) => {
        setErr(''); setOk('');
        const at = zonedToInstant(editDate, editTime, editTz);
        if (!at) { setErr(L('Choose a valid date and time.', 'اختار تاريخ ووقت صحيحين.')); return; }
        if (at.getTime() <= Date.now()) { setErr(L('That moment has already passed. Choose a coming date and time.', 'الوقت ده فات. اختار تاريخ ووقت جايين.')); return; }
        setEditBusy(true);
        try {
            const n = await schedReschedule(id, at.toISOString(), editTz);
            setOk(n > 0
                ? L(`The time was changed to ${formatInTz(at.toISOString(), editTz, lang)}.`, `الميعاد اتغيّر لـ ${formatInTz(at.toISOString(), editTz, lang)}.`)
                : L('This message was already sent or canceled, so nothing changed.', 'الإشعار ده اتبعت أو اتلغى قبل كده، فمفيش حاجة اتغيرت.'));
            setEditId(null);
            load();
        } catch (ex) {
            console.error('[notifications] reschedule failed', ex);
            setErr(L('The time was not changed. Try again.', 'الميعاد ما اتغيّرش. جرّب تاني.'));
        } finally { setEditBusy(false); }
    };

    const cardStyle: React.CSSProperties = { border: '1px solid var(--azu-line, #d8dde3)', borderRadius: 12, padding: '10px 12px', background: 'var(--azu-soft, #f7f9fa)' };
    const kindBox = (on: boolean): React.CSSProperties => ({ flex: '1 1 180px', textAlign: 'start', cursor: 'pointer', border: on ? '2px solid #0f8a8a' : '1px solid var(--azu-line, #d8dde3)', borderRadius: 12, padding: '10px 12px', background: on ? 'rgba(15,138,138,.08)' : 'transparent' });

    return <>
        <div className="azu-admin-card">
            <div className="azu-admin-h"><Icon name="bell" size={18} /> {L('New notification', 'إشعار جديد')}</div>
            <form onSubmit={submit} className="azu-admin-newsform" dir="auto">
                <div className="azu-admin-row-actions" style={{ gap: 8, flexWrap: 'wrap' }}>
                    <button type="button" onClick={() => setKind('now')} style={kindBox(kind === 'now')} aria-pressed={kind === 'now'}>
                        <b>{L('Send now', 'إشعار فوري')}</b>
                        <div className="azu-admin-note" style={{ margin: '4px 0 0' }}>{L('Reaches the students as soon as you confirm.', 'يوصل للطلاب على طول بعد التأكيد.')}</div>
                    </button>
                    <button type="button" onClick={() => setKind('later')} style={kindBox(kind === 'later')} aria-pressed={kind === 'later'}>
                        <b>{L('Scheduled', 'إشعار مجدول')}</b>
                        <div className="azu-admin-note" style={{ margin: '4px 0 0' }}>{L('You pick the day, the time and the timezone.', 'انت بتحدد اليوم والوقت والمنطقة الزمنية.')}</div>
                    </button>
                </div>

                <label className="azu-field"><span>{L('First line (the title in the bell)', 'أول سطر (عنوان الإشعار في الجرس)')}</span>
                    <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={140} placeholder={L('Example: exam schedule published', 'مثال: جدول الامتحانات نزل')} />
                </label>
                <label className="azu-field"><span>{L('Message text (optional)', 'نص الرسالة (اختياري)')}</span>
                    <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={3} maxLength={600} placeholder={L('Short details', 'تفاصيل قصيرة')} />
                </label>
                <label className="azu-field"><span>{L('Link (optional)', 'لينك (اختياري)')}</span>
                    <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="/academic" dir="ltr" />
                </label>

                <div className="azu-admin-row-actions" style={{ flexWrap: 'wrap', gap: 8 }}>
                    <label className="azu-field"><span>{L('Faculty', 'الكلية')}</span>
                        <select value={faculty} onChange={(e) => { setFaculty(e.target.value); setDepartment(''); setYear(''); }}>
                            <option value="">{L('All faculties', 'كل الكليات')}</option>
                            {FACULTIES.map((f) => <option key={f.id} value={f.id}>{pickLang(f.en, f.ar)} — {cityLabel(f.city)}</option>)}
                        </select>
                    </label>
                    <label className="azu-field"><span>{L('Department', 'القسم')}</span>
                        <select value={department} onChange={(e) => setDepartment(e.target.value)}>
                            <option value="">{L('All departments', 'كل الأقسام')}</option>
                            {DEPARTMENTS.map((d) => <option key={d.id} value={d.id}>{pickLang(d.en, d.ar)}</option>)}
                        </select>
                    </label>
                    <label className="azu-field"><span>{L('Year', 'السنة')}</span>
                        <select value={year} onChange={(e) => setYear(e.target.value)}>
                            <option value="">{L('All years', 'كل السنوات')}</option>
                            {[1, 2, 3, 4].map((y) => <option key={y} value={y}>{YEAR_NAMES[y]}</option>)}
                        </select>
                    </label>
                </div>

                {kind === 'later' && <p className="azu-admin-note" dir="auto" style={{ marginTop: -2 }}>{L(
                    'How to set it: pick the day and the time, then the timezone they belong to. For students in Egypt keep Cairo. Example: 19:00 Cairo means 7 in the evening Cairo time, and every student sees it in their own clock. The time is stored as one fixed moment, so daylight saving is handled for you.',
                    'إزاي تحددها: اختار اليوم والوقت، وبعدهم المنطقة الزمنية بتاعتهم. لو الطلبة في مصر سيبها «القاهرة». مثال: 19:00 القاهرة = ٧ مساءً بتوقيت القاهرة، وكل طالب بيشوفها بساعته. الوقت بيتخزن كلحظة واحدة ثابتة، فالتوقيت الصيفي محسوب لوحده.')}</p>}
                {kind === 'later' && <div className="azu-admin-row-actions" style={{ flexWrap: 'wrap', gap: 8 }}>
                    <label className="azu-field"><span>{L('Day', 'اليوم')}</span>
                        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} dir="ltr" min={tomorrow()} />
                    </label>
                    <label className="azu-field"><span>{L('Time', 'الوقت')}</span>
                        <input type="time" value={time} onChange={(e) => setTime(e.target.value)} dir="ltr" />
                    </label>
                    <label className="azu-field"><span>{L('Timezone', 'المنطقة الزمنية')}</span>
                        <select value={tz} onChange={(e) => setTz(e.target.value)}>
                            {TZS.map((z) => <option key={z.id} value={z.id}>{L(z.en, z.ar)}</option>)}
                        </select>
                    </label>
                </div>}

                <div style={{ ...cardStyle, marginTop: 4 }}>
                    <div className="azu-admin-note" style={{ margin: 0 }}>{L('Preview — how the student sees it in the bell', 'معاينة — زي ما الطالب هيشوفها في الجرس')}</div>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', marginTop: 8 }}>
                        <span style={{ width: 30, height: 30, borderRadius: 8, background: 'rgba(15,138,138,.12)', display: 'grid', placeItems: 'center', flex: '0 0 auto' }}><Icon name="bell" size={16} /></span>
                        <div>
                            <div style={{ fontWeight: 700 }}>{title.trim() || L('The title appears here', 'العنوان يظهر هنا')}</div>
                            <div style={{ whiteSpace: 'pre-wrap' }}>{body.trim() || L('The message text appears here.', 'نص الرسالة يظهر هنا.')}</div>
                            {link.trim() && <div style={{ color: '#0f8a8a' }}>{link.trim()}</div>}
                            <div className="azu-admin-note" style={{ margin: '4px 0 0' }}>{kind === 'now' ? L('now', 'الآن') : L('on the scheduled day', 'يوم الإرسال')}</div>
                        </div>
                    </div>
                </div>

                <div className="azu-admin-note" dir="auto">
                    {L('Recipients', 'المستلمون')}: {scope}{reachText ? ` — ${reachText}` : ''}
                    {kind === 'later' && sendAt && <>
                        <br />{L('Goes out', 'هيتبعت')}: <b>{formatInTz(sendAt.toISOString(), tz, lang)}</b> ({TZS.find((z) => z.id === tz)?.[lang] || tz})
                    </>}
                </div>
                {past && kind === 'later' && <div className="azu-admin-err">{L('That moment has already passed.', 'الوقت ده فات.')}</div>}
                {err && <div className="azu-admin-err" dir="auto">{err}</div>}
                {ok && <div className="azu-admin-ok" dir="auto">{ok}</div>}
                <button type="submit" className="azu-btn azu-btn-primary" disabled={busy}>
                    {busy ? L('Sending…', 'جاري الإرسال…') : kind === 'now' ? L('Send now', 'ابعت دلوقتي') : L('Schedule it', 'احجز الإرسال')}
                </button>
            </form>
            {ask && <ConfirmDialog
                title={kind === 'now' ? L('Send this notification now', 'إرسال الإشعار ده دلوقتي') : L('Schedule this notification', 'حجز الإشعار ده')}
                text={kind === 'now'
                    ? L('It goes out immediately and cannot be recalled after sending.', 'هيتبعت على طول ومش هينفع نرجّعه بعد الإرسال.')
                    : L('It goes out at the time below and can be canceled until then.', 'هيتبعت في الميعاد اللي تحت، وتقدر تلغيه قبل كده.')}
                items={[
                    `${L('Title', 'العنوان')}: ${title.trim()}`,
                    ...(body.trim() ? [`${L('Text', 'النص')}: ${body.trim().length > 90 ? `${body.trim().slice(0, 87)}…` : body.trim()}`] : []),
                    `${L('Recipients', 'المستلمون')}: ${scope}${reach === null ? '' : ` — ${plural(reach,
                        { one: '{n} account will get it', other: '{n} accounts will get it' },
                        { one: 'حساب واحد هيوصله', two: 'حسابين هيوصلهم', few: '{n} حسابات هيوصلهم', many: '{n} حساب هيوصله' })}`}`,
                    ...(kind === 'later' && sendAt ? [`${L('Time', 'الميعاد')}: ${formatInTz(sendAt.toISOString(), tz, lang)}`] : []),
                ]}
                confirmLabel={kind === 'now' ? L('Send now', 'ابعت دلوقتي') : L('Schedule it', 'احجز')}
                busy={busy} onConfirm={() => void go()} onCancel={() => setAsk(false)} />
            }
        </div>

        <div className="azu-admin-card">
            <div className="azu-admin-h"><Icon name="clock" size={18} /> {L('Scheduled notifications', 'الإشعارات المجدولة')}{rows ? ` (${rows.filter((r) => r.status === 'pending').length})` : ''}</div>
            <p className="azu-admin-note" dir="auto">{L('Each row goes out once, at its own moment, to its own audience. A sent row stays here as a record of what went out and when.', 'كل صف بيتبعت مرة واحدة في ميعاده ولجمهوره. الصف بعد الإرسال بيفضل هنا كسجل للي اتبعت وامتى.')}</p>
            {rows && rows.length > 0 && (() => {
                const sent = rows.filter((r) => r.status === 'sent' && r.sent_at).sort((a, b) => String(b.sent_at).localeCompare(String(a.sent_at)))[0];
                const next = rows.filter((r) => r.status === 'pending').sort((a, b) => String(a.send_at).localeCompare(String(b.send_at)))[0];
                return <p className="azu-admin-note" dir="auto">
                    <b>{L('Last sent', 'آخر إرسال')}:</b> {sent ? formatInTz(String(sent.sent_at), sent.tz, lang) : L('nothing sent yet', 'مفيش إرسال لسه')}
                    {' · '}
                    <b>{L('Next send', 'الإرسال الجاي')}:</b> {next ? formatInTz(next.send_at, next.tz, lang) : L('nothing scheduled', 'مفيش حاجة مجدولة')}
                </p>;
            })()}
            {rows === null && <p className="azu-admin-note">{L('One moment…', 'لحظة…')}</p>}
            {listErr && <div className="azu-admin-err" dir="auto">{listErr}</div>}
            {rows && rows.length === 0 && <p className="azu-admin-note" dir="auto">{L('Nothing scheduled yet.', 'مفيش حاجة مجدولة لحد دلوقتي.')}</p>}
            {rows && rows.map((r) => {
                const st = r.status === 'pending' ? L(`Scheduled for ${formatInTz(r.send_at, r.tz, lang)}`, `مجدول: ${formatInTz(r.send_at, r.tz, lang)}`)
                    : r.status === 'sent' ? L(`Sent ${r.sent_at ? formatInTz(r.sent_at, r.tz, lang) : ''}`, `اتبعت: ${r.sent_at ? formatInTz(r.sent_at, r.tz, lang) : ''}`)
                        : L('Canceled', 'اتلغى');
                return <div key={r.id} style={{ ...cardStyle, marginBottom: 8 }} dir="auto">
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                        <b>{r.title}</b>
                        <span className="azu-tag">{st}</span>
                    </div>
                    {r.body && <div style={{ marginTop: 4 }}>{r.body}</div>}
                    <div className="azu-admin-note" style={{ margin: '6px 0 0' }}>
                        {L('Recipients', 'المستلمون')}: {[
                            r.faculty ? (FACULTIES.find((f) => f.id === r.faculty)?.ar || r.faculty) : L('All faculties', 'كل الكليات'),
                            r.department ? (DEPARTMENTS.find((d) => d.id === r.department)?.ar || r.department) : L('All departments', 'كل الأقسام'),
                            r.year ? YEAR_NAMES[r.year] : L('All years', 'كل السنوات'),
                        ].join(' — ')}
                    </div>
                    {r.status === 'pending' && editId !== r.id && <div className="azu-admin-row-actions" style={{ marginTop: 8, gap: 8, flexWrap: 'wrap' }}>
                        <button type="button" className="azu-btn azu-btn-outline" onClick={() => startEdit(r)}>{L('Change the time', 'غيّر الميعاد')}</button>
                        <button type="button" className="azu-btn azu-btn-outline" onClick={() => void cancel(r.id)}>{L('Cancel it', 'الغِيه')}</button>
                    </div>}
                    {r.status === 'pending' && editId === r.id && <div style={{ marginTop: 8 }}>
                        <div className="azu-admin-row-actions" style={{ flexWrap: 'wrap', gap: 8 }}>
                            <label className="azu-field"><span>{L('New day', 'اليوم الجديد')}</span>
                                <input type="date" value={editDate} onChange={(e) => setEditDate(e.target.value)} dir="ltr" />
                            </label>
                            <label className="azu-field"><span>{L('New time', 'الوقت الجديد')}</span>
                                <input type="time" value={editTime} onChange={(e) => setEditTime(e.target.value)} dir="ltr" />
                            </label>
                            <label className="azu-field"><span>{L('Timezone', 'المنطقة الزمنية')}</span>
                                <select value={editTz} onChange={(e) => setEditTz(e.target.value)}>
                                    {TZS.map((z) => <option key={z.id} value={z.id}>{L(z.en, z.ar)}</option>)}
                                </select>
                            </label>
                        </div>
                        <div className="azu-admin-row-actions" style={{ gap: 8, flexWrap: 'wrap' }}>
                            <button type="button" className="azu-btn azu-btn-primary" disabled={editBusy} onClick={() => void saveEdit(r.id)}>{editBusy ? L('Saving…', 'بيتحفظ…') : L('Save the new time', 'احفظ الميعاد الجديد')}</button>
                            <button type="button" className="azu-btn azu-btn-outline" onClick={stopEdit} disabled={editBusy}>{L('Back', 'رجوع')}</button>
                        </div>
                    </div>}
                </div>;
            })}
        </div>
    </>;
}
