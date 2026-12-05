import React from 'react';
import { Crumb } from './ui';
import { StudyRace } from './StudyRace';
import { raceStart, raceStop } from './studyRace';

/* "المنظم الدراسي": exam countdown, a simple study plan and a Pomodoro timer.
   Everything stays in this browser (localStorage). No account, nothing is sent anywhere. */

type Exam = { id: string; name: string; at: string; level: 1 | 2 | 3 };
const KEY_EXAMS = 'azu.planner.exams.v1';
const KEY_HOURS = 'azu.planner.hours.v1';
const KEY_POMO = 'azu.planner.pomo.v1';
const LEVEL_AR = { 1: 'Easy', 2: 'Medium', 3: 'Hard' } as const;

function load<T>(k: string, d: T): T {
    try { const v = localStorage.getItem(k); return v ? (JSON.parse(v) as T) : d; } catch { return d; }
}
function save(k: string, v: unknown) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage full or blocked */ } }

function useNow(ms = 1000) {
    const [n, setN] = React.useState(() => Date.now());
    React.useEffect(() => { const t = setInterval(() => setN(Date.now()), ms); return () => clearInterval(t); }, [ms]);
    return n;
}

function split(ms: number) {
    const s = Math.max(0, Math.floor(ms / 1000));
    return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
}
const two = (n: number) => String(n).padStart(2, '0');

/* ---------- Exams and countdown ---------- */
function Countdown({ at, now }: { at: string; now: number }) {
    const left = new Date(at).getTime() - now;
    if (left <= 0) return <span className="azu-pl-done">Deadline passed</span>;
    const t = split(left);
    return <span className="azu-pl-cd" dir="ltr" aria-label={`${t.d} days, ${t.h} hours and ${t.m} minutes left`}>
        <b>{t.d}</b>d <b>{two(t.h)}</b>h <b>{two(t.m)}</b>m <b>{two(t.s)}</b>s
    </span>;
}

/* Weighted split of each day's hours between the exams still ahead.
   Weight = difficulty / days left (closer and harder exams get more time). No study on an exam's own day. */
function makePlan(exams: Exam[], hours: number, from: Date) {
    const startDay = new Date(from.getFullYear(), from.getMonth(), from.getDate());
    const dayMs = 86400000;
    const rows: { date: Date; parts: { name: string; h: number }[] }[] = [];
    for (let i = 0; i < 7; i++) {
        const day = new Date(startDay.getTime() + i * dayMs);
        const live = exams.map((e) => {
            const ed = new Date(e.at); const examDay = new Date(ed.getFullYear(), ed.getMonth(), ed.getDate());
            const left = Math.round((examDay.getTime() - day.getTime()) / dayMs);
            return { e, left };
        }).filter((x) => x.left >= 1);
        if (!live.length) { rows.push({ date: day, parts: [] }); continue; }
        const w = live.map((x) => x.e.level / x.left);
        const tot = w.reduce((a, b) => a + b, 0);
        rows.push({ date: day, parts: live.map((x, k) => ({ name: x.e.name, h: Math.round((hours * w[k] / tot) * 10) / 10 })) });
    }
    return rows;
}

function ExamsAndPlan() {
    const now = useNow();
    const [exams, setExams] = React.useState<Exam[]>(() => load<Exam[]>(KEY_EXAMS, []));
    const [hours, setHours] = React.useState<number>(() => load<number>(KEY_HOURS, 4));
    const [name, setName] = React.useState('');
    const [date, setDate] = React.useState('');
    const [time, setTime] = React.useState('09:00');
    const [level, setLevel] = React.useState<1 | 2 | 3>(2);
    const [err, setErr] = React.useState('');

    React.useEffect(() => { save(KEY_EXAMS, exams); }, [exams]);
    React.useEffect(() => { save(KEY_HOURS, hours); }, [hours]);

    const add = (ev: React.FormEvent) => {
        ev.preventDefault();
        const nm = name.trim();
        if (!nm) { setErr('Enter the course name.'); return; }
        if (!date) { setErr('Choose the exam date.'); return; }
        const at = new Date(`${date}T${time || '09:00'}`);
        if (isNaN(at.getTime())) { setErr('The date is not valid.'); return; }
        if (exams.length >= 30) { setErr('The maximum is 30 exams.'); return; }
        setErr('');
        setExams([...exams, { id: String(Date.now()) + Math.random().toString(36).slice(2, 6), name: nm.slice(0, 60), at: at.toISOString(), level }].sort((a, b) => a.at.localeCompare(b.at)));
        setName('');
    };
    const del = (id: string) => setExams(exams.filter((e) => e.id !== id));

    const upcoming = exams.filter((e) => new Date(e.at).getTime() > now);
    const plan = React.useMemo(() => makePlan(upcoming, hours, new Date(now)), [exams, hours, Math.floor(now / 3600000)]);
    const fmtDay = (d: Date) => d.toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' });

    return <>
        <h3 className="azu-pl-h">Your exams and countdown</h3>
        <form className="azu-pl-form" onSubmit={add} dir="auto">
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Course name" aria-label="Course name" maxLength={60} />
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Exam date" />
            <input type="time" value={time} onChange={(e) => setTime(e.target.value)} aria-label="Exam time" />
            <select value={level} onChange={(e) => setLevel(Number(e.target.value) as 1 | 2 | 3)} aria-label="Course difficulty">
                {([1, 2, 3] as const).map((l) => <option key={l} value={l}>Difficulty: {LEVEL_AR[l]}</option>)}
            </select>
            <button type="submit" className="azu-pl-btn">Add</button>
        </form>
        {err && <p className="azu-pl-err" role="alert" dir="auto">{err}</p>}
        {!exams.length && <p className="azu-pt-note" dir="auto">You have not added any exams yet. Add your first exam from the form above.</p>}
        <ul className="azu-pl-list" dir="auto">
            {exams.map((e) => <li key={e.id}>
                <div><b>{e.name}</b><span>{new Date(e.at).toLocaleString('ar-EG', { dateStyle: 'full', timeStyle: 'short' })} · {LEVEL_AR[e.level]}</span></div>
                <Countdown at={e.at} now={now} />
                <button type="button" className="azu-pl-x" onClick={() => del(e.id)} aria-label={`Delete ${e.name}`}>Delete</button>
            </li>)}
        </ul>

        <h3 className="azu-pl-h">Suggested study plan</h3>
        <div className="azu-pl-hours" dir="auto">
            <label htmlFor="pl-h">Study hours available per day: <b>{hours}</b></label>
            <input id="pl-h" type="range" min={1} max={12} step={0.5} value={hours} onChange={(e) => setHours(Number(e.target.value))} />
        </div>
        {!upcoming.length ? <p className="azu-pt-note" dir="auto">Add an upcoming exam to see the plan.</p> : <div className="azu-pl-plan" dir="auto">
            {plan.map((r, i) => <div key={i} className="azu-pl-day">
                <b>{i === 0 ? 'Today' : fmtDay(r.date)}</b>
                {r.parts.length ? <ul>{r.parts.map((p) => <li key={p.name + p.h}><span>{p.name}</span><span dir="ltr">{p.h} h</span></li>)}</ul> : <span className="azu-pt-note">No upcoming exams after this day.</span>}
            </div>)}
        </div>}
        <p className="azu-pt-note" dir="auto">The plan is a simple suggestion, not an official timetable: it spreads your daily hours across the upcoming exams, and the nearer and harder ones get more time. It does not schedule study on the exam day itself. Adjust the difficulty and hours to your needs. Your data is saved in your browser only.</p>
    </>;
}

/* ---------- Pomodoro ---------- */
type Phase = 'work' | 'short' | 'long';
const PHASE_AR: Record<Phase, string> = { work: 'Study', short: 'Short break', long: 'Long break' };

function beep() {
    try {
        const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = new Ctx(); const o = ctx.createOscillator(); const g = ctx.createGain();
        o.frequency.value = 880; g.gain.value = 0.15; o.connect(g); g.connect(ctx.destination);
        o.start(); setTimeout(() => { o.stop(); ctx.close(); }, 450);
    } catch { /* audio not available */ }
}

function Pomodoro() {
    const cfg = React.useMemo(() => load<{ w: number; s: number; l: number }>(KEY_POMO, { w: 25, s: 5, l: 15 }), []);
    const [w, setW] = React.useState(cfg.w), [s, setS] = React.useState(cfg.s), [l, setL] = React.useState(cfg.l);
    const [phase, setPhase] = React.useState<Phase>('work');
    const [round, setRound] = React.useState(1);
    const [done, setDone] = React.useState(0);
    const [running, setRunning] = React.useState(false);
    const [left, setLeft] = React.useState(cfg.w * 60000);
    const endRef = React.useRef(0);

    React.useEffect(() => { save(KEY_POMO, { w, s, l }); }, [w, s, l]);
    const dur = (p: Phase) => (p === 'work' ? w : p === 'short' ? s : l) * 60000;

    React.useEffect(() => {
        if (!running) return;
        const t = setInterval(() => {
            const rem = endRef.current - Date.now();
            if (rem > 0) { setLeft(rem); return; }
            beep();
            if (phase === 'work') {
                raceStop();
                setDone((d) => d + 1);
                const next: Phase = round % 4 === 0 ? 'long' : 'short';
                setPhase(next); setLeft(dur(next)); endRef.current = Date.now() + dur(next);
            } else {
                setPhase('work'); setRound((r) => r + 1); setLeft(dur('work')); endRef.current = Date.now() + dur('work');
                raceStart(dur('work') / 1000);
            }
        }, 250);
        return () => clearInterval(t);
    }, [running, phase, round, w, s, l]);

    React.useEffect(() => {
        const t = split(left);
        document.title = running ? `${two(t.m)}:${two(t.s)} · ${PHASE_AR[phase]}` : 'AZU Science';
        return () => { document.title = 'AZU Science'; };
    }, [left, running, phase]);

    const start = () => { endRef.current = Date.now() + left; setRunning(true); if (phase === 'work') raceStart(left / 1000); };
    const pause = () => { raceStop(); setLeft(Math.max(0, endRef.current - Date.now())); setRunning(false); };
    const reset = () => { raceStop(); setRunning(false); setPhase('work'); setRound(1); setDone(0); setLeft(w * 60000); };
    const apply = (set: (n: number) => void, v: number, p: Phase) => { const n = Math.min(120, Math.max(1, Math.round(v) || 1)); set(n); if (!running && phase === p) setLeft(n * 60000); };
    const t = split(left);
    const total = dur(phase);
    const pct = Math.max(0, Math.min(100, ((total - left) / total) * 100));

    return <>
        <h3 className="azu-pl-h">Pomodoro timer</h3>
        <div className={'azu-pl-pomo is-' + phase} dir="auto">
            <div className="azu-pl-phase">{PHASE_AR[phase]} · Round {round}</div>
            <div className="azu-pl-clock" dir="ltr" role="timer" aria-live="off">{two(t.m)}:{two(t.s)}</div>
            <div className="azu-pl-bar" aria-hidden="true"><i style={{ width: pct + '%' }} /></div>
            <div className="azu-pl-ctl">
                {running ? <button type="button" className="azu-pl-btn" onClick={pause}>Pause</button> : <button type="button" className="azu-pl-btn" onClick={start}>{left < total ? 'Resume' : 'Start'}</button>}
                <button type="button" className="azu-pl-btn is-ghost" onClick={reset}>Reset</button>
            </div>
            <p className="azu-pt-note">Completed study rounds: <b>{done}</b></p>
        </div>
        <div className="azu-pl-cfg" dir="auto">
            <label>Study (minutes) <input type="number" min={1} max={120} value={w} onChange={(e) => apply(setW, Number(e.target.value), 'work')} /></label>
            <label>Short break <input type="number" min={1} max={120} value={s} onChange={(e) => apply(setS, Number(e.target.value), 'short')} /></label>
            <label>Long break <input type="number" min={1} max={120} value={l} onChange={(e) => apply(setL, Number(e.target.value), 'long')} /></label>
        </div>
        <p className="azu-pt-note" dir="auto">After every 4 study rounds comes a long break. The timer plays a short tone at the end of each phase, and keeps counting even if the tab is in the background.</p>
    </>;
}

export function PlannerPage() {
    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: 'Home', to: '/' }, { label: 'Tools', to: '/tools' }, { label: 'Study Planner' }]} />
        <div className="azu-kicker">STUDY PLANNER</div>
        <h1 className="azu-title">Study Planner</h1>
        <p className="azu-lead">Exam countdowns, a suggested study plan and a Pomodoro timer. The planner and timer work in your browser without an account. The study race is optional and for platform members only.</p>
        <ExamsAndPlan />
        <Pomodoro />
        <StudyRace />
    </section>;
}
