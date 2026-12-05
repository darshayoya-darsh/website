import React from 'react';
import { applyTheme, readTheme, THEME_LABELS, type ThemeMode } from './theme';

/* Always visible in the header on every page. Three short buttons, same shape as the
   other header controls, no icons. */
export function ThemeSwitch() {
    const [mode, setMode] = React.useState<ThemeMode>(() => readTheme());
    React.useEffect(() => { applyTheme(mode); }, [mode]);
    return <div className="azu-themes" role="group" aria-label="Colour mode">
        {(['old', 'mid', 'new'] as ThemeMode[]).map((m) => (
            <button key={m} type="button" aria-pressed={mode === m}
                className={`azu-theme-btn${mode === m ? ' is-on' : ''}`}
                title={`Colour mode: ${THEME_LABELS[m]}`}
                onClick={() => setMode(m)}>{THEME_LABELS[m]}</button>
        ))}
    </div>;
}
