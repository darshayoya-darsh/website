import React from 'react';
import { applyLang, readLang, useLang, type Lang } from './i18n';
import { saveAccountLang } from './langStore';

/* Sits beside Light / Mid / Dark and uses the same shape and weight. */
const LABELS: Record<Lang, string> = { en: 'EN', ar: 'ع' };
const TITLES: Record<Lang, string> = { en: 'English', ar: 'العربية' };

export function LangSwitch() {
    const lang = useLang();
    const pick = (next: Lang) => {
        applyLang(next);
        void saveAccountLang(next);
    };
    return <div className="azu-themes azu-langs" role="group" aria-label={lang === 'ar' ? 'اللغة' : 'Language'}>
        {(['en', 'ar'] as Lang[]).map((l) => (
            <button key={l} type="button" aria-pressed={lang === l}
                className={`azu-theme-btn${lang === l ? ' is-on' : ''}`}
                title={TITLES[l]} lang={l}
                onClick={() => pick(l)}>{LABELS[l]}</button>
        ))}
    </div>;
}
