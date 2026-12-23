/* «خطّتي»: الطالب بيختار مقررات الترم من لائحة كليته، بيشوف إجمالي ساعاته الأسبوعية
   من جدول الفرقة الحقيقي، وبيصدّر خطته (تقويم .ics أو طباعة). كل الأرقام من الداتابيز
   واللائحة، والاختيار نفسه محفوظ على الجهاز. */
import React from 'react';
import { Crumb } from './ui';
import { Link } from '@app/router';
import { t, useLang } from './i18n';
import { pickLang } from './labels';
import { bylawTracksFor } from './bylaw';
import type { BylawCourse } from './bylaw';
import { getSaved, loadSchedule, buildIcs, DAY_ORDER, KIND_AR, fmtTime, type Cohort, type SlotRow } from './schedule';
import { useAuth } from './auth';
import { FACULTIES, TERM_NAMES } from './data';

type Picked = { faculty: string; department: string; year: number; track: string | null };
const PLAN_KEY = 'azu.plan.v1';

function readPlan(): Record<string, string[]> {
    try { const v = localStorage.getItem(PLAN_KEY); const o = v ? JSON.parse(v) : null; return o && typeof o === 'object' ? o : {}; } catch { return {}; }
}
function writePlan(p: Record<string, string[]>) { try { localStorage.setItem(PLAN_KEY, JSON.stringify(p)); } catch { /* storage blocked */ } }

const norm = (s: string) => (s || '').toLowerCase().replace(/[\u064B-\u0652\u0640]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const hit = (slotCourse: string, names: string[]) => {
    const a = norm(slotCourse);
    if (!a) return false;
    return names.some((n) => { const b = norm(n); return b.length >= 4 && (a === b || a.includes(b) || b.includes(a)); });
};
const label = (c: BylawCourse) => (c[0] ? `${c[0]} ${c[1]}` : c[1]);
const minutes = (a: string, b: string) => {
    const m = (x: string) => Number(String(x).slice(0, 2)) * 60 + Number(String(x).slice(3, 5));
    return Math.max(0, m(b) - m(a));
};

export function MyPlanPage() {
    useLang();
    const session = useAuth();
    const [cohort, setCohort] = React.useState<Cohort | null>(null);
    const [state, setState] = React.useState<'load' | 'none' | 'ready' | 'err'>('load');
    const [slots, setSlots] = React.useState<SlotRow[]>([]);
    const [term, setTerm] = React.useState<1 | 2>(1);
    const [plan, setPlan] = React.useState<Record<string, string[]>>(() => readPlan());

    React.useEffect(() => {
        if (!session) { setState('none'); return; }
        let on = true;
        getSaved().then((c) => { if (on) { setCohort(c); setState(c ? 'ready' : 'none'); } })
            .catch(() => { if (on) setState('err'); });
        return () => { on = false; };
    }, [session]);

    const picked: Picked | null = cohort ? { faculty: cohort.faculty, department: cohort.department, year: cohort.year, track: cohort.track } : null;
    React.useEffect(() => {
        if (!picked) return;
        let on = true;
        loadSchedule({ faculty: picked.faculty, category: cohort!.category, department: picked.department, year: picked.year })
            .then((r) => { if (on) setSlots(Array.isArray(r) ? r : []); })
            .catch(() => { if (on) setSlots([]); });
        return () => { on = false; };
    }, [picked?.faculty, picked?.department, picked?.year, cohort?.category]);

    const tracks = picked ? bylawTracksFor(picked.faculty, picked.department, picked.year) : [];
    const trackIdx = tracks.length > 1 && picked?.track ? tracks.findIndex((x) => x.track === picked.track) : 0;
    const track = tracks[trackIdx >= 0 ? trackIdx : 0];
    const courses: BylawCourse[] = track ? (term === 1 ? track.t1 : track.t2) : [];
    const planKey = picked ? `${picked.faculty}/${picked.department}/${picked.year}/${picked.track ?? '-'}/${term}` : '';
    const chosen = plan[planKey] ?? [];

    const toggle = (c: BylawCourse) => {
        const code = label(c);
        const next = chosen.includes(code) ? chosen.filter((x) => x !== code) : [...chosen, code];
        const p = { ...plan, [planKey]: next };
        setPlan(p);
        writePlan(p);
    };
    const clear = () => { const p = { ...plan, [planKey]: [] }; setPlan(p); writePlan(p); };

    const chosenCourses = courses.filter((c) => chosen.includes(label(c)));
    const mine = slots.filter((s) => chosenCourses.some((c) => hit(s.course, [c[0], c[1], label(c)])));
    const weekMinutes = mine.reduce((n, s) => n + (s.sched_type === 'exam' ? 0 : minutes(s.start_time, s.end_time)), 0);
    const exams = mine.filter((s) => s.sched_type === 'exam');

    const facultyName = (id: string) => {
        const f = FACULTIES.find((x) => x.id === id);
        return f ? pickLang(f.en, f.ar) : id;
    };

    const exportIcs = () => {
        if (mine.length === 0) return;
        const ics = buildIcs(mine, `My plan ${picked ? `${picked.department} y${picked.year} t${term}` : ''}`);
        const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
        const a = document.createElement('a');
        a.href = url; a.download = 'azu-my-plan.ics';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
    };

    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: t('crumb.home'), to: '/' }, { label: t('nav.tools'), to: '/tools' }, { label: t('plan.title') }]} />
        <div className="azu-kicker">{t('plan.kicker')}</div>
        <h1 className="azu-title">{t('plan.title')}</h1>
        <p className="azu-lead">{t('plan.lead')}</p>

        {state === 'load' && <p className="azu-admin-note" role="status">{t('gate.one_moment')}</p>}

        {state === 'none' && <div className="azu-empty">
            <p>{session ? t('plan.no_cohort') : t('plan.need_signin')}</p>
            <Link to={session ? '/tools/schedule' : '/signin'} className="azu-btn azu-btn-primary">
                {session ? t('plan.pick_cohort') : t('plan.signin_link')}
            </Link>
        </div>}

        {state === 'err' && <div className="azu-empty">
            <p>{t('plan.err_load')}</p>
            <Link to="/tools/schedule" className="azu-btn azu-btn-outline">{t('plan.pick_cohort')}</Link>
        </div>}

        {state === 'ready' && picked && <>
            <div className="azu-course-latest" dir="auto">
                <b>{facultyName(picked.faculty)} · {t('plan.year', { n: picked.year })}{picked.track ? ` · ${picked.track}` : ''}</b>
                <div className="azu-course-latest-row">
                    <button type="button" className={`azu-btn ${term === 1 ? 'azu-btn-primary' : 'azu-btn-outline'} azu-btn-sm`} onClick={() => setTerm(1)}>{t('term.1')}</button>
                    <button type="button" className={`azu-btn ${term === 2 ? 'azu-btn-primary' : 'azu-btn-outline'} azu-btn-sm`} onClick={() => setTerm(2)}>{t('term.2')}</button>
                    <Link to="/tools/schedule" className="azu-btn azu-btn-outline azu-btn-sm">{t('plan.change_cohort')}</Link>
                </div>
            </div>

            {courses.length === 0 && <p className="azu-admin-note">{t('plan.no_courses')}</p>}

            {courses.length > 0 && <>
                <p className="azu-admin-note">{t('plan.pick_hint')}</p>
                <div className="azu-res-grid" dir="auto">
                    {courses.map((c) => {
                        const on = chosen.includes(label(c));
                        const s = slots.filter((x) => hit(x.course, [c[0], c[1], label(c)]));
                        return <button key={label(c)} type="button" className={`azu-res azu-res-open${on ? ' azu-res-on' : ''}`} onClick={() => toggle(c)} aria-pressed={on}>
                            <span className="azu-res-name">{c[1]}</span>
                            <span className="azu-tag">{c[0]}</span>
                            <span className="azu-res-count">{s.length > 0 ? t('plan.slots_n', { n: s.length }) : t('plan.no_slots')}</span>
                        </button>;
                    })}
                </div>

                <div className="azu-course-latest" dir="auto">
                    <b>{t('plan.summary')}</b>
                    <p className="azu-admin-note">{t('plan.counts', { n: chosenCourses.length, h: Math.round(weekMinutes / 6) / 10, e: exams.length })}</p>
                    {chosenCourses.length === 0
                        ? <p className="azu-admin-note">{t('plan.empty_plan')}</p>
                        : <>
                            {DAY_ORDER.map((d) => {
                                const day = mine.filter((s) => s.sched_type !== 'exam' && s.day === d).sort((a, b) => String(a.start_time).localeCompare(String(b.start_time)));
                                if (day.length === 0) return null;
                                return <div key={d} className="azu-course-latest-row" style={{ display: 'block' }}>
                                    <span className="azu-tag">{t(`sch.day_${d}`)}</span>
                                    {day.map((s) => <div key={s.id} className="azu-admin-row-meta">
                                        {`${fmtTime(s.start_time)}–${fmtTime(s.end_time)} · ${s.course} · ${pickLang(KIND_AR[s.kind] || s.kind, t(`sch.k_${s.kind}`))}`}
                                        {s.room ? ` · ${s.room}` : ''}
                                    </div>)}
                                </div>;
                            })}
                            {mine.length === 0 && <p className="azu-admin-note">{t('plan.no_slots_yet')}</p>}
                        </>}
                    <div className="azu-course-latest-row">
                        <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={mine.length === 0} onClick={exportIcs}>{t('plan.export_ics')}</button>
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={chosenCourses.length === 0} onClick={() => window.print()}>{t('plan.print')}</button>
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={chosenCourses.length === 0} onClick={clear}>{t('plan.clear')}</button>
                    </div>
                </div>
            </>}
        </>}
    </section>;
}
