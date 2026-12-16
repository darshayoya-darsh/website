/* فحص كلمة السر المسربة — Pwned Passwords بـ k-anonymity.
   اللي بيطلع من المتصفح هو أول 5 حروف من SHA-1 بس: لا كلمة السر ولا الهاش كامل.
   مجاني، من غير أي مفتاح أو حساب. لو الشبكة وقعت أو الخدمة بطيئة، النتيجة 0 (سماح):
   الـWorker بيعيد نفس الفحص على السيرفر قبل ما الطلب يوصل لـSupabase،
   وتسجيل الدخول مينفعش يتعطّل عشان موقع تالت مش راد. */

const ENDPOINT = 'https://api.pwnedpasswords.com/range/';

async function sha1Hex(text: string): Promise<string | null> {
    try {
        const buf = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(text));
        return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
    } catch { return null; }
}

/* عدد مرات ظهور كلمة السر في التسريبات المعروفة. 0 = مش ظاهرة (أو الفحص مش متاح). */
export async function pwnedCount(password: string): Promise<number> {
    if (!password || password.length < 6) return 0;
    const hex = await sha1Hex(password);
    if (!hex) return 0;
    try {
        const ctl = new AbortController();
        const timer = setTimeout(() => ctl.abort(), 4000);
        const r = await fetch(ENDPOINT + hex.slice(0, 5), { signal: ctl.signal, headers: { 'Add-Padding': 'true' } });
        clearTimeout(timer);
        if (!r.ok) return 0;
        const suffix = hex.slice(5);
        const text = await r.text();
        for (const line of text.split('\n')) {
            const i = line.indexOf(':');
            if (i > 0 && line.slice(0, i).trim().toUpperCase() === suffix) return Number(line.slice(i + 1)) || 1;
        }
        return 0;
    } catch { return 0; }
}
