import React from 'react';
import { Link } from '@app/router';
import { AuthPage } from './AuthPage';
import { t } from './i18n';

export function Welcome() {
    return <>
        <section className="azu-section azu-flow azu-welcome" dir="auto">
            <div className="azu-kicker">{t('gate.welcome_kicker')}</div>
            <h1 className="azu-title">{t('gate.welcome_title')}</h1>
            <p className="azu-intro">{t('gate.welcome_text')}</p>
        </section>
        <AuthPage />
        <p className="azu-welcome-links" dir="auto"><Link to="/contact">{t('nav.contact')}</Link> · <Link to="/report">{t('nav.report')}</Link></p>
    </>;
}
