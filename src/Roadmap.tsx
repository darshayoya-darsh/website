import React from 'react';
import { useAuth } from './auth';
import { bylawTracksFor, type BylawTrack, type BylawCourse } from './bylaw';
import { DEPARTMENTS, FACULTIES, YEAR_NAMES, TERM_NAMES } from './data';
import { Icon } from './Icon';

/* الخريطة الدراسية — بتتبني حرفيًا من اللائحة الداخلية المعتمدة الموجودة في المنصة
   (نفس بيانات قسم المواد الدراسية: كل قسم وفرقة وشعبة، فصل أول وتاني).
   مفيش أي مادة بتتضاف من عندنا: لو اللائحة مش متاحة لقسم/فرقة بنقولها صريح. */

const YEARS = [1, 2, 3, 4];

export function RoadmapPage() {
    const u = useAuth()?.user;
    const myYear = u?.year || 1;
    const [year, setYear] = React.useState<number>(myYear);
    const [openTrack, setOpenTrack] = React.useState<string>('');

    const faculty = FACULTIES.find((f) => f.id === u?.faculty);
    const dept = DEPARTMENTS.find((d) => d.id === u?.department);
    const tracks: BylawTrack[] = React.useMemo(
        () => (u?.faculty && u?.department ? bylawTracksFor(u.faculty, u.department, year) : []),
        [u?.faculty, u?.department, year],
    );

    const sorted = React.useMemo(() => {
        const mine = u?.track;
        return [...tracks].sort((a, b) => (a.track === mine ? -1 : b.track === mine ? 1 : 0));
    }, [tracks, u?.track]);

    if (!u?.faculty || !u?.department) {
        return <section className="azu-section azu-flow">
            <div className="azu-kicker">STUDY ROADMAP</div>
            <h1 className="azu-title">الخريطة الدراسية</h1>
            <p className="azu-admin-note" dir="rtl">عشان نعرض خريطتك لازم نعرف كليتك وقسمك. كمّل بياناتك من صفحة حسابك الأول.</p>
        </section>;
    }

    return <section className="azu-section azu-flow">
        <div className="azu-kicker">STUDY ROADMAP</div>
        <h1 className="azu-title">الخريطة الدراسية</h1>
        <p className="azu-pf-lead" dir="rtl">
            مواد كل سنة وشعبة من اللائحة الداخلية المعتمدة لكلية {faculty ? `${faculty.ar} — ${faculty.city}` : ''} قسم {dept?.ar || ''}،
            مقسومة على الفصلين. اختار السنة اللي عايز تشوفها.
        </p>

        <div className="azu-rm-years" dir="rtl">
            {YEARS.map((y) => <button key={y} type="button"
                className={`azu-rm-year${y === year ? ' on' : ''}`}
                aria-pressed={y === year}
                onClick={() => setYear(y)}>
                {YEAR_NAMES[y]}
                {y === myYear && <span className="azu-rm-mine">سنتك</span>}
            </button>)}
        </div>

        {!tracks.length && <p className="azu-admin-note" dir="rtl">
            اللائحة لهذه السنة/الكلية مش متاحة عندنا لحد الآن، فمش بنعرض مواد من عندنا. لو اللائحة الرسمية عندك، ابعتها ونضيفها.
        </p>}

        {sorted.map((t) => {
            const isMine = t.track === u.track;
            const anyMine = sorted.some((x) => x.track === u.track);
            const open = sorted.length === 1 || openTrack === t.track || (!openTrack && (isMine || (!anyMine && t === sorted[0])));
            const count = t.t1.length + t.t2.length;
            return <div className={`azu-rm-track${isMine ? ' mine' : ''}`} key={t.track} dir="rtl">
                <button type="button" className="azu-rm-trackhead" aria-expanded={open}
                    onClick={() => setOpenTrack(open && sorted.length > 1 && !isMine ? '' : t.track)}>
                    <span className="azu-rm-trackname"><Icon name="books" size={16} /> {t.track}</span>
                    <span className="azu-rm-trackmeta">{count} مقرر{isMine ? ' · شعبتك' : ''}</span>
                </button>
                {open && <div className="azu-rm-terms">
                    {[1, 2].map((term) => {
                        const list: BylawCourse[] = term === 1 ? t.t1 : t.t2;
                        return <div className="azu-rm-term" key={term}>
                            <h3>{TERM_NAMES[term]} <span>{list.length} مقرر</span></h3>
                            <ul>
                                {list.map((c, i) => <li key={`${c[0]}-${c[1]}-${i}`}>
                                    {c[0] ? <span className="azu-rm-code" dir="rtl">{c[0]}</span> : <span className="azu-rm-code azu-rm-nocode">—</span>}
                                    <span className="azu-rm-name">{c[1]}</span>
                                </li>)}
                            </ul>
                        </div>;
                    })}
                </div>}
            </div>;
        })}

        <p className="azu-admin-note" dir="rtl">
            المصدر: اللائحة الداخلية لكلية العلوم — نفس البيانات المعروضة في صفحات الأقسام والمواد. الخريطة بتعرض المواد بس،
            ومفيش فيها عدد ساعات معتمدة أو متطلبات سابقة لحد ما تتوفر من اللائحة الرسمية.
        </p>
    </section>;
}
