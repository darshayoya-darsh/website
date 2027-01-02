import React from 'react';
import { useLang } from './i18n';
import { pickLang } from './labels';
import { listSearchMisses, weeklyMissReport, type SearchMissRow } from './admin';
import { plural } from './plural';

/* تاب «بحث بلا نتيجة» — مفصول من AdminPage.tsx (تفكيك تدريجي، نفس السلوك بالحرف). */
export function SearchMissAdmin() {
    useLang();
    const L = pickLang;
    const [rows, setRows] = React.useState<SearchMissRow[] | null>(null);
    const [err, setErr] = React.useState('');
    const [weekly, setWeekly] = React.useState<{ week_start: string; total: number; top: { term: string; n: number }[] } | null>(null);
    React.useEffect(() => { void weeklyMissReport().then(setWeekly); }, []);
    React.useEffect(() => { listSearchMisses().then(setRows).catch(() => setErr(L('The report could not be loaded.', 'مش قادر أحمّل التقرير.'))); }, []);
    if (err) return <p className="azu-admin-err" role="alert">{err}</p>;
    if (!rows) return <p className="azu-admin-note">{L('Loading…', 'بيحمّل…')}</p>;
    const groups = new Map<string, { term: string; n: number; last: string; langs: Set<string> }>();
    for (const r of rows) {
        const g = groups.get(r.term) || { term: r.term, n: 0, last: r.created_at, langs: new Set<string>() };
        g.n += 1;
        if (r.lang) g.langs.add(r.lang);
        if (r.created_at > g.last) g.last = r.created_at;
        groups.set(r.term, g);
    }
    const top = [...groups.values()].sort((a, b) => b.n - a.n).slice(0, 50);
    return <div className="azu-admin-card">
        <h3 className="azu-admin-h">{L('Searches with no result', 'بحث بلا نتيجة')}</h3>
        {/* بند ٥: نفس قواعد الجمع المركزية بدل نص مكتوب بالإيد. */}
        <p className="azu-admin-note">
            {plural(rows.length, { one: '{n} search with no result', other: '{n} searches with no result' }, { one: 'بحث واحد بلا نتيجة', two: 'بحثين بلا نتيجة', few: '{n} عمليات بحث بلا نتيجة', many: '{n} بحث بلا نتيجة' })}
            {' · '}
            {plural(groups.size, { one: '{n} different word', other: '{n} different words' }, { one: 'كلمة واحدة مختلفة', two: 'كلمتين مختلفتين', few: '{n} كلمات مختلفة', many: '{n} كلمة مختلفة' })}
        </p>
        {weekly && <p className="azu-admin-row-meta" dir="auto">{L(`Weekly report (from ${weekly.week_start}): ${weekly.total} misses.`, `التقرير الأسبوعي (من ${weekly.week_start}): ${weekly.total} بحث بلا نتيجة.`)}{weekly.top.length ? ' · ' + weekly.top.slice(0, 5).map((t) => `${t.term} (${t.n})`).join(' · ') : ''}</p>}
        {top.length === 0 && <p className="azu-admin-note">{L('Nothing yet. A word is recorded when a student searches and gets no result.', 'لسه مفيش. الكلمة بتتسجل لما الطالب يدوّر ومالقاش نتيجة.')}</p>}
        <div className="azu-admin-bars">
            {top.map((g) => {
                const pct = top[0] ? Math.round((g.n / top[0].n) * 100) : 0;
                return <div className="azu-admin-bar-row" key={g.term}>
                    <span className="azu-admin-bar-label" dir="auto">{g.term}</span>
                    <span className="azu-admin-bar-track"><span className="azu-admin-bar-fill" style={{ width: `${pct}%` }} /></span>
                    <b className="azu-admin-badge">{g.n}</b>
                </div>;
            })}
        </div>
    </div>;
}
