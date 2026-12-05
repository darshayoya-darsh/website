import React from 'react';
import { useAuth, ensureFreshToken, SUPA_URL, SUPA_KEY } from './auth';
import { bylawTracksFor, type BylawTrack, type BylawCourse } from './bylaw';
import { DEPARTMENTS, FACULTIES, YEAR_NAMES, TERM_NAMES } from './data';
import { Icon } from './Icon';
import { OfficialName } from './Official';

/* الخريطة الدراسية + متابعة التقدم.
   الخريطة بتتبني حرفيًا من اللائحة الداخلية المعتمدة الموجودة في المنصة، والافتراضي سنة الطالب وشعبته.
   التقدم: الطالب هو اللي بيعلّم المقرر اللي خلصه، ومحفوظ في حسابه (مش تقدير ولا درجة). */

const YEARS = [1, 2, 3, 4];

async function rpc<T>(name: string, body: Record<string, unknown> = {}): Promise<T> {
    const token = await ensureFreshToken();
    const r = await fetch(`${SUPA_URL}/rest/v1/rpc/${name}`, {
        method: 'POST',
        headers: { apikey: SUPA_KEY, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
    });
    if (!r.ok) {
        const d = await r.json().catch(() => ({}));
        throw new Error(typeof d.message === 'string' ? d.message : 'Something went wrong. Try again.');
    }
    return r.json();
}

export const courseKey = (year: number, term: number, c: BylawCourse) => `${year}|${term}|${c[0] || c[1]}`;

export function myTracks(faculty?: string | null, dept?: string | null, year?: number | null): BylawTrack[] {
    if (!faculty || !dept) return [];
    return bylawTracksFor(faculty, dept, year || 1);
}

export function trackCourses(track: BylawTrack | undefined): { term: number; c: BylawCourse }[] {
    if (!track) return [];
    return [...track.t1.map((c) => ({ term: 1, c })), ...track.t2.map((c) => ({ term: 2, c }))];
}

/* مواد سنة الطالب (شعبته لو محددة، وإلا أول شعبة) */
export function myCourses(faculty?: string | null, dept?: string | null, year?: number | null, track?: string | null): string[] {
    const tracks = myTracks(faculty, dept, year);
    if (!tracks.length) return [];
    const t = tracks.find((x) => x.track === track) || tracks[0];
    return trackCourses(t).map((x) => x.c[1]).filter(Boolean);
}

/* مواد سنته اللي لسه عليها (مش معلّمة كمنجزة) — بتستخدمها التوصيات */
export function remainingCourses(faculty?: string | null, dept?: string | null, year?: number | null, track?: string | null, done?: Set<string>): string[] {
    const tracks = myTracks(faculty, dept, year);
    if (!tracks.length) return [];
    const t = tracks.find((x) => x.track === track) || tracks[0];
    const y = year || 1;
    return trackCourses(t).filter((x) => !done || !done.has(courseKey(y, x.term, x.c))).map((x) => x.c[1]).filter(Boolean);
}

/* ---------- حالة التقدم (محفوظة في الحساب) ---------- */
export function useProgress() {
    const session = useAuth();
    const [done, setDone] = React.useState<Set<string>>(new Set());
    const [err, setErr] = React.useState('');

    React.useEffect(() => {
        if (!session) return;
        rpc<{ keys: string[] }>('cp_list')
            .then((d) => setDone(new Set(d.keys || [])))
            .catch((e) => setErr(e instanceof Error ? e.message : 'Could not load progress.'));
    }, [session]);

    const toggle = React.useCallback(async (key: string, on: boolean) => {
        setDone((prev) => { const n = new Set(prev); if (on) n.add(key); else n.delete(key); return n; });
        try { await rpc('cp_toggle', { p_key: key, p_done: on }); }
        catch (e) {
            setDone((prev) => { const n = new Set(prev); if (on) n.delete(key); else n.add(key); return n; });
            setErr(e instanceof Error ? e.message : 'Could not save progress.');
        }
    }, []);

    return { done, toggle, err };
}

function Bar({ n, total }: { n: number; total: number }) {
    const pct = total ? Math.round((n / total) * 100) : 0;
    return <div className="azu-rm-bar" aria-label={`Progress ${pct}%`}>
        <div className="azu-rm-bar-track"><div className="azu-rm-bar-fill" style={{ width: `${pct}%` }} /></div>
        <span className="azu-rm-bar-txt">{n} of {total} · {pct}%</span>
    </div>;
}

function TrackBlock({ t, mine, year, done, onToggle }: { t: BylawTrack; mine: boolean; year: number; done: Set<string>; onToggle: (k: string, on: boolean) => void }) {
    const [open, setOpen] = React.useState(true);
    const all = trackCourses(t);
    const nDone = all.filter((x) => done.has(courseKey(year, x.term, x.c))).length;
    return <div className={`azu-rm-track${mine ? ' mine' : ''}`}>
        <button type="button" className="azu-rm-trackhead" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
            <span className="azu-rm-trackname"><Icon name="books" size={16} /> {t.track}</span>
            <span className="azu-rm-trackmeta">{all.length} courses{mine ? ' · your track' : ''} · {nDone} done</span>
        </button>
        {open && <>
            <div className="azu-rm-progress"><Bar n={nDone} total={all.length} /></div>
            <div className="azu-rm-terms">
                {[1, 2].map((term) => {
                    const list: BylawCourse[] = term === 1 ? t.t1 : t.t2;
                    const tDone = list.filter((c) => done.has(courseKey(year, term, c))).length;
                    return <div className="azu-rm-term" key={term}>
                        <h3>{TERM_NAMES[term]} <span>{tDone} / {list.length}</span></h3>
                        <ul>
                            {list.map((c, i) => {
                                const k = courseKey(year, term, c);
                                const isDone = done.has(k);
                                return <li key={`${c[0]}-${c[1]}-${i}`} className={isDone ? 'done' : ''}>
                                    <label className="azu-rm-check">
                                        <input type="checkbox" checked={isDone} onChange={(e) => onToggle(k, e.target.checked)} />
                                        <span className="sr-only">Done: {c[1]}</span>
                                    </label>
                                    {c[0] ? <span className="azu-rm-code">{c[0]}</span> : <span className="azu-rm-code azu-rm-nocode">—</span>}
                                    <span className="azu-rm-name">{c[1]}</span>
                                </li>;
                            })}
                        </ul>
                    </div>;
                })}
            </div>
        </>}
    </div>;
}

export function RoadmapBlock({ withOtherYears = true, progress }: { withOtherYears?: boolean; progress?: ReturnType<typeof useProgress> }) {
    const u = useAuth()?.user;
    const myYear = u?.year || 1;
    const [peek, setPeek] = React.useState(false);
    const [year, setYear] = React.useState(myYear);
    const own = useProgress();
    const p = progress || own;

    React.useEffect(() => { setYear(myYear); }, [myYear]);

    const tracks = React.useMemo(() => myTracks(u?.faculty, u?.department, year), [u?.faculty, u?.department, year]);
    const sorted = React.useMemo(() => {
        const mine = u?.track;
        return [...tracks].sort((a, b) => (a.track === mine ? -1 : b.track === mine ? 1 : 0));
    }, [tracks, u?.track]);

    if (!u?.faculty || !u?.department) {
        return <p className="azu-admin-note" dir="auto">Complete your faculty and department from your account page so we can show your roadmap.</p>;
    }
    if (!tracks.length) {
        return <p className="azu-admin-note" dir="auto">
            The bylaws for this year/faculty are not available to us yet, so we do not show courses of our own. If you have the official bylaws, send them and we will add them.
        </p>;
    }

    const myTrack = sorted.find((t) => t.track === u.track) || sorted[0];
    const mineAll = trackCourses(myTrack);
    const mineDone = mineAll.filter((x) => p.done.has(courseKey(year, x.term, x.c))).length;

    return <>
        <div className="azu-rm-current" dir="auto">
            <span className="azu-rm-badge">{YEAR_NAMES[year]}</span>
            <span className="azu-rm-note">{year === myYear ? 'Your current year' : 'Another year to preview'}</span>
            {withOtherYears && <button type="button" className="azu-rm-peek" onClick={() => setPeek((v) => !v)}>
                {peek ? 'Hide other years' : 'See other years'}
            </button>}
        </div>
        {year === myYear && <div className="azu-rm-overall" dir="auto">
            <b>Your progress this year</b>
            <Bar n={mineDone} total={mineAll.length} />
            <span className="azu-admin-note">Mark the courses you finished. Progress is saved to your account.</span>
        </div>}
        {p.err && <p className="azu-admin-err" role="alert" dir="auto">{p.err}</p>}
        {peek && <div className="azu-rm-years" dir="auto">
            {YEARS.map((y) => <button key={y} type="button" className={`azu-rm-year${y === year ? ' on' : ''}`}
                aria-pressed={y === year} onClick={() => setYear(y)}>
                {YEAR_NAMES[y]}{y === myYear && <span className="azu-rm-mine">Your year</span>}
            </button>)}
        </div>}
        {sorted.map((t) => <TrackBlock key={t.track} t={t} mine={t.track === u.track} year={year} done={p.done} onToggle={p.toggle} />)}
    </>;
}

export function RoadmapPage() {
    const u = useAuth()?.user;
    const faculty = FACULTIES.find((f) => f.id === u?.faculty);
    const dept = DEPARTMENTS.find((d) => d.id === u?.department);
    return <section className="azu-section azu-flow">
        <div className="azu-kicker">STUDY ROADMAP</div>
        <h1 className="azu-title">Study Roadmap</h1>
        <p className="azu-pf-lead" dir="auto">
            Your year's courses, from the approved internal bylaws, split across the two semesters. You can mark the ones you finished.
        </p>
        <div className="azu-offnames">
            <OfficialName label="Department" ar={dept?.ar} />
            <OfficialName label="Faculty" ar={faculty ? `${faculty.ar} — ${faculty.city}` : ''} />
        </div>
        <RoadmapBlock />
        <p className="azu-admin-note" dir="auto">
            Source: the internal bylaws of the Faculty of Science, the same data shown on the department and course pages. The "done" mark comes from the student, and it is not a grade or a rating. Credit hours and prerequisites are not shown until they are available from the official bylaws.
        </p>
    </section>;
}
