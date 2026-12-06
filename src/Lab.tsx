import React from 'react';
import { Crumb } from './ui';
import { SECTIONS, SOURCES } from './labData';
import { useSite, type LabSim } from './siteStore';
import { Mechanisms } from './Mechanisms';
import type { Chip } from './labData';

/* "المعمل": experiments grouped by specialty. Embeddable simulations run in one viewer
   (loaded from the owner's own server); everything else opens at its owner in a new tab. */

type Active = { title: string; src: string; kind: 'phet' | 'fendt' | 'ray'; open: string; ar: boolean };

const normAr = (s: string) => s.toLowerCase().replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');

function activeFor(c: Chip, lang: 'ar' | 'en'): Active | null {
    if (c.k === 'phet') {
        const l = c.ar === false ? 'en' : lang;
        const src = `https://phet.colorado.edu/sims/html/${c.id}/latest/${c.id}_${l}.html`;
        return { title: c.l, src, kind: 'phet', open: src, ar: c.ar !== false };
    }
    if (c.k === 'fendt') {
        const src = `https://www.walter-fendt.de/html5/phen/${c.f}`;
        return { title: c.l, src, kind: 'fendt', open: src, ar: false };
    }
    if (c.k === 'ray') {
        const src = 'https://phydemo.app/ray-optics/';
        return { title: 'Ray Optics Simulation', src, kind: 'ray', open: src, ar: false };
    }
    return null;
}

const CREDIT: Record<Active['kind'], React.ReactNode> = {
    phet: <>Simulation by <a href="https://phet.colorado.edu" target="_blank" rel="noopener noreferrer">PhET Interactive Simulations</a>, University of Colorado Boulder, licensed under <a href="https://creativecommons.org/licenses/by-nc/4.0/" target="_blank" rel="noopener noreferrer">CC BY-NC 4.0</a>. Free, non-commercial educational use.</>,
    fendt: <>Apps on Physics by <a href="https://www.walter-fendt.de/html5/phen/" target="_blank" rel="noopener noreferrer">Walter Fendt</a> (walter-fendt.de), shown from the author's own site. Free for non-commercial use.</>,
    ray: <>Ray Optics Simulation, <a href="https://phydemo.app/ray-optics/" target="_blank" rel="noopener noreferrer">phydemo.app/ray-optics</a>, Apache 2.0 license.</>,
};

/* A simulation added from the admin panel, in the same shape the page already renders. */
function toChip(s: LabSim): Chip {
    if (s.kind === 'phet') return { k: 'phet', id: s.sim_id || '', l: s.label };
    if (s.kind === 'fendt') return { k: 'fendt', f: s.sim_id || '', l: s.label };
    if (s.kind === 'ray') return { k: 'ray', l: s.label };
    return { k: 'link', l: s.label, u: s.url || '', s: s.source || '' };
}

function chipKey(c: Chip, i: number) { return `${c.k}-${'id' in c ? c.id : 'f' in c ? c.f : 'u' in c ? c.u : 'ray'}-${i}`; }

export function LabPage() {
    const [tab, setTab] = React.useState('physics');
    const [q, setQ] = React.useState('');
    const [lang, setLang] = React.useState<'ar' | 'en'>('ar');
    const [active, setActive] = React.useState<Active | null>(null);
    const viewerRef = React.useRef<HTMLDivElement>(null);
    const [subId, setSubId] = React.useState('');
    const sec = SECTIONS.find((s) => s.id === tab)!;
    const sub = sec.subs.find((x) => x.id === subId) || sec.subs[0];
    const nq = normAr(q.trim());
    const extra = useSite().lab;
    /* built-in rows, plus whatever the panel added to the same topic, plus panel-only topics */
    const all = React.useMemo(() => {
        const base = sec.subs.flatMap((x) => x.rows.map((r) => ({ t: r.t, chips: r.chips, subId: x.id })));
        const addFor = (sid: string, t: string) => extra.filter((s) => s.section_id === sec.id && s.sub_id === sid && s.topic === t).map(toChip);
        const merged = base.map((r) => ({ ...r, chips: [...r.chips, ...addFor(r.subId, r.t)] }));
        const fresh = new Map<string, { t: string; chips: Chip[]; subId: string }>();
        for (const s of extra) {
            if (s.section_id !== sec.id) continue;
            if (base.some((r) => r.subId === s.sub_id && r.t === s.topic)) continue;
            const k = `${s.sub_id}|${s.topic}`;
            const cur = fresh.get(k) || { t: s.topic, chips: [], subId: s.sub_id };
            cur.chips.push(toChip(s));
            fresh.set(k, cur);
        }
        return [...merged, ...Array.from(fresh.values())];
    }, [sec, extra]);
    const pool = nq ? all : all.filter((r) => r.subId === sub.id);
    const rows = pool.filter((r) => !nq || normAr(r.t).includes(nq) || r.chips.some((c) => normAr(c.l).includes(nq)));

    const play = (c: Chip) => {
        const a = activeFor(c, lang);
        if (!a) return;
        setActive(a);
        setTimeout(() => viewerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
    };
    const src = active && active.kind === 'phet' ? active.src.replace(/_(ar|en)\.html$/, `_${active.ar ? lang : 'en'}.html`) : active?.src;

    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: 'Home', to: '/' }, { label: 'Tools', to: '/tools' }, { label: 'Lab' }]} />
        <div className="azu-kicker">VIRTUAL LAB</div>
        <h1 className="azu-title">The Lab</h1>
        <p className="azu-lead" dir="auto">Free simulation experiments from different sources, collected in one place and grouped by specialty. Pick an experiment and run the simulation here in the page, or open the link on its own site. Most of the content is in English, and most PhET simulations also run in Arabic. A simulation helps you understand; it does not replace the real lab.</p>
        <div className="azu-lab-tabs" role="tablist" dir="auto">
            {SECTIONS.map((t) => <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className={`azu-admin-tab${tab === t.id ? ' is-on' : ''}`} onClick={() => { setTab(t.id); setSubId(''); setQ(''); }}>{t.ar}</button>)}
        </div>

        {sec.subs.length > 1 && <div className="azu-lab-tabs azu-lab-subs" role="tablist" dir="auto">
            {sec.subs.map((x) => <button key={x.id} type="button" role="tab" aria-selected={sub.id === x.id && !nq} className={`azu-admin-tab${sub.id === x.id && !nq ? ' is-on' : ''}`} onClick={() => { setSubId(x.id); setQ(''); }}>{x.ar}</button>)}
        </div>}

        <Mechanisms />
        {active && src && <div className="azu-admin-card" dir="auto" ref={viewerRef}>
            <div className="azu-lab-bar">
                <strong>{active.title}</strong>
                {active.kind === 'phet' && active.ar && <button type="button" className="azu-btn azu-btn-outline azu-lab-lang" onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}>{lang === 'ar' ? 'English' : 'Arabic'}</button>}
                <a className="azu-btn azu-btn-outline azu-lab-lang" href={src} target="_blank" rel="noopener noreferrer">Open full screen</a>
                <button type="button" className="azu-btn azu-btn-outline azu-lab-lang" onClick={() => setActive(null)}>Close</button>
            </div>
            <div className="azu-lab-frame">
                <iframe key={src} title={active.title} loading="lazy" allowFullScreen src={src} />
            </div>
            <p className="azu-admin-note" dir="ltr" style={{ textAlign: 'left', marginTop: 12 }}>{CREDIT[active.kind]}</p>
        </div>}

        <div dir="auto">
            <label className="azu-field">Search for an experiment
                <input className="azu-input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Example: pendulum, titration, Doppler" />
            </label>
            <p className="azu-admin-note">{rows.length} experiments in {nq ? sec.ar : sub.ar}. {!nq && sec.subs.length > 1 && <>Courses in the bylaw: {sub.courses}. </>} Run starts the simulation here; Open opens the original site in a new tab.</p>
        </div>
        <div className="azu-lab-list" dir="auto">
            {rows.length === 0 && <p className="azu-sched-empty">No experiment with that name.</p>}
            {rows.map((r) => <div key={r.t} className="azu-lab-row">
                <div className="azu-lab-rowt">{r.t}</div>
                <div className="azu-lab-chips">
                    {r.chips.map((c, i) => c.k === 'link'
                        ? <a key={chipKey(c, i)} className="azu-lab-chip is-link" href={c.u} target="_blank" rel="noopener noreferrer" title={`${c.s}`}>Open: <bdi dir="ltr">{c.l}</bdi></a>
                        : <button key={chipKey(c, i)} type="button" className={`azu-lab-chip${active?.title === (c.k === 'ray' ? 'Ray Optics Simulation' : c.l) ? ' is-on' : ''}`} onClick={() => play(c)}>Run: <bdi dir="ltr">{c.l}</bdi></button>)}
                </div>
            </div>)}
        </div>

        <div className="azu-admin-card" dir="auto">
            <h3 className="azu-admin-h">Experiments with no free simulation</h3>
            <p>{nq ? sec.missing : (sub.missing ? sub.missing : sec.missing)}</p>
            {!nq && sub.missing && <p className="azu-admin-note">{sec.missing}</p>}
        </div>
        <div className="azu-admin-card" dir="auto">
            <h3 className="azu-admin-h">Sources and licences</h3>
            <ul className="azu-ticks">
                {SOURCES.map((s) => <li key={s.key}>{s.url ? <a href={s.url} target="_blank" rel="noopener noreferrer">{s.name}</a> : s.name} · {s.license} · {s.mode}</li>)}
            </ul>
            <p className="azu-admin-note">Use here is free and educational, with no ads. Some sites block automated checks, so if a link does not open, try it from your browser or later.</p>
        </div>
    </section>;
}
