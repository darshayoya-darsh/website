import React from 'react';
import { useLang } from './i18n';
import { pickLang } from './labels';
import { rpc } from './api';

/* تاب «الاستخدام» — البند ٥ (٢٩ ديسمبر): إيه اللي الطلبة بتفتحه وإيه اللي محدش بيلمسه،
   من غير Google ومن غير بيانات شخصية. الأرقام كلها من دالة usage_report على السيرفر،
   والقراءة مسموحة للسوبر أدمن/الأدمن بس. */
type SectionRow = { section: string; views: number };
type DayRow = { day: string; views: number; visitors: number };
type PathRow = { path: string; views: number };
type UsageReport = {
    days: number;
    total_views: number;
    signed_in_views: number;
    unique_visitors: number;
    by_section: SectionRow[];
    unused_sections: string[];
    by_day: DayRow[];
    top_paths: PathRow[];
};

export function UsageAdmin() {
    useLang();
    const L = pickLang;
    const [days, setDays] = React.useState(14);
    const [data, setData] = React.useState<UsageReport | null>(null);
    const [err, setErr] = React.useState('');
    React.useEffect(() => {
        let on = true;
        setData(null); setErr('');
        rpc<UsageReport>('usage_report', { p_days: days })
            .then((d) => { if (on) setData(d); })
            .catch(() => { if (on) setErr(L('The report could not be loaded.', 'مش قادر أحمّل التقرير.')); });
        return () => { on = false; };
    }, [days]);
    if (err) return <p className="azu-admin-err" role="alert">{err}</p>;
    if (!data) return <p className="azu-admin-note">{L('Loading…', 'بيحمّل…')}</p>;
    const top = data.by_section.slice(0, 20);
    const max = top.length ? top[0].views : 0;
    const empty = data.total_views === 0;
    return <div className="azu-admin-card">
        <h3 className="azu-admin-h">{L('What students actually open', 'إيه اللي الطلبة بتفتحه فعلًا')}</h3>
        <p className="azu-admin-note">{L(
            `Last ${data.days} days: ${data.total_views} page views from ${data.unique_visitors} visitors (${data.signed_in_views} views while signed in). No personal data is stored: no IP, no email, no Google.`,
            `آخر ${data.days} يوم: ${data.total_views} فتحة صفحة من ${data.unique_visitors} زائر (${data.signed_in_views} فتحة وانت مسجّل). مفيش أي بيانات شخصية متخزنة: لا IP ولا إيميل ولا Google.`,
        )}</p>
        <div className="azu-admin-note" dir="auto" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {[7, 14, 30, 90].map((d) => <button key={d} type="button" className={'azu-btn ' + (d === days ? 'azu-btn-primary' : 'azu-btn-outline')} onClick={() => setDays(d)}>{d === 7 ? L('7 days', '٧ أيام') : d === 14 ? L('14 days', '١٤ يوم') : d === 30 ? L('30 days', '٣٠ يوم') : L('90 days', '٩٠ يوم')}</button>)}
        </div>
        {empty && <p className="azu-admin-note">{L('Nothing recorded yet. A page counts the first time anyone opens it.', 'لسه مفيش تسجيل. الصفحة بتتحسب أول ما أي حد يفتحها.')}</p>}
        <h4 className="azu-admin-h">{L('Most used sections', 'أكثر الأقسام استخدامًا')}</h4>
        <div className="azu-admin-bars">
            {top.map((s) => {
                const pct = max ? Math.round((s.views / max) * 100) : 0;
                return <div className="azu-admin-bar-row" key={s.section}>
                    <span className="azu-admin-bar-label" dir="auto">{s.section}</span>
                    <span className="azu-admin-bar-track"><span className="azu-admin-bar-fill" style={{ width: `${pct}%` }} /></span>
                    <b className="azu-admin-badge">{s.views}</b>
                </div>;
            })}
        </div>
        <h4 className="azu-admin-h">{L('Sections nobody opened', 'أقسام محدش فتحها')}</h4>
        <p className="azu-admin-note" dir="auto">{data.unused_sections.length ? data.unused_sections.join(' · ') : L('None — every section was opened at least once.', 'مفيش — كل الأقسام اتفتحت مرة على الأقل.')}</p>
        <h4 className="azu-admin-h">{L('Most opened pages', 'أكثر الصفحات فتحًا')}</h4>
        <div className="azu-admin-bars">
            {data.top_paths.map((p) => {
                const topMax = data.top_paths.length ? data.top_paths[0].views : 0;
                const pct = topMax ? Math.round((p.views / topMax) * 100) : 0;
                return <div className="azu-admin-bar-row" key={p.path}>
                    <span className="azu-admin-bar-label" dir="ltr">{p.path}</span>
                    <span className="azu-admin-bar-track"><span className="azu-admin-bar-fill" style={{ width: `${pct}%` }} /></span>
                    <b className="azu-admin-badge">{p.views}</b>
                </div>;
            })}
        </div>
        {data.by_day.length > 0 && <>
            <h4 className="azu-admin-h">{L('By day', 'يوم بيوم')}</h4>
            <div className="azu-admin-bars">
                {data.by_day.map((d) => {
                    const dayMax = Math.max(...data.by_day.map((x) => x.views));
                    const pct = dayMax ? Math.round((d.views / dayMax) * 100) : 0;
                    return <div className="azu-admin-bar-row" key={d.day}>
                        <span className="azu-admin-bar-label" dir="ltr">{d.day}</span>
                        <span className="azu-admin-bar-track"><span className="azu-admin-bar-fill" style={{ width: `${pct}%` }} /></span>
                        <b className="azu-admin-badge">{d.views} · {d.visitors}</b>
                    </div>;
                })}
            </div>
        </>}
    </div>;
}
