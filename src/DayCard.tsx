import React from 'react';
import { acadLine } from './acadLine';
import { Link } from '@app/router';
import { Icon } from './Icon';
import { useAuth } from './auth';
import { t, useLang, dateLoc } from './i18n';
import { pickLang } from './labels';
import { DEPARTMENTS, PROGRAMS, YEAR_NAMES } from './data';
import { DAY_AR, fmtTime, getSaved, isoDay, loadSchedule, loadCalendarExams, loadScheduleFiles } from './schedule';
import type { SlotRow } from './schedule';
import { fileUrl } from './admin';

/* «يومي» — the student's own day, on the home page.
   Real data only: today's lectures and the next exam come from the schedule of the
   cohort the student saved in «جدولي», the year line comes from that same cohort.
   No saved cohort and nothing to say → the card does not render at all. */

const L = (en: string, ar: string) => pickLang(en, ar);

/* The student's calendar day is Cairo's, not the device's: a phone in another
   timezone must still see today's lectures as the university means them. */
function cairoToday(): { iso: string; weekday: number } {
    const iso = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    return { iso, weekday: isoDay(iso) };
}

function dateLabel(iso: string): string {
    const d = new Date(iso + 'T00:00:00');
    return new Intl.DateTimeFormat(dateLoc(), { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Africa/Cairo' }).format(d);
}

const deptName = (id: string) => {
    const d = [...DEPARTMENTS, ...PROGRAMS].find((x) => x.id === id);
    return d ? pickLang(d.en, d.ar) : id;
};

const daysBetween = (fromIso: string, toIso: string) => {
    const a = new Date(fromIso + 'T00:00:00').getTime();
    const b = new Date(toIso + 'T00:00:00').getTime();
    return Math.round((b - a) / 86400000);
};

/* فرقة الطالب من بيانات حسابه، لو لسه ما حفظش جدوله في «جدولي». */
function cohortFromProfile(u: { faculty?: string | null; department?: string | null; year?: number | null; track?: string | null }) {
    if (!u || !u.faculty || !u.department || !u.year) return null;
    return { faculty: u.faculty, category: 'basic' as const, department: u.department, year: u.year, track: u.track || null };
}

export function DayCard() {
    const lang = useLang();
    const session = useAuth();
    const [cohort, setCohort] = React.useState<{ faculty: string; category: 'basic' | 'special'; department: string; year: number; track: string | null } | null>(null);
    const [rows, setRows] = React.useState<SlotRow[] | null>(null);
    const [calExams, setCalExams] = React.useState<SlotRow[]>([]);
    /* جدول مرفوع كملف (PDF/صورة) بدل صفوف منظمة — أكتر حاجة المشرفين بيعملوها فعلًا. */
    const [schedFile, setSchedFile] = React.useState<{ id: number; title: string } | null>(null);

    React.useEffect(() => {
        if (!session) { setCohort(null); setRows(null); return; }
        let live = true;
        getSaved()
            .then((c) => { if (live) setCohort(c || cohortFromProfile(session.user)); })
            .catch(() => { if (live) setCohort(cohortFromProfile(session.user)); });
        return () => { live = false; };
    }, [session?.user.id]);

    React.useEffect(() => {
        if (!cohort) { setRows(null); return; }
        let live = true;
        loadSchedule({ faculty: cohort.faculty, category: cohort.category, department: cohort.department, year: cohort.year })
            .then((r) => { if (live) setRows(r.filter((x) => !x.track || x.track === cohort.track)); })
            .catch(() => { if (live) setRows(null); });
        return () => { live = false; };
    }, [cohort?.faculty, cohort?.category, cohort?.department, cohort?.year, cohort?.track]);

    React.useEffect(() => {
        if (!cohort) { setSchedFile(null); return; }
        let live = true;
        loadScheduleFiles({ faculty: cohort.faculty, category: cohort.category, department: cohort.department, year: cohort.year }, 'lecture', cohort.track || '')
            .then((fs) => { if (live) setSchedFile(fs.length ? { id: fs[0].id, title: fs[0].title } : null); })
            .catch(() => { if (live) setSchedFile(null); });
        return () => { live = false; };
    }, [cohort?.faculty, cohort?.category, cohort?.department, cohort?.year, cohort?.track]);

    /* امتحانات الكلية من التقويم المركزي: موعدها واحد لكل الفرق، فمش بتتحفظ في جدول كل قسم. */
    React.useEffect(() => {
        if (!cohort) { setCalExams([]); return; }
        let live = true;
        loadCalendarExams(cohort, lang === 'en' ? 'en' : 'ar').then((r) => { if (live) setCalExams(r); }).catch(() => { if (live) setCalExams([]); });
        return () => { live = false; };
    }, [cohort?.faculty, cohort?.category, cohort?.department, cohort?.year]);

    /* الحساب اللي لسه ما اختارش فرقته في «جدولي»: الكارت مش بيختفي، بيعرض حالة السنة
       من بيانات حسابه والتقويم المركزي للكلية. الغياب الكامل لسه وارد لو مفيش كلية أصلًا. */
    if (session && !cohort) {
        return <section className="azu-day" dir={lang === 'ar' ? 'rtl' : 'ltr'} aria-labelledby="azu-day-title">
            <div className="azu-day-head">
                <div className="azu-day-kicker">{L('Your day', 'يومك')}</div>
                <h2 className="azu-day-title" id="azu-day-title">{L('My day', 'يومي')}</h2>
                <div className="azu-day-date">{dateLabel(cairoToday().iso)}</div>
            </div>
            <p className="azu-day-empty">{L('Add your faculty, department and year to see your day.', 'ضيف كليتك وقسمك وسنتك عشان تشوف يومك.')}</p>
            <p><Link to="/academic" className="azu-btn azu-btn-outline">{L('Open my academic details', 'افتح بياناتي الدراسية')}</Link></p>
        </section>;
    }

    if (!session || !cohort) return null;

    const today = cairoToday();
    const all = rows || [];
    const todayLectures = all
        .filter((r) => r.sched_type === 'lecture' && r.day === today.weekday)
        .sort((a, b) => a.start_time.localeCompare(b.start_time));
    const nextExam = [...all, ...calExams]
        .filter((r) => r.sched_type === 'exam' && !!r.exam_date && r.exam_date >= today.iso)
        .sort((a, b) => String(a.exam_date).localeCompare(String(b.exam_date)))[0] || null;

    const yearLine = acadLine(cohort, 'yearFirst');
    /* Nothing real to show yet (no schedule rows and no exam) — the card stays out. */
    if (rows && todayLectures.length === 0 && !nextExam) {
        /* The cohort is real, so the year line is still true: show just that one line. */
        return <section className="azu-day" dir={lang === 'ar' ? 'rtl' : 'ltr'} aria-labelledby="azu-day-title">
            <div className="azu-day-head">
                <div>
                    <div className="azu-kicker">{t('day.kicker')}</div>
                    <h2 id="azu-day-title" className="azu-title azu-day-title">{t('day.title')}</h2>
                </div>
                <div className="azu-day-date">{dateLabel(today.iso)}</div>
            </div>
            <div className="azu-day-grid">
                {schedFile && <div className="azu-day-block azu-day-wide">
                    <div className="azu-day-label"><Icon name="clock" size={16} /> {L('Lecture schedule', 'جدول المحاضرات')}</div>
                    <div className="azu-day-year">{schedFile.title}</div>
                    <a className="azu-day-link" href="#" onClick={async (e) => {
                        e.preventDefault();
                        try { window.open(await fileUrl(schedFile.id), '_blank', 'noopener'); } catch { /* الرابط الموقّع فشل — المستخدم يجرّب من صفحة الجدول */ }
                    }}>{L('Open the uploaded schedule', 'افتح الجدول المرفوع')} <Icon name="arrow" size={14} /></a>
                </div>}
                <div className="azu-day-block azu-day-wide">
                    <div className="azu-day-label"><Icon name="cap" size={16} /> {t('day.year_status')}</div>
                    <div className="azu-day-year">{yearLine}</div>
                    <Link to="/tools/schedule" className="azu-day-link">{t('day.open_schedule')} <Icon name="arrow" size={14} /></Link>
                </div>
            </div>
        </section>;
    }

    return <section className="azu-day" dir={lang === 'ar' ? 'rtl' : 'ltr'} aria-labelledby="azu-day-title">
        <div className="azu-day-head">
            <div>
                <div className="azu-kicker">{t('day.kicker')}</div>
                <h2 id="azu-day-title" className="azu-title azu-day-title">{t('day.title')}</h2>
            </div>
            <div className="azu-day-date">{dateLabel(today.iso)}</div>
        </div>
        <div className="azu-day-grid">
            <div className="azu-day-block">
                <div className="azu-day-label"><Icon name="clock" size={16} /> {t('day.today_lectures')}</div>
                {todayLectures.length === 0
                    ? (schedFile
                        ? <div className="azu-day-file">
                            <div className="azu-day-course">{schedFile.title}</div>
                            <a className="azu-day-link" href="#" onClick={async (e) => {
                                e.preventDefault();
                                try { window.open(await fileUrl(schedFile.id), '_blank', 'noopener'); } catch { /* يجرّب من صفحة الجدول */ }
                            }}>{L('Open the uploaded timetable', 'افتح الجدول المرفوع')} <Icon name="arrow" size={14} /></a>
                        </div>
                        : <div className="azu-day-empty">{!rows || rows.length === 0
                            ? L('No timetable has been uploaded for your batch yet.', 'مفيش جدول مرفوع لدفعتك لسه.')
                            : t('day.no_lectures')}</div>)
                    : <ul className="azu-day-list">
                        {todayLectures.map((r) => <li key={r.id} className="azu-day-item">
                            <span className="azu-day-time" dir="ltr">{fmtTime(r.start_time)}–{fmtTime(r.end_time)}</span>
                            <span className="azu-day-course">{r.course}</span>
                            <span className="azu-day-meta">{[r.room, r.instructor].filter(Boolean).join(' · ')}</span>
                        </li>)}
                    </ul>}
                <Link to="/tools/schedule" className="azu-day-link">{t('day.open_schedule')} <Icon name="arrow" size={14} /></Link>
            </div>
            {nextExam && <div className="azu-day-block">
                <div className="azu-day-label"><Icon name="target" size={16} /> {t('day.next_exam')}</div>
                <div className="azu-day-course">{nextExam.course}</div>
                <div className="azu-day-exam">
                    <span className="azu-day-when">{new Intl.DateTimeFormat(dateLoc(), { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Cairo' }).format(new Date(String(nextExam.exam_date) + 'T00:00:00'))}</span>
                    <span className="azu-day-left">{(() => {
                        const n = daysBetween(today.iso, String(nextExam.exam_date));
                        return n <= 0 ? t('day.exam_today') : (n === 1 ? t('day.day_left', { n }) : t('day.days_left', { n }));
                    })()}</span>
                </div>
                {nextExam.room && <div className="azu-day-meta">{nextExam.room}</div>}
            </div>}
            <div className="azu-day-block">
                <div className="azu-day-label"><Icon name="cap" size={16} /> {t('day.year_status')}</div>
                <div className="azu-day-year">{yearLine}</div>
                <Link to="/tools/schedule" className="azu-day-link">{t('day.open_schedule')} <Icon name="arrow" size={14} /></Link>
            </div>
        </div>
    </section>;
}
