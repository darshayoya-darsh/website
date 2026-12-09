/* One place that decides what an error is allowed to say on screen.
   A student never sees a JavaScript engine message, a field name or "undefined". */
const TECH = /undefined|null|NaN|is not a function|is not defined|Cannot read|Cannot set|TypeError|ReferenceError|\[object|violates|constraint|row-level|policy|PGRST|JWT|JSON|fetch/i;
export function humanErr(e: unknown, fallback = 'Something went wrong. Try again.'): string {
    const m = e instanceof Error ? e.message : (typeof e === 'string' ? e : '');
    if (!m) return fallback;
    if (TECH.test(m)) return fallback;
    return m.length <= 160 ? m : fallback;
}
