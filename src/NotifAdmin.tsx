import React from 'react';
import { FACULTIES, DEPARTMENTS, YEAR_NAMES } from './data';
import { Icon } from './Icon';
import { notifSend, notifSettingsGet, notifSettingsSave } from './notif';

/* تبويب الإشعارات في لوحة المشرفين: إرسال يدوي فوري + إعداد الحد اليومي.
   الإرسال مسموح للسوبر أدمن فقط، وقاعدة البيانات تفرض ذلك أيضًا. */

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

    React.useEffect(() => {
        notifSettingsGet().then((s) => { setCap(String(s.daily_cap)); setDigest(!!s.digest_enabled); }).catch(() => { /* الافتراضي 5 */ });
    }, []);

    const send = async (e: React.FormEvent) => {
        e.preventDefault();
        setErr(''); setOk('');
        if (!title.trim()) { setErr('العنوان مطلوب.'); return; }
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
            setOk(`تم الإرسال فورًا (رقم الإشعار ${id}).`);
            setTitle(''); setBody(''); setLink('');
        } catch (ex) {
            setErr(ex instanceof Error ? ex.message : 'تعذر الإرسال.');
        } finally {
            setBusy(false);
        }
    };

    const saveSet = async () => {
        setSetMsg(''); setErr('');
        const n = Number(cap);
        if (!Number.isFinite(n) || n < 1 || n > 50) { setErr('الحد اليومي رقم من 1 إلى 50.'); return; }
        setSavingSet(true);
        try {
            await notifSettingsSave({ daily_cap: Math.round(n), digest_enabled: digest });
            setSetMsg('تم حفظ الإعداد.');
        } catch (ex) {
            setErr(ex instanceof Error ? ex.message : 'تعذر الحفظ.');
        } finally {
            setSavingSet(false);
        }
    };

    const scope = [faculty ? FACULTIES.find((f) => f.id === faculty)?.ar : 'كل الكليات', department ? DEPARTMENTS.find((d) => d.id === department)?.ar : 'كل الأقسام', year ? YEAR_NAMES[Number(year)] : 'كل السنوات'].join(' — ');

    return <div className="azu-admin-grid">
        <div className="azu-admin-card">
            <div className="azu-admin-h"><Icon name="bell" size={18} /> إشعار يدوي</div>
            <p className="azu-admin-note" dir="auto">يوصل فورًا للطلاب المستهدفين، ويظهر في جرس الإشعارات وفي صفحة الإشعارات.</p>
            <form onSubmit={send} className="azu-admin-newsform" dir="auto">
                <label className="azu-field"><span>العنوان</span>
                    <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} placeholder="مثال: فتح باب تسجيل المقررات" />
                </label>
                <label className="azu-field"><span>النص (اختياري)</span>
                    <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={4} maxLength={600} placeholder="تفاصيل مختصرة" />
                </label>
                <label className="azu-field"><span>الرابط (اختياري)</span>
                    <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="/academic أو https://…" />
                </label>
                <div className="azu-admin-row-actions" style={{ flexWrap: 'wrap', gap: 8 }}>
                    <label className="azu-field"><span>Faculty</span>
                        <select value={faculty} onChange={(e) => { setFaculty(e.target.value); setDepartment(''); setYear(''); }}>
                            <option value="">كل الكليات</option>
                            {FACULTIES.map((f) => <option key={f.id} value={f.id}>{f.ar} — {f.city}</option>)}
                        </select>
                    </label>
                    <label className="azu-field"><span>Department</span>
                        <select value={department} onChange={(e) => setDepartment(e.target.value)}>
                            <option value="">كل الأقسام</option>
                            {DEPARTMENTS.map((d) => <option key={d.id} value={d.id}>{d.ar}</option>)}
                        </select>
                    </label>
                    <label className="azu-field"><span>السنة</span>
                        <select value={year} onChange={(e) => setYear(e.target.value)}>
                            <option value="">كل السنوات</option>
                            {[1, 2, 3, 4].map((y) => <option key={y} value={y}>{YEAR_NAMES[y]}</option>)}
                        </select>
                    </label>
                </div>
                <div className="azu-admin-note" dir="auto">المستهدفون: {scope}</div>
                {err && <div className="azu-admin-err" dir="auto">{err}</div>}
                {ok && <div className="azu-admin-ok" dir="auto">{ok}</div>}
                <button type="submit" className="azu-btn azu-btn-primary" disabled={busy}>{busy ? 'جارٍ الإرسال…' : 'إرسال الآن'}</button>
            </form>
        </div>

        <div className="azu-admin-card">
            <div className="azu-admin-h"><Icon name="clock" size={18} /> إعدادات الإشعارات</div>
            <div className="azu-admin-newsform" dir="auto">
                <label className="azu-field"><span>الحد اليومي لكل طالب (إشعارات تلقائية)</span>
                    <input value={cap} onChange={(e) => setCap(e.target.value)} inputMode="numeric" />
                </label>
                <label className="azu-admin-check">
                    <input type="checkbox" checked={digest} onChange={(e) => setDigest(e.target.checked)} /> <span>الملخص الأسبوعي (صباح الأحد)</span>
                </label>
                <p className="azu-admin-note" dir="auto">الحد يمنع تكرار الإزعاج: بعد الوصول للرقم، الإشعارات التلقائية الزائدة تُجمع في الملخص الأسبوعي. الإشعارات اليدوية لا تُحسب عليه.</p>
                {setMsg && <div className="azu-admin-ok" dir="auto">{setMsg}</div>}
                <button type="button" className="azu-btn azu-btn-outline" onClick={saveSet} disabled={savingSet}>{savingSet ? 'جارٍ الحفظ…' : 'حفظ الإعداد'}</button>
            </div>
        </div>
    </div>;
}
