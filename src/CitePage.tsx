import React from 'react';
import { t, useLang } from './i18n';
import { pickLang } from './labels';
import { Crumb } from './ui';

/* مولّد الاقتباسات: APA 7 و IEEE من نفس البيانات، مع زرار نسخ. */
export function CitePage() {
    useLang();
    const [authors, setAuthors] = React.useState('');
    const [year, setYear] = React.useState(String(new Date().getFullYear()));
    const [title, setTitle] = React.useState('');
    const [source, setSource] = React.useState('');
    const [url, setUrl] = React.useState('');
    const [style, setStyle] = React.useState<'apa' | 'ieee'>('apa');
    const [copied, setCopied] = React.useState(false);
    /* APA: Last, F. M., & Last, F. M. (Year). Title. Source. URL
       IEEE: F. M. Last, "Title," Source, Year. */
    const names = authors.split(/[;\n]/).map((x) => x.trim()).filter(Boolean).map((x) => {
        const parts = x.split(/\s+/);
        const last = parts.length > 1 ? parts[parts.length - 1] : parts[0];
        const initials = parts.slice(0, -1).map((p) => p[0] ? p[0].toUpperCase() + '.' : '').join(' ');
        return { last, initials, full: parts };
    });
    const apaNames = names.map((n) => `${n.last}, ${n.initials}`).join(', & ');
    const ieeeNames = names.map((n) => `${n.initials} ${n.last}`).join(', ');
    const out = style === 'apa'
        ? [apaNames ? `${apaNames} ` : '', `(${year}). `, title ? `${title}. ` : '', source ? `${source}. ` : '', url].join('').trim()
        : [ieeeNames ? `${ieeeNames}, ` : '', title ? `"${title}," ` : '', source ? `${source}, ` : '', year ? `${year}` : '', url ? `, ${url}` : ''].join('').trim();
    const copy = () => { void navigator.clipboard?.writeText(out); setCopied(true); window.setTimeout(() => setCopied(false), 2000); };
    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: t('crumb.home'), to: '/' }, { label: t('nav.tools'), to: '/tools' }, { label: pickLang('Citation generator', 'مولّد الاقتباسات') }]} />
        <h1 className="azu-title">{pickLang('Citation generator', 'مولّد الاقتباسات')}</h1>
        <p className="azu-lead">{pickLang('Write the details once and get the citation in APA 7 or IEEE.', 'اكتب البيانات مرة واحدة وطلع الاقتباس بصيغة APA 7 أو IEEE.')}</p>
        <div className="azu-admin-card" dir="auto">
            <label className="azu-field">{pickLang('Authors (one per line: First Last)', 'المؤلفون (كل واحد في سطر: الاسم الأول ثم الأخير)')}
                <textarea className="azu-input" rows={3} value={authors} onChange={(e) => setAuthors(e.target.value)} placeholder={'Ahmed Mohamed\nSara Ali'} />
            </label>
            <div className="azu-admin-grid">
                <label className="azu-field">{pickLang('Year', 'السنة')}<input className="azu-input" value={year} onChange={(e) => setYear(e.target.value.replace(/\D/g, '').slice(0, 4))} /></label>
                <label className="azu-field">{pickLang('Title', 'العنوان')}<input className="azu-input" value={title} onChange={(e) => setTitle(e.target.value)} /></label>
            </div>
            <div className="azu-admin-grid">
                <label className="azu-field">{pickLang('Source (journal, book, site)', 'المصدر (مجلة، كتاب، موقع)')}<input className="azu-input" value={source} onChange={(e) => setSource(e.target.value)} /></label>
                <label className="azu-field">{pickLang('Link (optional)', 'الرابط (اختياري)')}<input className="azu-input" dir="ltr" value={url} onChange={(e) => setUrl(e.target.value)} /></label>
            </div>
            <div className="azu-course-latest-row">
                <button type="button" className={`azu-btn ${style === 'apa' ? 'azu-btn-primary' : 'azu-btn-outline'}`} onClick={() => setStyle('apa')}>APA 7</button>
                <button type="button" className={`azu-btn ${style === 'ieee' ? 'azu-btn-primary' : 'azu-btn-outline'}`} onClick={() => setStyle('ieee')}>IEEE</button>
            </div>
        </div>
        <div className="azu-admin-card">
            <h3 className="azu-admin-h">{pickLang('The citation', 'الاقتباس')}</h3>
            <p className="azu-cite-out" dir="ltr">{out || pickLang('Fill the fields above.', 'املا الحقول فوق.')}</p>
            <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={!out} onClick={copy}>{copied ? pickLang('Copied', 'اتنسخ') : pickLang('Copy', 'انسخ')}</button>
        </div>
    </section>;
}
