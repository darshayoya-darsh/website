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
        <h1 className="azu-title">مساري</h1>
        <p className="azu-pf-lead" dir="auto">
            كل حاجة في مكان واحد، ومبنية على بيانات حسابك: خريطة سنتك، توصيات مربوطة بمقرراتك، وملفك العلمي اللي بيطلع منه الـCV.
        </p>

        <div className="azu-jr-id" dir="auto">
            <div className="azu-jr-id-main">
                <b>{u?.fullName || 'طالب'}</b>
                <span>{[dept ? `قسم ${dept.ar}` : null, faculty ? `${faculty.ar} — ${faculty.city}` : null].filter(Boolean).join(' · ')}</span>
            </div>
            <div className="azu-jr-id-meta">
                <span className="azu-jr-chip">{YEAR_NAMES[u?.year || 1]}</span>
                {u?.track && <span className="azu-jr-chip">{u.track}</span>}
                <span className="azu-jr-chip">{courses.length} مقرر في سنتك</span>
                <span className="azu-jr-chip azu-jr-chip-done">خلصت {doneCount} ({yearCourses.length ? Math.round((doneCount / yearCourses.length) * 100) : 0}%)</span>
            </div>
            <Link to="/account" className="azu-jr-edit">تعديل بياناتي</Link>
        </div>

        {(() => {
            const c = completeness(data?.profile, items, doneCount);
            const act = !items.length
                ? { t: 'أضف أول عنصر لملفك العلمي', d: 'كورس، شهادة، مشروع أو بحث — دقيقة واحدة وبيظهر في الـCV.', to: '/tools/portfolio', cta: 'افتح ملفي' }
                : doneCount === 0
                    ? { t: 'علّم المقررات اللي خلصتها في خريطتك', d: 'التقدم بيتحفظ في حسابك، والتوصيات بتتغير على أساسه.', to: '#jr-map', cta: 'روح للخريطة' }
                    : !(data?.profile.interests?.length)
                        ? { t: 'ضيف اهتماماتك', d: 'ده اللي بيخلي التوصيات تخصك إنت مش قسمك بس.', to: '/tools/portfolio', cta: 'عدّل ملفي' }
                        : c.pct < 100
                            ? { t: c.next, d: `ملفك مكتمل ${c.pct}% — فاضل خطوة واحدة.`, to: '/tools/portfolio', cta: 'كمّل ملفي' }
                            : { t: 'ملفك كامل — نزّل الـCV', d: 'حدّثه كل فصل بزيادة مقرراتك ومشاريعك.', to: '/tools/portfolio/cv', cta: 'شوف الـCV' };
            return <div className="azu-jr-next" dir="auto">
                <div>
                    <span className="azu-jr-next-k">الخطوة الجاية</span>
                    <b>{act.t}</b>
                    <span className="azu-jr-next-d">{act.d}</span>
                </div>
                {act.to.startsWith('#')
                    ? <a className="azu-btn azu-btn-primary" href={act.to}>{act.cta}</a>
                    : <Link className="azu-btn azu-btn-primary" to={act.to}>{act.cta}</Link>}
            </div>;
        })()}

        <nav className="azu-jr-nav" dir="auto" aria-label="أقسام مساري">
            <a href="#jr-map">خريطتك</a>
            <a href="#jr-rec">توصياتك</a>
            <a href="#jr-port">ملفك العلمي</a>
            <a href="#jr-cv">السيرة الذاتية</a>
        </nav>

        {err && <p className="azu-admin-err" role="alert" dir="auto">{err}</p>}

        <div className="azu-jr-step" id="jr-map">
            <h2 className="azu-jr-h"><span className="azu-jr-n">1</span> خريطتك — {YEAR_NAMES[u?.year || 1]}</h2>
            <RoadmapBlock progress={progress} />
        </div>

        <div className="azu-jr-step" id="jr-rec">
            <h2 className="azu-jr-h"><span className="azu-jr-n">2</span> توصيات مبنية على مقرراتك</h2>
            <RecommendationsBlock u={u} data={data} progress={progress} />
        </div>

        <div className="azu-jr-step" id="jr-port">
            <h2 className="azu-jr-h"><span className="azu-jr-n">3</span> ملفك العلمي</h2>
            <p className="azu-admin-note" dir="auto">
                اسمك وكليتك وقسمك وسنتك وشعبتك بينزلوا في الـCV تلقائي من حسابك — إنت بتضيف بس الكورسات والشهادات والمشاريع والأبحاث.
            </p>
            {(() => {
                const c = completeness(data?.profile, items, doneCount);
                return <div className="azu-pf-done" dir="auto">
                    <div className="azu-pf-done-row"><b>ملفك مكتمل {c.pct}%</b><span>{c.next}</span></div>
                    <div className="azu-rm-bar"><div className="azu-rm-bar-track"><div className="azu-rm-bar-fill" style={{ width: `${c.pct}%` }} /></div></div>
                </div>;
            })()}
            {counts.length > 0 && <div className="azu-pf-chips" dir="auto">{counts.map((c) => <span key={c.id} className="azu-pf-chip">{c.ar} · {c.n}</span>)}</div>}
            {!items.length && <p className="azu-admin-note" dir="auto">لسه مفيش عناصر. ابدأ بأول كورس أو مشروع.</p>}
            <div className="azu-pf-bar" dir="auto">
                <Link to="/tools/portfolio" className="azu-btn azu-btn-primary"><Icon name="spark" size={18} /> افتح ملفي العلمي</Link>
            </div>
        </div>

        <div className="azu-jr-step" id="jr-cv">
            <h2 className="azu-jr-h"><span className="azu-jr-n">4</span> السيرة الذاتية</h2>
            <p className="azu-admin-note" dir="auto">بتتجمّع من بيانات حسابك + عناصر ملفك، وبتنزل PDF من المتصفح.</p>
            <div className="azu-pf-bar" dir="auto">
                <Link to="/tools/portfolio/cv" className="azu-btn azu-btn-outline"><Icon name="download" size={18} /> شوف الـCV</Link>
            </div>
        </div>
    </section>;
}
