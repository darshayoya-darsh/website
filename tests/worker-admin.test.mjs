/* فحص مسارات الأدمن في الـWorker بدون أي اتصال حقيقي: fetch مزيّف بالكامل.
   1) logError لازم يبعت هيدر x-azu-rl، وإلا error_log_add بيرفض والخطأ مش بيتسجل.
   2) فحص نوع الملف لازم يرفض الأسماء الموروثة زي toString. */
const calls = [];
let mode = 'throw-files';

globalThis.fetch = async (url, opt = {}) => {
    const u = String(url);
    calls.push({ u, headers: opt.headers || {} });
    if (u.includes('/auth/v1/user')) return { ok: true, status: 200, json: async () => ({ id: 'u1' }) };
    if (u.includes('/rpc/rate_hit')) return { ok: true, status: 200, json: async () => false };
    if (u.includes('/rest/v1/resource_categories')) return { ok: true, status: 200, json: async () => [{ id: 'exam', ar: 'امتحان' }] };
    if (u.includes('/rpc/can_manage_cat')) return { ok: true, status: 200, json: async () => true };
    if (u.includes('/rpc/error_log_add')) return { ok: true, status: 201, json: async () => ({}) };
    if (u.includes('/rest/v1/files')) {
        if (mode === 'throw-files') throw new Error('boom');
        return { ok: true, status: 200, json: async () => [] };
    }
    throw new Error('unexpected fetch ' + u);
};

const { default: worker } = await import(process.env.WORKER_BUNDLE || '../worker/src/index.js');

const env = { SUPA_URL: 'https://supa.test', SUPA_KEY: 'k', RL_SECRET: 'sekrit', B2_BUCKET_ID: 'b', B2_BUCKET_NAME: 'bucket' };
const ctx = { waitUntil() {} };

let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL: ' + m); } };

/* 1) خطأ في مسار أدمن: الرد 500، والسجل بيتبعت بالهيدر الصح */
{
    calls.length = 0; mode = 'throw-files';
    const req = new Request('https://w/file-url?id=1', { headers: { Authorization: 'Bearer tok' } });
    const res = await worker.fetch(req, env, ctx);
    const log = calls.find((c) => c.u.includes('/rpc/error_log_add'));
    ok(res.status === 500, 'خطأ غير متوقع بيرجّع 500');
    ok(!!log, 'logError بينادي error_log_add');
    ok(log && log.headers['x-azu-rl'] === 'sekrit', 'logError بيبعت هيدر x-azu-rl');
}

/* 2) نوع ملف موروث (toString) لازم يترفض قبل أي كتابة */
{
    calls.length = 0; mode = 'empty';
    const fd = new FormData();
    fd.set('faculty', 'boys-cairo'); fd.set('department', 'physics-math'); fd.set('year', '1');
    fd.set('course_code', 'phys101'); fd.set('title', 'test'); fd.set('kind', 'toString'); fd.set('category', 'basic');
    fd.set('file', new File([new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d])], 'a.pdf', { type: 'application/pdf' }));
    const req = new Request('https://w/upload', { method: 'POST', headers: { Authorization: 'Bearer tok' }, body: fd });
    const res = await worker.fetch(req, env, ctx);
    const body = await res.json();
    ok(res.status === 400, 'kind=toString بيترفض بـ400 (جاي ' + res.status + ')');
    ok(!calls.some((c) => c.u.includes('/rest/v1/files')), 'مفيش أي كتابة على الداتابيز في الحالة دي');
    ok(String(body.error || '').includes('أكمل'), 'رسالة الخطأ عربية ومفهومة');
}

/* 3) نوع حقيقي (exam) بيكمّل عادي — الفحص مش رافض كل حاجة */
{
    calls.length = 0; mode = 'empty';
    const fd = new FormData();
    fd.set('faculty', 'boys-cairo'); fd.set('department', 'physics-math'); fd.set('year', '1');
    fd.set('course_code', 'phys101'); fd.set('title', 'test'); fd.set('kind', 'exam'); fd.set('category', 'basic');
    fd.set('file', new File([new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d])], 'a.pdf', { type: 'application/pdf' }));
    const req = new Request('https://w/upload', { method: 'POST', headers: { Authorization: 'Bearer tok' }, body: fd });
    const res = await worker.fetch(req, env, ctx);
    ok(res.status !== 400, 'kind=exam مش بيترفض (' + res.status + ')');
}

console.log(`${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
