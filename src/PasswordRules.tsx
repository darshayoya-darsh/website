import React from 'react';
import { useLang } from './i18n';
import { pickLang } from './labels';
import { ACC_AR } from './ar3';

/* Password rules checked before any request leaves the page. The project's server
   minimum is 6 characters with no required character classes, so these are ours:
   8+ characters, at least one letter and at least one number. */
export const PW_MIN = 8;
const pwRules = (pw: string) => [
    { ok: pw.length >= PW_MIN, en: `At least ${PW_MIN} characters`, ar: `${PW_MIN} حروف على الأقل` },
    { ok: /[A-Za-z\u0600-\u06FF]/.test(pw), en: 'At least one letter', ar: 'حرف واحد على الأقل' },
    { ok: /[0-9]/.test(pw), en: 'At least one number', ar: 'رقم واحد على الأقل' },
];
export const pwOk = (pw: string) => pwRules(pw).every((r) => r.ok);

export function PasswordMeter({ pw }: { pw: string }) {
    useLang();
    const rules = pwRules(pw);
    const score = rules.filter((r) => r.ok).length;
    const level = score <= 1 ? 'weak' : score === 2 ? 'mid' : 'strong';
    const label = level === 'weak' ? pickLang('Weak', ACC_AR.pwWeak) : level === 'mid' ? pickLang('Medium', ACC_AR.pwMid) : pickLang('Strong', ACC_AR.pwStrong);
    return <div className={`azu-pw-meter is-${level}`}>
        <div className="azu-pw-bar" role="presentation"><i /><i /><i /></div>
        <div className="azu-pw-head">
            <span>{pickLang('Password strength', ACC_AR.pwStrength)}: <b>{label}</b></span>
            <span className="azu-pw-count">{score}/3</span>
        </div>
        <ul className="azu-pw-rules">
            {rules.map((r, i) => <li key={i} className={r.ok ? 'is-ok' : ''}>{pickLang(r.en, r.ar)}</li>)}
        </ul>
    </div>;
}
