import React from 'react';
import { Link } from '@app/router';
import { Icon } from './Icon';
import { RoadmapBlock, myCourses, myTracks, trackCourses, courseKey, useProgress } from './Roadmap';
import { RecommendationsBlock, useStudentData } from './Recommendations';
import { PF_KINDS, completeness } from './Portfolio';
import { DEPARTMENTS, FACULTIES, YEAR_NAMES } from './data';
import { t } from './i18n';
import { cityLabel } from './labels';
import './strings_jr';

/* مساري — نقطة دخول واحدة للطالب: خريطته (سنتة هو)، توصيات مربوطة بمقرراته،
   ملفه العلمي (بيانات حسابك جاهزة)، والسيرة الذاتية. مفيش أي خطوة اختيار: كله من بيانات الحساب. */

/* أقسام «مساري» جوه نفس الصفحة. قبل كده كانت لينكات بشكل #jr-map، والـHashRouter
   كان بيقراها مسار، فالطالب يضغط «خريطة الدراسة» ويطلع على صفحة 404. */
function goToSection(id: string) {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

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
        <div className="azu-kicker">{t('jr.kicker')}</div>
        <h1 className="azu-title">{t('jr.title')}</h1>
        <p className="azu-pf-lead" dir="auto">
            {t('jr.lead')}
        </p>

        <div className="azu-jr-id" dir="auto">
            <div className="azu-jr-id-main">
                <b>{u?.fullName || t('jr.student')}</b>
                <span>{[dept ? t('jr.dept', { n: dept.ar }) : null, faculty ? `${faculty.ar} — ${cityLabel(faculty.city)}` : null].filter(Boolean).join(' · ')}</span>
            </div>
            <div className="azu-jr-id-meta">
                <span className="azu-jr-chip">{YEAR_NAMES[u?.year || 1]}</span>
                {u?.track && <span className="azu-jr-chip">{u.track}</span>}
                <span className="azu-jr-chip">{t('jr.courses_n', { n: courses.length })}</span>
                <span className="azu-jr-chip azu-jr-chip-done">{t('jr.done', { n: doneCount, p: yearCourses.length ? Math.round((doneCount / yearCourses.length) * 100) : 0 })}</span>
            </div>
            <Link to="/account" className="azu-jr-edit">{t('jr.edit')}</Link>
        </div>

        {(() => {
            const c = completeness(data?.profile, items, doneCount);
            const act = !items.length
                ? { t: t('jr.n1'), d: t('jr.n1d'), to: '/tools/portfolio', cta: t('jr.n1c') }
                : doneCount === 0
                    ? { t: t('jr.n2'), d: t('jr.n2d'), to: '#jr-map', cta: t('jr.n2c') }
                    : !(data?.profile?.interests?.length)
                        ? { t: t('jr.n3'), d: t('jr.n3d'), to: '/tools/portfolio', cta: t('jr.n3c') }
                        : c.pct < 100
                            ? { t: c.next, d: t('jr.n4d', { p: c.pct }), to: '/tools/portfolio', cta: t('jr.n4c') }
                            : { t: t('jr.n5'), d: t('jr.n5d'), to: '/tools/portfolio/cv', cta: t('jr.n5c') };
            return <div className="azu-jr-next" dir="auto">
                <div>
                    <span className="azu-jr-next-k">{t('jr.next')}</span>
                    <b>{act.t}</b>
                    <span className="azu-jr-next-d">{act.d}</span>
                </div>
                {act.to.startsWith('#')
                    ? <button type="button" className="azu-btn azu-btn-primary" onClick={() => goToSection(act.to.slice(1))}>{act.cta}</button>
                    : <Link className="azu-btn azu-btn-primary" to={act.to}>{act.cta}</Link>}
            </div>;
        })()}

        <nav className="azu-jr-nav" dir="auto" aria-label={t('jr.nav_label')}>
            <button type="button" onClick={() => goToSection('jr-map')}>{t('jr.nav_map')}</button>
            <button type="button" onClick={() => goToSection('jr-rec')}>{t('jr.nav_rec')}</button>
            <button type="button" onClick={() => goToSection('jr-port')}>{t('jr.nav_port')}</button>
            <button type="button" onClick={() => goToSection('jr-cv')}>{t('jr.nav_cv')}</button>
        </nav>

        {err && <p className="azu-admin-err" role="alert" dir="auto">{err}</p>}

        <div className="azu-jr-step" id="jr-map">
            <h2 className="azu-jr-h"><span className="azu-jr-n">1</span> {t('jr.h1', { y: YEAR_NAMES[u?.year || 1] })}</h2>
            <RoadmapBlock progress={progress} />
        </div>

        <div className="azu-jr-step" id="jr-rec">
            <h2 className="azu-jr-h"><span className="azu-jr-n">2</span> {t('jr.h2')}</h2>
            <RecommendationsBlock u={u} data={data} progress={progress} />
        </div>

        <div className="azu-jr-step" id="jr-port">
            <h2 className="azu-jr-h"><span className="azu-jr-n">3</span> {t('jr.h3')}</h2>
            <p className="azu-admin-note" dir="auto">
                {t('jr.pf_note')}
            </p>
            {(() => {
                const c = completeness(data?.profile, items, doneCount);
                return <div className="azu-pf-done" dir="auto">
                    <div className="azu-pf-done-row"><b>{t('jr.pf_pct', { p: c.pct })}</b><span>{c.next}</span></div>
                    <div className="azu-rm-bar"><div className="azu-rm-bar-track"><div className="azu-rm-bar-fill" style={{ width: `${c.pct}%` }} /></div></div>
                </div>;
            })()}
            {counts.length > 0 && <div className="azu-pf-chips" dir="auto">{counts.map((c) => <span key={c.id} className="azu-pf-chip">{c.ar} · {c.n}</span>)}</div>}
            {!items.length && <p className="azu-admin-note" dir="auto">{t('jr.empty')}</p>}
            <div className="azu-pf-bar" dir="auto">
                <Link to="/tools/portfolio" className="azu-btn azu-btn-primary"><Icon name="spark" size={18} /> {t('jr.open_pf')}</Link>
            </div>
        </div>

        <div className="azu-jr-step" id="jr-cv">
            <h2 className="azu-jr-h"><span className="azu-jr-n">4</span> {t('jr.h4')}</h2>
            <p className="azu-admin-note" dir="auto">{t('jr.cv_note')}</p>
            <div className="azu-pf-bar" dir="auto">
                <Link to="/tools/portfolio/cv" className="azu-btn azu-btn-outline"><Icon name="download" size={18} /> {t('jr.see_cv')}</Link>
            </div>
        </div>
    </section>;
}
