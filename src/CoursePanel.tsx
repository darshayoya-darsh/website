/* لوحة المادة: الجدول والقائمين على المادة، وكل الأرقام من قاعدة البيانات.
   بتتحمّل لوحدها (lazy) عشان جدول الفرقة ما يزودش حجم الصفحة الرئيسية. */
import React from 'react';
import { Link } from '@app/router';
import { Icon } from './Icon';
import { pickLang } from './labels';
import { t } from './i18n';
import { DAY_ORDER, KIND_AR, fmtTime, loadSchedule, type SlotRow } from './schedule';

/* مطابقة مرنة: كود المادة أو اسمها، عربي أو إنجليزي، من غير تشكيل ولا علامات. */
const norm = (s: string) => (s || '').toLowerCase()
    .replace(/[\u064B-\u0652\u0640]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

function hitCourse(slotCourse: string, names: string[]): boolean {
    const a = norm(slotCourse);
    if (!a) return false;
    return names.some((n) => {
        const b = norm(n);
        if (b.length < 4) return false;
        return a === b || a.includes(b) || b.includes(a);
    });
}

export function CoursePanel({ faculty, dept, year, names }: { faculty: string; dept: string; year: number; names: string[] }) {
    const key = names.join('|');
    const [rows, setRows] = React.useState<SlotRow[] | null>(null);
    const [failed, setFailed] = React.useState(false);
    React.useEffect(() => {
        let on = true;
        setRows(null);
        setFailed(false);
        loadSchedule({ faculty, category: 'basic', department: dept, year })
            .then((all) => { if (on) setRows(Array.isArray(all) ? all : []); })
            .catch(() => { if (on) { setRows([]); setFailed(true); } });
        return () => { on = false; };
    }, [faculty, dept, year]);

    const slots = React.useMemo(() => (rows || []).filter((r) => hitCourse(r.course, names)), [rows, key]);
    const people = React.useMemo(() => {
        const map = new Map<string, Set<string>>();
        for (const s of slots) {
            const who = (s.instructor || '').trim();
            if (!who) continue;
            if (!map.has(who)) map.set(who, new Set());
            map.get(who)!.add(s.kind);
        }
        return [...map.entries()];
    }, [slots]);
    const loading = rows === null;
    const kindName = (k: string) => pickLang(KIND_AR[k] || k, t(`sch.k_${k}`));

    return <>
        <div className="azu-course-latest" dir="auto">
            <b>{t('subj.sched_title')}{!loading && slots.length > 0 ? ` · ${t('subj.slots_n', { n: slots.length })}` : ''}</b>
            {loading && <p className="azu-admin-note" role="status">{t('gate.one_moment')}</p>}
            {!loading && slots.length === 0 && <p className="azu-admin-note">
                {failed ? t('subj.sched_err') : t('subj.sched_empty')}{' '}
                <Link to="/tools/schedule">{t('subj.sched_all')}</Link>
            </p>}
            {!loading && slots.length > 0 && <>
                {DAY_ORDER.map((d) => {
                    const day = slots.filter((s) => s.day === d).sort((a, b) => String(a.start_time).localeCompare(String(b.start_time)));
                    if (day.length === 0) return null;
                    return <div key={d} className="azu-course-latest-row" style={{ display: 'block' }}>
                        <span className="azu-tag">{t(`sch.day_${d}`)}</span>
                        {day.map((s) => <div key={s.id} className="azu-admin-row-meta">
                            {s.sched_type === 'exam'
                                ? `${t('subj.exam')}${s.exam_date ? ` · ${s.exam_date}` : ''}`
                                : `${fmtTime(s.start_time)}–${fmtTime(s.end_time)} · ${kindName(s.kind)}`}
                            {s.room ? ` · ${s.room}` : ''}{s.instructor ? ` · ${s.instructor}` : ''}
                        </div>)}
                    </div>;
                })}
                <div className="azu-course-latest-row">
                    <Link to="/tools/schedule" className="azu-btn azu-btn-outline azu-btn-sm">{t('subj.sched_all')}</Link>
                </div>
            </>}
        </div>
        <div className="azu-course-latest" dir="auto">
            <b>{t('subj.staff_title')}</b>
            {loading && <p className="azu-admin-note" role="status">{t('gate.one_moment')}</p>}
            {!loading && people.length === 0 && <p className="azu-admin-note">{t('subj.staff_empty')}</p>}
            {!loading && people.length > 0 && <div className="azu-course-latest-row">
                {people.map(([who, kinds]) => <span key={who} className="azu-btn azu-btn-outline azu-btn-sm">
                    <Icon name="users" size={14} /> {who}
                    <span className="azu-tag">{[...kinds].map(kindName).join(' · ')}</span>
                </span>)}
            </div>}
        </div>
    </>;
}
