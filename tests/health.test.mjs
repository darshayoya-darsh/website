/* اختبار منطق المراقبة (تنبيه فقط، من غير رجوع) بدون أي اتصال حقيقي: fetch و KV مزيّفين. */
import { healthTick, SITE_URL, LAST_GOOD_URL } from '../worker/src/health.js';

const mkKv = () => { const m = new Map(); return { get: async (k) => m.get(k) ?? null, put: async (k, v) => { m.set(k, v); }, _m: m }; };
const mkFetch = (state) => async (url, opt = {}) => {
    const u = String(url);
    if (u.startsWith(SITE_URL)) {
        state.siteCalls++;
        if (!state.siteOk) throw new Error('site down');
        return { ok: true, status: 200, text: async () => '<html>AZU Science ' + 'x'.repeat(600) + '</html>' };
    }
    if (u.startsWith(LAST_GOOD_URL)) return { ok: true, text: async () => state.lastGood };
    if (u.includes('/git/ref/heads/gh-pages')) return { ok: true, json: async () => ({ object: { sha: state.current } }) };
    if (u.includes('/issues')) { state.issues.push(JSON.parse(opt.body)); return { ok: true, status: 201 }; }
    if (u.includes('/git/refs/heads/gh-pages')) { state.rollbacks.push(JSON.parse(opt.body)); return { ok: true, status: 200 }; }
    return { ok: false, status: 404, text: async () => '' };
};

let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; } else { fail++; console.log('FAIL: ' + m); } };

/* 1) الموقع شغال: مفيش أي تصرف */
{
    const kv = mkKv(), st = { siteOk: true, siteCalls: 0, lastGood: 'abc1234', current: 'def5678', issues: [], rollbacks: [] };
    const r = await healthTick({ AZU_CACHE: kv, GH_TOKEN: 'x' }, { fetch: mkFetch(st), log: () => {} });
    ok(r.ok === true && st.issues.length === 0 && st.rollbacks.length === 0, 'شغال: مفيش تصرف');
}
/* 2) إخفاقين: مفيش تصرف */
{
    const kv = mkKv(), st = { siteOk: false, siteCalls: 0, lastGood: 'abc1234', current: 'def5678', issues: [], rollbacks: [] };
    const d = { fetch: mkFetch(st), log: () => {} };
    const r1 = await healthTick({ AZU_CACHE: kv, GH_TOKEN: 'x' }, d);
    const r2 = await healthTick({ AZU_CACHE: kv, GH_TOKEN: 'x' }, d);
    ok(r1.fail === 1 && r2.fail === 2 && st.issues.length === 0 && st.rollbacks.length === 0, 'إخفاقين: مفيش تصرف');
}
/* 3) 3 إخفاقات: تنبيه بس، ومفيش أي رجوع من الـWorker */
{
    const kv = mkKv(), st = { siteOk: false, siteCalls: 0, lastGood: 'abc1234', current: 'def5678', issues: [], rollbacks: [] };
    const d = { fetch: mkFetch(st), log: () => {} };
    await healthTick({ AZU_CACHE: kv, GH_TOKEN: 'x' }, d);
    await healthTick({ AZU_CACHE: kv, GH_TOKEN: 'x' }, d);
    const r3 = await healthTick({ AZU_CACHE: kv, GH_TOKEN: 'x' }, d);
    ok(r3.fail === 3 && st.issues.length === 1 && st.rollbacks.length === 0 && r3.rolledBack === false, '3 إخفاقات: تنبيه من غير رجوع');
}
/* 4) بعد التنبيه: مفيش تنبيه متكرر (فترة تهدئة) */
{
    const kv = mkKv(), st = { siteOk: false, siteCalls: 0, lastGood: 'abc1234', current: 'def5678', issues: [], rollbacks: [] };
    const d = { fetch: mkFetch(st), log: () => {} };
    for (let i = 0; i < 3; i++) await healthTick({ AZU_CACHE: kv, GH_TOKEN: 'x' }, d);
    await healthTick({ AZU_CACHE: kv, GH_TOKEN: 'x' }, d);
    ok(st.rollbacks.length === 0 && st.issues.length === 1, 'فترة التهدئة: مفيش تكرار');
}
/* 5) مفيش علامة آخر نسخة سليمة: تنبيه بس من غير رجوع */
{
    const kv = mkKv(), st = { siteOk: false, siteCalls: 0, lastGood: 'مش موجود', current: 'def5678', issues: [], rollbacks: [] };
    const d = { fetch: mkFetch(st), log: () => {} };
    for (let i = 0; i < 3; i++) await healthTick({ AZU_CACHE: kv, GH_TOKEN: 'x' }, d);
    ok(st.issues.length === 1 && st.rollbacks.length === 0, 'بدون علامة: تنبيه بدون رجوع');
}
/* 6) مفيش توكن: مفيش أي تصرف */
{
    const kv = mkKv(), st = { siteOk: false, siteCalls: 0, lastGood: 'abc1234', current: 'def5678', issues: [], rollbacks: [] };
    const d = { fetch: mkFetch(st), log: () => {} };
    for (let i = 0; i < 4; i++) await healthTick({ AZU_CACHE: kv }, d);
    ok(st.issues.length === 0 && st.rollbacks.length === 0, 'بدون توكن: مفيش تصرف');
}
console.log(`health: ${pass} نجحت، ${fail} فشلت`);
process.exit(fail ? 1 : 0);
