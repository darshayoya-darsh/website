import React from 'react';
import { Link } from '@app/router';
import { Icon } from './Icon';
import { RoadmapBlock, myCourses, myTracks, trackCourses, courseKey, useProgress } from './Roadmap';
import { RecommendationsBlock, useStudentData } from './Recommendations';
import { PF_KINDS, completeness } from './Portfolio';
import { DEPARTMENTS, FACULTIES, YEAR_NAMES } from './data';

/* مساري — نقطة دخول واحدة للطالب: خريطته (سنتة هو)، توصيات مربوطة بمقرراته،
   ملفه العلمي (بيانات حسابك جاهزة)، والسيرة الذاتية. مفيش أي خطوة اختيار: كله من بيانات الحساب. */

export function JourneyPage() {
    const { u, data, err } = useStudentData();
    const faculty = FACULTIES.find((f) => f.id === u?.faculty);
    const dept = DEPARTMENTS.find((d) => d.id === u?.department);
    const items = data?.items || [];
    const courses = myCourses(u?.faculty, u?.department, u?.year, u?.track);
    const progress = useProgress();
    const myTrack = myTracks(u?.faculty, u?.department, u?.year).find((t) => t.track === u?.track)
        || myTracks(u?.faculty, u?.department, u?.year)[0];
    const yearCourses = trackCourses(myTrack);
    const doneCount = yearCourses.filter((x) => progress.done.has(courseKey(u?.year || 1, x.term, x.c))).length;
    const counts = PF_KINDS.map((k) => ({ ...k, n: items.filter((i) => i.kind === k.id).length })).filter((k) => k.n > 0);

    return <section className="azu-section azu-flow">
        <div className="azu-kicker">MY PATH</div>
        <h1 className="azu-title">My Path</h1>
        <p className="azu-pf-lead" dir="auto">
            Everything in one place, built on your account data: your year map, recommendations tied to your courses, and the portfolio your CV comes from.
        </p>

        <div className="azu-jr-id" dir="auto">
            <div className="azu-jr-id-main">
                <b>{u?.fullName || 'Student'}</b>
                <span>{[dept ? `Department ${dept.ar}` : null, faculty ? `${faculty.ar} — ${faculty.city}` : null].filter(Boolean).join(' · ')}</span>
            </div>
            <div className="azu-jr-id-meta">
                <span className="azu-jr-chip">{YEAR_NAMES[u?.year || 1]}</span>
                {u?.track && <span className="azu-jr-chip">{u.track}</span>}
                <span className="azu-jr-chip">{courses.length} courses in your year</span>
                <span className="azu-jr-chip azu-jr-chip-done">Done: {doneCount} ({yearCourses.length ? Math.round((doneCount / yearCourses.length) * 100) : 0}%)</span>
            </div>
            <Link to="/account" className="azu-jr-edit">Edit my details</Link>
        </div>

        {(() => {
            const c = completeness(data?.profile, items, doneCount);
            const act = !items.length
                ? { t: 'Add the first item to your portfolio', d: 'A course, certificate, project or research. One minute and it shows on the CV.', to: '/tools/portfolio', cta: 'Open my portfolio' }
                : doneCount === 0
                    ? { t: 'Mark the courses you finished on your roadmap', d: 'Progress is saved to your account, and recommendations change based on it.', to: '#jr-map', cta: 'Go to the roadmap' }
                    : !(data?.profile?.interests?.length)
                        ? { t: 'Add your interests', d: 'This makes recommendations about you, not only your department.', to: '/tools/portfolio', cta: 'Edit my portfolio' }
                        : c.pct < 100
                            ? { t: c.next, d: `Your portfolio is ${c.pct}% complete, one step left.`, to: '/tools/portfolio', cta: 'Finish my portfolio' }
                            : { t: 'Your portfolio is complete, download the CV', d: 'Update it every semester with your new courses and projects.', to: '/tools/portfolio/cv', cta: 'See the CV' };
            return <div className="azu-jr-next" dir="auto">
                <div>
                    <span className="azu-jr-next-k">Next step</span>
                    <b>{act.t}</b>
                    <span className="azu-jr-next-d">{act.d}</span>
                </div>
                {act.to.startsWith('#')
                    ? <a className="azu-btn azu-btn-primary" href={act.to}>{act.cta}</a>
                    : <Link className="azu-btn azu-btn-primary" to={act.to}>{act.cta}</Link>}
            </div>;
        })()}

        <nav className="azu-jr-nav" dir="auto" aria-label="My Path sections">
            <a href="#jr-map">Your roadmap</a>
            <a href="#jr-rec">Your recommendations</a>
            <a href="#jr-port">Your portfolio</a>
            <a href="#jr-cv">CV</a>
        </nav>

        {err && <p className="azu-admin-err" role="alert" dir="auto">{err}</p>}

        <div className="azu-jr-step" id="jr-map">
            <h2 className="azu-jr-h"><span className="azu-jr-n">1</span> Your roadmap: {YEAR_NAMES[u?.year || 1]}</h2>
            <RoadmapBlock progress={progress} />
        </div>

        <div className="azu-jr-step" id="jr-rec">
            <h2 className="azu-jr-h"><span className="azu-jr-n">2</span> Recommendations based on your courses</h2>
            <RecommendationsBlock u={u} data={data} progress={progress} />
        </div>

        <div className="azu-jr-step" id="jr-port">
            <h2 className="azu-jr-h"><span className="azu-jr-n">3</span> Your portfolio</h2>
            <p className="azu-admin-note" dir="auto">
                Your name, faculty, department, year and track go into the CV automatically from your account. You only add the courses, certificates, projects and research.
            </p>
            {(() => {
                const c = completeness(data?.profile, items, doneCount);
                return <div className="azu-pf-done" dir="auto">
                    <div className="azu-pf-done-row"><b>Your portfolio is {c.pct}% complete</b><span>{c.next}</span></div>
                    <div className="azu-rm-bar"><div className="azu-rm-bar-track"><div className="azu-rm-bar-fill" style={{ width: `${c.pct}%` }} /></div></div>
                </div>;
            })()}
            {counts.length > 0 && <div className="azu-pf-chips" dir="auto">{counts.map((c) => <span key={c.id} className="azu-pf-chip">{c.ar} · {c.n}</span>)}</div>}
            {!items.length && <p className="azu-admin-note" dir="auto">No items yet. Start with your first course or project.</p>}
            <div className="azu-pf-bar" dir="auto">
                <Link to="/tools/portfolio" className="azu-btn azu-btn-primary"><Icon name="spark" size={18} /> Open my portfolio</Link>
            </div>
        </div>

        <div className="azu-jr-step" id="jr-cv">
            <h2 className="azu-jr-h"><span className="azu-jr-n">4</span> CV</h2>
            <p className="azu-admin-note" dir="auto">Built from your account data and your portfolio items, and saved as a PDF from the browser.</p>
            <div className="azu-pf-bar" dir="auto">
                <Link to="/tools/portfolio/cv" className="azu-btn azu-btn-outline"><Icon name="download" size={18} /> See the CV</Link>
            </div>
        </div>
    </section>;
}
