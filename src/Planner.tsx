import React from 'react';
import { Crumb } from './ui';
import { StudyRace } from './StudyRace';
import { raceStart, raceStop } from './studyRace';
import { pickLang } from './labels';
import { t, useLang } from './i18n';
import './strings_pl';

/* "المنظم الدراسي": exam countdown, a simple study plan and a Pomodoro timer.
   Everything stays in this browser (localStorage). No account, nothing is sent anywhere. */

type Exam = { id: string; name: string; at: string; level: 1 | 2 | 3 };
const KEY_EXAMS = 'azu.planner.exams.v1';
const KEY_HOURS = 'azu.planner.hours.v1';
const KEY_POMO = 'azu.planner.pomo.v1';
const LEVEL_KEY = { 1: 'pl.easy', 2: 'pl.medium', 3: 'pl.hard' } as const;
/* A plan nobody can follow is worse than a shorter one. Eight hours is the ceiling;
   the slider stops there and the page says why. */
const MAX_DAY = 8;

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
    if (left <= 0) return <span className="azu-pl-done">{t('pl.passed')}</span>;
    const sd = split(left);
    return <span className="azu-pl-cd" dir="ltr" aria-label={t('pl.cd_aria', { d: sd.d, h: sd.h, m: sd.m })}>
        <b>{sd.d}</b>d <b>{two(sd.h)}</b>h <b>{two(sd.m)}</b>m <b>{two(sd.s)}</b>s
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
    const [hours, setHours] = React.useState<number>(() => Math.min(MAX_DAY, Math.max(1, load<number>(KEY_HOURS, 4))));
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
        if (!nm) { setErr(t('pl.err_name')); return; }
        if (!date) { setErr(t('pl.err_date')); return; }
        const at = new Date(`${date}T${time || '09:00'}`);
        if (isNaN(at.getTime())) { setErr(t('pl.err_bad')); return; }
        if (exams.length >= 30) { setErr(t('pl.err_max')); return; }
        setErr('');
        setExams([...exams, { id: String(Date.now()) + Math.random().toString(36).slice(2, 6), name: nm.slice(0, 60), at: at.toISOString(), level }].sort((a, b) => a.at.localeCompare(b.at)));
        setName('');
    };
    const del = (id: string) => setExams(exams.filter((e) => e.id !== id));

    const upcoming = exams.filter((e) => new Date(e.at).getTime() > now);
    const plan = React.useMemo(() => makePlan(upcoming, hours, new Date(now)), [exams, hours, Math.floor(now / 3600000)]);
    const loc = useLang() === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB';
    const fmtDay = (d: Date) => d.toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long' });

    return <>
        <h3 className="azu-pl-h">{t('pl.exams_h')}</h3>
        <form className="azu-pl-form" onSubmit={add} dir="auto">
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('pl.name_ph')} aria-label={t('pl.name_ph')} maxLength={60} />
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label={t('pl.date_aria')} />
            <input type="time" value={time} onChange={(e) => setTime(e.target.value)} aria-label={t('pl.time_aria')} />
            <select value={level} onChange={(e) => setLevel(Number(e.target.value) as 1 | 2 | 3)} aria-label={t('pl.diff_aria')}>
                {([1, 2, 3] as const).map((l) => <option key={l} value={l}>{t('pl.diff', { l: t(LEVEL_KEY[l]) })}</option>)}
            </select>
            <button type="submit" className="azu-pl-btn">{t('pl.add')}</button>
        </form>
        {err && <p className="azu-pl-err" role="alert" dir="auto">{err}</p>}
        {!exams.length && <p className="azu-pt-note" dir="auto">{t('pl.empty')}</p>}
        <ul className="azu-pl-list" dir="auto">
            {exams.map((e) => <li key={e.id}>
                <div><b>{e.name}</b><span>{new Date(e.at).toLocaleString(loc, { dateStyle: 'full', timeStyle: 'short' })} · {t(LEVEL_KEY[e.level])}</span></div>
                <Countdown at={e.at} now={now} />
                <button type="button" className="azu-pl-x" onClick={() => del(e.id)} aria-label={t('pl.del_aria', { n: e.name })}>{t('pl.del')}</button>
            </li>)}
        </ul>

        <h3 className="azu-pl-h">{t('pl.plan_h')}</h3>
        <div className="azu-pl-hours" dir="auto">
            <label htmlFor="pl-h">{t('pl.hours', { n: hours })} <small>{t('pl.cap_max', { n: MAX_DAY })}</small></label>
            <input id="pl-h" type="range" min={1} max={MAX_DAY} step={0.5} value={hours} onChange={(e) => setHours(Math.min(MAX_DAY, Number(e.target.value)))} />
        </div>
        <p className="azu-pt-note" dir="auto">{hours >= MAX_DAY ? t('pl.cap_hit', { n: MAX_DAY }) : t('pl.cap_note', { n: MAX_DAY })}</p>
        {!upcoming.length ? <p className="azu-pt-note" dir="auto">{t('pl.plan_empty')}</p> : <div className="azu-pl-plan" dir="auto">
            {plan.map((r, i) => <div key={i} className="azu-pl-day">
                <b>{i === 0 ? t('pl.today') : fmtDay(r.date)}</b>
                {r.parts.length ? <ul>{r.parts.map((p) => <li key={p.name + p.h}><span>{p.name}</span><span dir="ltr">{t('pl.hours_unit', { n: p.h })}</span></li>)}</ul> : <span className="azu-pt-note">{t('pl.no_more')}</span>}
            </div>)}
        </div>}
        <p className="azu-pt-note" dir="auto">{t('pl.plan_note')}</p>
    </>;
}

/* ---------- Pomodoro ---------- */
type Phase = 'work' | 'short' | 'long';
const PHASE_KEY: Record<Phase, string> = { work: 'pl.phase_work', short: 'pl.phase_short', long: 'pl.phase_long' };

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
        document.title = running ? `${two(sd.m)}:${two(sd.s)} · ${t(PHASE_KEY[phase])}` : 'AZU Science';
        return () => { document.title = 'AZU Science'; };
    }, [left, running, phase]);

    const start = () => { endRef.current = Date.now() + left; setRunning(true); if (phase === 'work') raceStart(left / 1000); };
    const pause = () => { raceStop(); setLeft(Math.max(0, endRef.current - Date.now())); setRunning(false); };
    const reset = () => { raceStop(); setRunning(false); setPhase('work'); setRound(1); setDone(0); setLeft(w * 60000); };
    const apply = (set: (n: number) => void, v: number, p: Phase) => { const n = Math.min(120, Math.max(1, Math.round(v) || 1)); set(n); if (!running && phase === p) setLeft(n * 60000); };
    const sd = split(left);
    const total = dur(phase);
    const pct = Math.max(0, Math.min(100, ((total - left) / total) * 100));

    return <>
        <h3 className="azu-pl-h">{t('pl.pomo_h')}</h3>
        <div className={'azu-pl-pomo is-' + phase} dir="auto">
            <div className="azu-pl-phase">{t(PHASE_KEY[phase])} · {t('pl.round', { n: round })}</div>
            <div className="azu-pl-clock" dir="ltr" role="timer" aria-live="off">{two(sd.m)}:{two(sd.s)}</div>
            <div className="azu-pl-bar" aria-hidden="true"><i style={{ width: pct + '%' }} /></div>
            <div className="azu-pl-ctl">
                {running ? <button type="button" className="azu-pl-btn" onClick={pause}>{t('pl.pause')}</button> : <button type="button" className="azu-pl-btn" onClick={start}>{left < total ? t('pl.resume') : t('pl.start')}</button>}
                <button type="button" className="azu-pl-btn is-ghost" onClick={reset}>{t('pl.reset')}</button>
            </div>
            <p className="azu-pt-note">{t('pl.done_rounds', { n: done })}</p>
        </div>
        <div className="azu-pl-cfg" dir="auto">
            <label>{t('pl.cfg_work')} <input type="number" min={1} max={120} value={w} onChange={(e) => apply(setW, Number(e.target.value), 'work')} /></label>
            <label>{t('pl.cfg_short')} <input type="number" min={1} max={120} value={s} onChange={(e) => apply(setS, Number(e.target.value), 'short')} /></label>
            <label>{t('pl.cfg_long')} <input type="number" min={1} max={120} value={l} onChange={(e) => apply(setL, Number(e.target.value), 'long')} /></label>
        </div>
        <p className="azu-pt-note" dir="auto">{t('pl.pomo_note')}</p>
    </>;
}

export function PlannerPage() {
    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: t('crumb.home'), to: '/' }, { label: t('nav.tools'), to: '/tools' }, { label: t('pl.crumb') }]} />
        <div className="azu-kicker">{t('pl.kicker')}</div>
        <h1 className="azu-title">{t('pl.title')}</h1>
        <p className="azu-lead">{t('pl.lead')}</p>
        {/* تصدير الخطة: نسخة للطباعة أو PDF من المتصفح، من غير أي مكتبة. */}
        <div className="azu-planner-export">
            <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => window.print()}>
                {pickLang('Export my plan (print or PDF)', 'صدّر خطتي (طباعة أو PDF)')}
            </button>
        </div>
        <ExamsAndPlan />
        <Pomodoro />
        <StudyRace />
    </section>;
}
