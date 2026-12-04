/* مراقبة الموقع الحي + رجوع تلقائي محدود (بند 10 + المساعد الذاتي).
   القواعد: 3 إخفاقات متتالية قبل أي تصرف، مفيش رجوع غير لو فيه علامة آخر نسخة سليمة،
   ومفيش تصرف متكرر أكتر من مرة كل نص ساعة. كل خطوة بتتسجل في الكونسول. */

export const SITE_URL = 'https://darshayoya-darsh.github.io/website/';
export const LAST_GOOD_URL = 'https://raw.githubusercontent.com/darshayoya-darsh/website/main/docs/last-good.txt';
export const REPO = 'darshayoya-darsh/website';
export const STRIKES = 3;

const KEY_FAIL = 'health:fail';
const KEY_ACTED = 'health:acted';

export async function healthTick(env, deps = {}) {
    const fetchImpl = deps.fetch || fetch;
    const kv = env.AZU_CACHE;
    const log = deps.log || ((...a) => console.log('[health]', ...a));
    const out = { ok: false, fail: 0, acted: false, detail: '' };
    if (!kv) return { ...out, skipped: 'no-kv' };

    let ok = false;
    try {
        const r = await fetchImpl(SITE_URL + '?h=' + Date.now(), {
            headers: { 'cache-control': 'no-cache' }, signal: AbortSignal.timeout(9000),
        });
        const html = await r.text();
        ok = r.ok && html.length > 500 && /AZU Science/.test(html);
        out.detail = `status ${r.status}, ${html.length} bytes`;
    } catch (e) {
        out.detail = 'fetch failed: ' + String((e && e.message) || e).slice(0, 120);
    }

    if (ok) {
        const prev = Number((await kv.get(KEY_FAIL)) || 0);
        if (prev > 0) await kv.put(KEY_FAIL, '0');
        return { ...out, ok: true, fail: 0 };
    }

    const fail = Number((await kv.get(KEY_FAIL)) || 0) + 1;
    await kv.put(KEY_FAIL, String(fail));
    out.fail = fail;
    log('check failed', fail, out.detail);
    if (fail < STRIKES) return out;

    /* 3 إخفاقات متتالية: تنبيه + رجوع محدود */
    const lastActed = Number((await kv.get(KEY_ACTED)) || 0);
    if (Date.now() - lastActed < 30 * 60 * 1000) {
        log('already acted recently, skip');
        return { ...out, skipped: 'cooldown' };
    }

    const token = env.GH_TOKEN;
    if (!token) { log('no GH_TOKEN, cannot alert/rollback'); return { ...out, skipped: 'no-token' }; }

    const gh = (path, opt = {}) => fetchImpl('https://api.github.com' + path, {
        ...opt,
        headers: {
            Authorization: 'Bearer ' + token,
            Accept: 'application/vnd.github+json',
            'User-Agent': 'azu-health',
            ...(opt.headers || {}),
        },
        signal: AbortSignal.timeout(9000),
    });

    let lastGood = '';
    try {
        const r = await fetchImpl(LAST_GOOD_URL + '?h=' + Date.now(), { signal: AbortSignal.timeout(9000) });
        lastGood = (await r.text()).trim();
    } catch (e) { log('last-good read failed', String(e).slice(0, 80)); }

    const validSha = /^[0-9a-f]{7,40}$/.test(lastGood);
    let current = '';
    if (validSha) {
        try {
            const r = await gh(`/repos/${REPO}/git/ref/heads/gh-pages`);
            if (r.ok) current = (await r.json()).object?.sha || '';
        } catch (e) { log('ref read failed', String(e).slice(0, 80)); }
    }

    /* التنبيه */
    try {
        await gh(`/repos/${REPO}/issues`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                title: 'الموقع الحي وقع — رجوع تلقائي',
                body: `الفحص التلقائي فشل ${fail} مرات متتالية.\nآخر تفصيل: ${out.detail}\nالوقت: ${new Date().toISOString()}\n` +
                    (validSha ? `آخر نسخة سليمة: ${lastGood}\nالحالي: ${current || 'غير معروف'}` : 'مفيش علامة آخر نسخة سليمة، فمفيش رجوع.'),
            }),
        });
    } catch (e) { log('issue create failed', String(e).slice(0, 80)); }

    /* الرجوع */
    if (!validSha) { log('no valid last-good marker, no rollback'); return { ...out, acted: true, rolledBack: false }; }
    if (current === lastGood) { log('already on last good'); return { ...out, acted: true, rolledBack: false }; }

    try {
        const r = await gh(`/repos/${REPO}/git/refs/heads/gh-pages`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sha: lastGood, force: true }),
        });
        const rolledBack = r.ok;
        log('rollback', rolledBack ? 'ok' : 'failed ' + r.status, lastGood);
        await kv.put(KEY_ACTED, String(Date.now()));
        return { ...out, acted: true, rolledBack };
    } catch (e) {
        log('rollback failed', String(e).slice(0, 80));
        return { ...out, acted: true, rolledBack: false };
    }
}
