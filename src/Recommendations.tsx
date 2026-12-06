import React from 'react';
import { Link } from '@app/router';
import { useAuth } from './auth';
import { Icon } from './Icon';
import { loadPortfolio, type PfData } from './Portfolio';
import { recommend, type RecGroup } from './recommend';
import { myCourses, remainingCourses, useProgress } from './Roadmap';
import { DEPARTMENTS } from './data';
import { OfficialName } from './Official';
import { humanErr } from './errs';

/* التوصيات: بتتحسب في المتصفح بقواعد ثابتة من محتوى المنصة، ومربوطة بمقررات سنة الطالب
   (من الخريطة الدراسية) + اهتماماته وهدفه (من ملفه العلمي). مفيش أي خدمة خارجية. */

export function useStudentData() {
    const session = useAuth();
    const [data, setData] = React.useState<PfData | null>(null);
    const [err, setErr] = React.useState('');
    React.useEffect(() => {
        if (!session) return;
        loadPortfolio().then(setData).catch((e) => setErr(humanErr(e, 'Could not load.')));
    }, [session]);
    return { u: session?.user, data, err };
}

export function RecommendationsBlock({ u, data, progress }: { u?: any; data: PfData | null; progress?: ReturnType<typeof useProgress> }) {
    const own = useProgress();
    const done = (progress || own).done;
    const courses = React.useMemo(
        () => myCourses(u?.faculty, u?.department, u?.year, u?.track),
        [u?.faculty, u?.department, u?.year, u?.track],
    );
    const remaining = React.useMemo(
        () => remainingCourses(u?.faculty, u?.department, u?.year, u?.track, done),
        [u?.faculty, u?.department, u?.year, u?.track, done],
    );
    const hasResearch = (data?.items || []).some((i) => i.kind === 'research');
    const out = React.useMemo(() => recommend({
        dept: u?.department || null,
        year: u?.year || null,
        interests: data?.profile?.interests || [],
        goal: data?.profile?.goal || null,
        courses,
        remaining,
        hasResearch,
    }), [u?.department, u?.year, data, courses, remaining, hasResearch]);

    return <>
        {!out.hasInputs && <p className="azu-admin-note" dir="auto">
            Recommendations are now based on your year's courses and your department. If you add your interests and goal in your <Link to="/tools/portfolio">portfolio</Link> they will be more accurate.
        </p>}
        {out.groups.map((g: RecGroup) => <div className="azu-rec-group" key={g.key} dir="auto">
            <h2 className="azu-admin-h"><Icon name={g.icon} size={17} /> {g.ar}</h2>
            <div className="azu-rec-grid">
                {g.items.map((it) => <Link key={it.id} to={it.to} className="azu-rec-card">
                    <b>{it.title}</b>
                    <span>{it.why}</span>
                </Link>)}
            </div>
        </div>)}
    </>;
}

export function RecommendationsPage() {
    const { u, data, err } = useStudentData();
    const deptAr = DEPARTMENTS.find((d) => d.id === u?.department)?.ar || '';
    return <section className="azu-section azu-flow">
        <div className="azu-kicker">RECOMMENDATIONS</div>
        <h1 className="azu-title">Recommendations</h1>
        <p className="azu-pf-lead" dir="auto">
            Based on your year's courses, and on the interests and goal you wrote yourself.
            Everything here already exists on the platform, with no outside content and no paid service.
        </p>
        <div className="azu-offnames"><OfficialName label="Department" ar={deptAr} /></div>
        {err && <p className="azu-admin-err" role="alert" dir="auto">{err}</p>}
        <RecommendationsBlock u={u} data={data} />
        <p className="azu-admin-note" dir="auto">
            The rules: your year's courses, then your department's field, then your interest keywords, then your goal. Edit your interests in your portfolio and the recommendations change with them.
        </p>
    </section>;
}
