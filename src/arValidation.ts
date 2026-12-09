/* Arabic validation messages instead of the browser's English defaults. */
document.addEventListener('invalid', (e) => {
    const t = e.target as HTMLInputElement;
    const v = t.validity;
    let m = 'Check this field.';
    if (v.valueMissing) m = 'Fill in this field.';
    else if (v.typeMismatch) m = t.type === 'email' ? 'Type a valid email address.' : 'That value is not valid.';
    else if (v.tooShort) m = `It must be at least ${t.minLength} characters.`;
    else if (v.patternMismatch) m = 'The format is not valid.';
    else if (v.rangeUnderflow || v.rangeOverflow || v.badInput) m = 'Type a whole number within the allowed range.';
    t.setCustomValidity(m);
}, true);
document.addEventListener('input', (e) => { (e.target as HTMLInputElement).setCustomValidity?.(''); }, true);
