/* Arabic validation messages instead of the browser's English defaults. */
document.addEventListener('invalid', (e) => {
    const t = e.target as HTMLInputElement;
    const v = t.validity;
    let m = 'راجع هذا الحقل.';
    if (v.valueMissing) m = 'املأ هذا الحقل.';
    else if (v.typeMismatch) m = t.type === 'email' ? 'اكتب بريدًا إلكترونيًا صحيحًا.' : 'القيمة غير صحيحة.';
    else if (v.tooShort) m = `لازم ${t.minLength} أحرف على الأقل.`;
    else if (v.patternMismatch) m = 'الصيغة غير صحيحة.';
    else if (v.rangeUnderflow || v.rangeOverflow || v.badInput) m = 'اكتب رقمًا صحيحًا في النطاق المسموح.';
    t.setCustomValidity(m);
}, true);
document.addEventListener('input', (e) => { (e.target as HTMLInputElement).setCustomValidity?.(''); }, true);
