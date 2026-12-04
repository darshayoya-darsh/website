import React from 'react';
import { useAuth } from './auth';
import { bylawTracksFor, type BylawTrack, type BylawCourse } from './bylaw';
import { DEPARTMENTS, FACULTIES, YEAR_NAMES, TERM_NAMES } from './data';
import { Icon } from './Icon';

/* الخريطة الدراسية — بتتبني حرفيًا من اللائحة الداخلية المعتمدة الموجودة في المنصة.
   الافتراضي: سنة الطالب نفسه وشعبته هو، من غير أي اختيار. السنين التانية تحت زر صغير (اختياري).
   مفيش أي مادة بتتضاف من عندنا: لو اللائحة مش متاحة لقسم/فرقة بنقولها صريح. */

const YEARS = [1, 2, 3, 4];

export function myTracks(faculty?: string | null, dept?: string | null, year?: number | null): BylawTrack[] {
    if (!faculty || !dept) return [];
    return bylawTracksFor(faculty, dept, year || 1);
}

/* مواد سنة الطالب (شعبته لو محددة، وإلا أول شعبة) — تُستخدم في التوصيات كمان. */
export function myCourses(faculty?: string | null, dept?: string | null, year?: number | null, track?: string | null): string[] {
    const tracks = myTracks(faculty, dept, year);
    if (!tracks.length) return [];
    const t = tracks.find((x) => x.track === track) || tracks[0];
    return [...t.t1, ...t.t2].map((c: BylawCourse) => c[1]).filter(Boolean);
}

function TrackBlock({ t, mine }: { t: BylawTrack; mine: boolean }) {
    const [open, setOpen] = React.useState(true);
    const count = t.t1.length + t.t2.length;
    return <div className={`azu-rm-track${mine ? ' mine' : ''}`}>
        <button type="button" className="azu-rm-trackhead" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
            <span className="azu-rm-trackname"><Icon name="books" size={16} /> {t.track}</span>
            <span className="azu-rm-trackmeta">{count} مقرر{mine ? ' · شعبتك' : ''}</span>
        </button>
        {open && <div className="azu-rm-terms">
            {[1, 2].map((term) => {
                const list: BylawCourse[] = term === 1 ? t.t1 : t.t2;
                return <div className="azu-rm-term" key={term}>
                    <h3>{TERM_NAMES[term]} <span>{list.length} مقرر</span></h3>
                    <ul>
                        {list.map((c, i) => <li key={`${c[0]}-${c[1]}-${i}`}>
                            {c[0] ? <span className="azu-rm-code">{c[0]}</span> : <span className="azu-rm-code azu-rm-nocode">—</span>}
                            <span className="azu-rm-name">{c[1]}</span>
                        </li>)}
                    </ul>
                </div>;
            })}
        </div>}
    </div>;
}

/* الجزء القابل للتضمين: سنة الطالب مباشرة + زر اختياري لباقي السنين */
export function RoadmapBlock({ withOtherYears = true }: { withOtherYears?: boolean }) {
    const u = useAuth()?.user;
    const myYear = u?.year || 1;
    const [peek, setPeek] = React.useState(false);
    const [year, setYear] = React.useState(myYear);

    React.useEffect(() => { setYear(myYear); }, [myYear]);

    const tracks = React.useMemo(() => myTracks(u?.faculty, u?.department, year), [u?.faculty, u?.department, year]);
    const sorted = React.useMemo(() => {
        const mine = u?.track;
        return [...tracks].sort((a, b) => (a.track === mine ? -1 : b.track === mine ? 1 : 0));
    }, [tracks, u?.track]);

    if (!u?.faculty || !u?.department) {
        return <p className="azu-admin-note" dir="rtl">كمّل كليتك وقسمك من صفحة حسابك عشان نعرض خريطتك.</p>;
    }
    if (!tracks.length) {
        return <p className="azu-admin-note" dir="rtl">
            اللائحة لهذه السنة/الكلية مش متاحة عندنا لحد الآن، فمش بنعرض مواد من عندنا. لو اللائحة الرسمية عندك، ابعتها ونضيفها.
        </p>;
    }

    const showingMine = year === myYear;

    return <>
        <div className="azu-rm-current" dir="rtl">
            <span className="azu-rm-badge">{YEAR_NAMES[year]}</span>
            <span className="azu-rm-note">{showingMine ? 'سنتك الحالية' : 'سنة تانية للمعاينة'}</span>
            {withOtherYears && <button type="button" className="azu-rm-peek" onClick={() => setPeek((v) => !v)}>
                {peek ? 'إخفاء السنين التانية' : 'شوف سنين تانية'}
            </button>}
        </div>
        {peek && <div className="azu-rm-years" dir="rtl">
            {YEARS.map((y) => <button key={y} type="button" className={`azu-rm-year${y === year ? ' on' : ''}`}
                aria-pressed={y === year} onClick={() => setYear(y)}>
                {YEAR_NAMES[y]}{y === myYear && <span className="azu-rm-mine">سنتك</span>}
            </button>)}
        </div>}
        {sorted.map((t) => <TrackBlock key={t.track} t={t} mine={t.track === u.track} />)}
    </>;
}

export function RoadmapPage() {
    const u = useAuth()?.user;
    const faculty = FACULTIES.find((f) => f.id === u?.faculty);
    const dept = DEPARTMENTS.find((d) => d.id === u?.department);
    return <section className="azu-section azu-flow">
        <div className="azu-kicker">STUDY ROADMAP</div>
        <h1 className="azu-title">الخريطة الدراسية</h1>
        <p className="azu-pf-lead" dir="rtl">
            مواد سنتك في قسم {dept?.ar || ''} من اللائحة الداخلية المعتمدة لكلية {faculty ? `${faculty.ar} — ${faculty.city}` : ''}،
            مقسومة على الفصلين.
        </p>
        <RoadmapBlock />
        <p className="azu-admin-note" dir="rtl">
            المصدر: اللائحة الداخلية لكلية العلوم — نفس البيانات المعروضة في صفحات الأقسام والمواد. الخريطة بتعرض المواد بس،
            ومفيش فيها عدد ساعات معتمدة أو متطلبات سابقة لحد ما تتوفر من اللائحة الرسمية.
        </p>
    </section>;
}
