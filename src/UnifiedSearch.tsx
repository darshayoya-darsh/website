/* البحث الموحّد: نفس مربع بحث المعجم بيرجّع كمان مقررات ومنح وفرص وأدوات،
   مجموعة تحت المصطلحات. كل الأرقام والنصوص من الداتابيز أو من قوائم المنصة نفسها.
   النصوص اللي بتتعرّب (الكلية، المدينة، القسم، السنة، الترم) بتتنسّق وقت العرض
   مش وقت الجلب، عشان تبديل اللغة يظبط النتايج اللي على الشاشة كمان. */
import React from 'react';
import { Link } from '@app/router';
import { call } from './api';
import { t, useLang } from './i18n';
import { pickLang, cityLabel, yearLabel, termLabel } from './labels';
import { TOOLS } from './tools';
import { FACULTIES, DEPARTMENTS } from './data';

type Sub = { faculty?: string; dept?: string; year?: number; term?: number; text?: string };
type Hit = { key: string; title: string; titleAr?: string; sub?: Sub; to: string };

const facName = (id: string) => {
    const f = FACULTIES.find((x) => x.id === id);
    return f ? `${pickLang(f.en, f.ar)} — ${cityLabel(f.city)}` : id;
};

const deptName = (id: string) => {
    const d = DEPARTMENTS.find((x) => x.id === id);
    return d ? pickLang(d.en, d.ar) : id;
};

function subText(s: Sub): string {
    const out: string[] = [];
    if (s.faculty) out.push(facName(s.faculty));
    if (s.dept) out.push(deptName(s.dept));
    if (s.year) out.push(yearLabel(s.year));
    if (s.term) out.push(termLabel(s.term));
    if (s.text) out.push(s.text);
    return out.join(' · ');
}

const esc = (q: string) => encodeURIComponent(`*${q.replace(/[%_]/g, '')}*`);

async function rows(path: string): Promise<Record<string, unknown>[]> {
    try {
        const r = await call(path);
        if (!r.ok) return [];
        const d = await r.json();
        return Array.isArray(d) ? d : [];
    } catch { return []; }
}

export function UnifiedSearch({ q }: { q: string }) {
    useLang();
    const term = q.trim();
    const [state, setState] = React.useState<'idle' | 'load' | 'done'>('idle');
    const [groups, setGroups] = React.useState<{ key: string; hits: Hit[] }[]>([]);

    React.useEffect(() => {
        if (term.length < 3) { setState('idle'); setGroups([]); return; }
        let on = true;
        setState('load');
        const timer = setTimeout(() => {
            const pat = esc(term);
            Promise.all([
                rows(`/academic_courses?select=code,name,faculty,dept,year,term&or=(name.ilike.${pat},code.ilike.${pat})&order=year.asc&limit=6`),
                rows(`/scholarships?select=id,name,ar,country&or=(name.ilike.${pat},ar.ilike.${pat})&limit=5`),
                rows(`/opportunities?select=id,title,org,section&or=(title.ilike.${pat},org.ilike.${pat})&limit=5`),
            ]).then(([courses, sch, opps]) => {
                if (!on) return;
                const tools = TOOLS.filter((x) => `${x.title} ${x.titleAr} ${x.text} ${x.textAr}`.toLowerCase().includes(term.toLowerCase())).slice(0, 5);
                const out: { key: string; hits: Hit[] }[] = [];
                if (courses.length) out.push({
                    key: 'courses', hits: courses.map((c) => ({
                        key: `c${c.faculty}-${c.dept}-${c.year}-${c.term}-${c.code}`,
                        title: `${c.code ? `${c.code} ` : ''}${c.name}`,
                        sub: { faculty: String(c.faculty), dept: String(c.dept), year: Number(c.year), term: c.term ? Number(c.term) : undefined },
                        to: `/academic/${c.faculty}/basic/${c.dept}/year/${c.year}`,
                    })),
                });
                if (sch.length) out.push({
                    key: 'scholarships', hits: sch.map((s) => ({
                        key: `s${s.id}`,
                        title: String(s.name || ''), titleAr: s.ar ? String(s.ar) : undefined,
                        sub: s.country ? { text: String(s.country) } : undefined,
                        to: '/scholarships',
                    })),
                });
                if (opps.length) out.push({
                    key: 'opportunities', hits: opps.map((o) => ({
                        key: `o${o.id}`,
                        title: String(o.title || ''),
                        sub: o.org ? { text: String(o.org) } : undefined,
                        to: '/opportunities',
                    })),
                });
                if (tools.length) out.push({
                    key: 'tools', hits: tools.map((x) => ({
                        key: x.id, title: x.title, titleAr: x.titleAr, to: x.to,
                    })),
                });
                setGroups(out);
                setState('done');
            });
        }, 350);
        return () => { on = false; clearTimeout(timer); };
    }, [term]);

    if (term.length < 3) return null;
    const total = groups.reduce((n, g) => n + g.hits.length, 0);
    return <div className="azu-course-latest" dir="auto">
        <b>{t('uni.title')}{state === 'done' ? ` · ${t('uni.count', { n: total })}` : ''}</b>
        {state === 'load' && <p className="azu-admin-note" role="status">{t('gate.one_moment')}</p>}
        {state === 'done' && total === 0 && <p className="azu-admin-note">{t('uni.empty')}</p>}
        {state === 'done' && groups.map((g) => <div key={g.key} className="azu-course-latest-row" style={{ display: 'block' }}>
            <span className="azu-tag">{t(`uni.${g.key}`)}</span>
            {g.hits.map((h) => {
                const sub = h.sub ? subText(h.sub) : '';
                return <div key={h.key} className="azu-admin-row-meta">
                    <Link to={h.to}>{pickLang(h.title, h.titleAr)}</Link>
                    {sub && <div style={{ opacity: 0.75, fontSize: '0.9em' }}>{sub}</div>}
                </div>;
            })}
        </div>)}
    </div>;
}
