import React from 'react';
import { applyTheme, readTheme, type ThemeMode } from './theme';
import { t, useLang } from './i18n';

/* Always visible in the header on every page. Two short buttons (Light, Dark), same
   shape as the other header controls, no icons. The middle mode was removed on 30 Dec. */
export function ThemeSwitch() {
    const [mode, setMode] = React.useState<ThemeMode>(() => readTheme());
    useLang();
    React.useEffect(() => { applyTheme(mode); }, [mode]);
    return <div className="azu-themes azu-theme-switch" role="group" aria-label={t('theme.group')}>
        {(['old', 'new'] as ThemeMode[]).map((m) => (
            <button key={m} type="button" aria-pressed={mode === m}
                className={`azu-theme-btn${mode === m ? ' is-on' : ''}`}
                title={`${t('theme.group')}: ${t('theme.' + m)}`}
                onClick={() => setMode(m)}><i className="azu-theme-dot" aria-hidden="true" /><span className="azu-theme-lbl">{t('theme.' + m)}</span></button>
        ))}
    </div>;
}
