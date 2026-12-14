import React from 'react';
import { Link } from '@app/router';
import { pickLang } from './labels';
import { readLang } from './i18n';
import { PRIVACY_AR, PRIVACY_EN, TERMS_AR, TERMS_EN, LegalDoc } from './legalData';

/* الصفحتان بتعرضوا محتوى src/legalData.ts زي ما هو، عربي وإنجليزي.
   النص العربي هو نص مصطفى بالحرف، والإنجليزي ترجمة بنفس الترتيب والمعنى. */

function LegalPage({ doc }: { doc: LegalDoc }) {
    return <section className="azu-section azu-flow azu-legal" dir="auto">
        <div className="azu-kicker">{pickLang('LEGAL', 'قانوني')}</div>
        <h1 className="azu-title">{doc.title}</h1>
        <p className="azu-legal-sub">{doc.sub}</p>
        <p className="azu-legal-updated">{doc.date}</p>
        {doc.sections.map((s) => <div key={s.h} className="azu-legal-block">
            <h2 className="azu-legal-h">{s.h}</h2>
            {s.parts.map((p, i) => p.k === 'ul'
                ? <ul key={i} className="azu-legal-list">{p.items.map((it) => <li key={it} className="azu-legal-item">{it}</li>)}</ul>
                : p.k === 'h3'
                    ? <h3 key={i} className="azu-legal-h3">{p.t}</h3>
                    : <p key={i} className="azu-legal-p">{p.t}</p>)}
        </div>)}
        <div className="azu-legal-foot">
            {doc.foot.map((f, i) => <p key={i} className={i === 0 ? 'azu-legal-brand' : 'azu-legal-tag'}>{f}</p>)}
        </div>
        <p className="azu-legal-p"><Link to="/contact">{pickLang('Something unclear? Write to us from the Contact page.', 'في حاجة مش واضحة؟ كلّمنا من صفحة «تواصل معنا».')}</Link></p>
    </section>;
}

export function PrivacyPage() {
    return <LegalPage doc={readLang() === 'en' ? PRIVACY_EN : PRIVACY_AR} />;
}

export function TermsPage() {
    return <LegalPage doc={readLang() === 'en' ? TERMS_EN : TERMS_AR} />;
}
