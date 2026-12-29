/* لوحة المادة: الجدول والقائمين على المادة، وكل الأرقام من قاعدة البيانات.
   بتتحمّل لوحدها (lazy) عشان جدول الفرقة ما يزودش حجم الصفحة الرئيسية. */
import React from 'react';
import { Link } from '@app/router';
import { Icon } from './Icon';
import { pickLang } from './labels';
import { call } from './api';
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

export function CoursePanel({ faculty, dept, year, names, code }: { faculty: string; dept: string; year: number; names: string[]; code?: string }) {
    const key = names.join('|');
    const [rows, setRows] = React.useState<SlotRow[] | null>(null);
    const [failed, setFailed] = React.useState(false);
    React.useEffect(() => {
        let on = true;
        setRows(null);
        setFailed(false);
        /* ٢٩ ديسمبر: الصفحة كانت تقف على «One moment…» للأبد لو الطلب علّق.
           دلوقتي فيه مهلة ٨ ثواني، وبعدها بتظهر حالة فاضية مفهومة بدل السبينر. */
        let done = false;
        const timer = window.setTimeout(() => { if (on && !done) { done = true; setRows([]); setFailed(true); } }, 8000);
        loadSchedule({ faculty, category: 'basic', department: dept, year })
            .then((all) => { if (on && !done) { done = true; window.clearTimeout(timer); setRows(Array.isArray(all) ? all : []); } })
            .catch(() => { if (on && !done) { done = true; window.clearTimeout(timer); setRows([]); setFailed(true); } });
        return () => { on = false; window.clearTimeout(timer); };
    }, [faculty, dept, year]);

    /* ٢٩ ديسمبر (بند كود المقرر): المطابقة بقت بالكود الأول، والاسم يبقى احتياطي.
       صفوف الجدول القديمة اللي اتعبّت من خريطة الاسم الإنجليزي بقى عندها course_code. */
    /* ٢٩ ديسمبر: لو الصف المعروض كوده فاضي، بنجيب الكود من أي صف تاني لنفس
       (كلية/قسم/سنة/ترم) بنفس الاسم — قراءة بس، مفيش أي تعديل على المقررات. */
    const [resolvedCode, setResolvedCode] = React.useState('');
    React.useEffect(() => {
        if (code && code.trim()) { setResolvedCode(code.trim()); return; }
        const nm = names[1] || names[0] || '';
        if (!nm) { setResolvedCode(''); return; }
        let on = true;
        call(`/academic_courses?select=code&faculty=eq.${faculty}&dept=eq.${dept}&year=eq.${year}&name=eq.${encodeURIComponent(nm)}&code=neq.&limit=1`)
            .then((r) => r.json())
            .then((rows2: { code?: string }[]) => { if (on) setResolvedCode((rows2?.[0]?.code || '').trim()); })
            .catch(() => { if (on) setResolvedCode(''); });
        return () => { on = false; };
    }, [code, faculty, dept, year, names.join('|')]);
    const matchCode = (code && code.trim()) || resolvedCode;
    const slots = React.useMemo(() => (rows || []).filter((r) => {
        const rc = (r.course_code || '').trim();
        /* صف عنده كود: الكود هو الفيصل. صف قديم من غير كود: مطابقة الاسم زي الأول
           عشان ما نخفيش جدول موجود. */
        if (matchCode && rc) return rc === matchCode;
        return hitCourse(r.course, names);
    }), [rows, key, matchCode]);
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
    /* ٢٩ ديسمبر (برنامج التطوير، البند ٣): صفحة المادة بقت تفصل تلات حاجات بوضوح —
       المحاضرات/السكاشن، الامتحانات، والمسؤولون. الامتحانات كانت متخلّطة في أيام
       الأسبوع، والمسؤول عن المادة مكانش متحدد. قراءة بس، مفيش أي تغيير في البيانات. */
    const exams = React.useMemo(() => slots.filter((s) => s.sched_type === 'exam')
        .slice().sort((a, b) => String(a.exam_date || '').localeCompare(String(b.exam_date || ''))), [slots]);
    const lessons = React.useMemo(() => slots.filter((s) => s.sched_type !== 'exam'), [slots]);
    /* المسؤول عن المادة: صاحب المحاضرة الأول، وبعده أي حد ظاهر في الجدول. */
    const head = React.useMemo(() => {
        const lect = lessons.filter((s) => (s.kind || '').toLowerCase().includes('lect'));
        const who = (lect[0]?.instructor || lessons[0]?.instructor || '').trim();
        return who;
    }, [lessons]);
    const loading = rows === null;
    const kindName = (k: string) => pickLang(KIND_AR[k] || k, t(`sch.k_${k}`));

    return <>
        <div className="azu-course-latest" dir="auto">
            <b>{t('subj.sched_title')}{!loading && slots.length > 0 ? ` · ${t('subj.slots_n', { n: slots.length })}` : ''}</b>
            {loading && <p className="azu-admin-note" role="status">{t('gate.one_moment')}</p>}
            {!loading && lessons.length === 0 && <p className="azu-admin-note">
                {failed ? t('subj.sched_err') : t('subj.sched_empty')}{' '}
                <Link to="/tools/schedule">{t('subj.sched_all')}</Link>
            </p>}
            {!loading && slots.length > 0 && <>
                {DAY_ORDER.map((d) => {
                    const day = lessons.filter((s) => s.day === d).sort((a, b) => String(a.start_time).localeCompare(String(b.start_time)));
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
            <b>{t('subj.exams_title')}</b>
            {loading && <p className="azu-admin-note" role="status">{t('gate.one_moment')}</p>}
            {!loading && exams.length === 0 && <p className="azu-admin-note">{t('subj.exams_empty')}</p>}
            {!loading && exams.length > 0 && <div className="azu-course-latest-row" style={{ display: 'block' }}>
                {exams.map((s) => <div key={s.id} className="azu-admin-row-meta" dir="auto">
                    <span className="azu-tag">{t('subj.exam')}</span>{' '}
                    {s.exam_date ? new Date(s.exam_date).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }) : ''}
                    {s.start_time ? ` · ${fmtTime(s.start_time)}` : ''}{s.room ? ` · ${s.room}` : ''}{s.instructor ? ` · ${s.instructor}` : ''}
                </div>)}
            </div>}
        </div>
        <div className="azu-course-latest" dir="auto">
            <b>{t('subj.staff_title')}</b>
            {!loading && head && <p className="azu-admin-note" dir="auto" style={{ fontWeight: 600 }}>
                {t('subj.head_teacher')}: {head}
            </p>}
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
