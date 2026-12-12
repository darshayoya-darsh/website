/* فحص تقوية إرسال إشعارات الموبايل (2026-12-09)
   بيغطي: تصنيف 2xx / 404-410 / فشل مؤقت، إعادة المحاولة، وتسجيل الفشل في error_logs.
   التشغيل: node --test tests/push.test.mjs */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pushTick } from '../worker/src/push.js';

const ENV = { SUPA_URL: 'https://db.test', SUPA_KEY: 'k', PUSH_SECRET: 's', VAPID_PRIVATE: 'p', VAPID_PUBLIC: 'u' };

function makeFetch(handlers) {
    const calls = [];
    const fetchImpl = async (url, opts = {}) => {
        const name = String(url).split('/rpc/')[1];
        const body = opts.body ? JSON.parse(opts.body) : null;
        calls.push({ name, body });
        const h = handlers[name];
        if (!h) return { ok: true, status: 200, text: async () => '' };
        const r = h(calls.filter((c) => c.name === name).length);
        if (r && r.throw) throw new Error('rpc down');
        if (r && r.http) return { ok: false, status: r.http, text: async () => '' };
        return { ok: true, status: 200, text: async () => JSON.stringify(r) };
    };
    return { fetchImpl, calls };
}

test('٢٠١ يتحسب نجاح، و410 اشتراك ميت، و500 فشل مؤقت', async () => {
    const { fetchImpl, calls } = makeFetch({
        push_pending: () => [{ id: 7, title: 'عنوان', body: 'نص', link: null }],
        push_targets: () => [{ sub_id: 1 }, { sub_id: 2 }, { sub_id: 3 }],
        push_done: () => undefined,
    });
    const statuses = { 1: 201, 2: 410, 3: 500 };
    const out = await pushTick(ENV, { fetch: fetchImpl, send: async (_e, sub) => statuses[sub.sub_id] });
    assert.equal(out.pending, 1);
    assert.equal(out.sent, 1);
    assert.equal(out.gone, 1);
    assert.equal(out.dead, 1);
    const done = calls.filter((c) => c.name === 'push_done').at(-1).body;
    assert.deepEqual(done.p_ok, [1]);
    assert.deepEqual(done.p_gone, [2]);
    assert.deepEqual(done.p_dead, [3]);
});

test('كل المحاولات فشلت → p_ok فاضي (الإشعار يفضل مستني مش يتقفل)', async () => {
    const { fetchImpl, calls } = makeFetch({
        push_pending: () => [{ id: 9, title: 'ت', body: '', link: null }],
        push_targets: () => [{ sub_id: 4 }],
        push_done: () => undefined,
    });
    const out = await pushTick(ENV, { fetch: fetchImpl, send: async () => 503 });
    assert.equal(out.sent, 0);
    assert.equal(out.dead, 1);
    const done = calls.filter((c) => c.name === 'push_done').at(-1).body;
    assert.deepEqual(done.p_ok, []);
    assert.deepEqual(done.p_dead, [4]);
    assert.deepEqual(done.p_gone, []);
});

test('إرسال بيرمي استثناء يتحسب فشل مؤقت ومش بيوقف باقي الاشتراكات', async () => {
    const { fetchImpl, calls } = makeFetch({
        push_pending: () => [{ id: 11, title: 'ت', body: '', link: null }],
        push_targets: () => [{ sub_id: 5 }, { sub_id: 6 }],
        push_done: () => undefined,
    });
    const out = await pushTick(ENV, {
        fetch: fetchImpl,
        send: async (_e, sub) => { if (sub.sub_id === 5) throw new Error('tls'); return 200; },
    });
    assert.equal(out.sent, 1);
    assert.equal(out.dead, 1);
    const done = calls.filter((c) => c.name === 'push_done').at(-1).body;
    assert.deepEqual(done.p_ok, [6]);
    assert.deepEqual(done.p_dead, [5]);
});

test('فشل push_pending بيتسجل في error_logs ومش بيرمي', async () => {
    const { fetchImpl, calls } = makeFetch({
        push_pending: () => ({ http: 400 }),
        error_log_add: () => undefined,
    });
    const out = await pushTick(ENV, { fetch: fetchImpl, send: async () => 200 });
    assert.match(out.error, /push_pending/);
    const logged = calls.find((c) => c.name === 'error_log_add');
    assert.ok(logged, 'error_log_add لازم يتنادى');
    assert.equal(logged.body.p_route, '/push-tick');
    assert.match(logged.body.p_msg, /push_pending: 400/);
});

test('إشعار بيفشل في push_targets بيسجل ومش بيمنع اللي بعده', async () => {
    const { fetchImpl, calls } = makeFetch({
        push_pending: () => [{ id: 1, title: 'أ', body: '', link: null }, { id: 2, title: 'ب', body: '', link: null }],
        push_targets: (n) => (n === 1 ? { http: 500 } : [{ sub_id: 8 }]),
        push_done: () => undefined,
        error_log_add: () => undefined,
    });
    const out = await pushTick(ENV, { fetch: fetchImpl, send: async () => 200 });
    assert.equal(out.pending, 2);
    assert.equal(out.failed, 1);
    assert.equal(out.sent, 1);
    const done = calls.filter((c) => c.name === 'push_done');
    assert.equal(done.length, 1);
    assert.equal(done[0].body.p_notification_id, 2);
    assert.equal(calls.filter((c) => c.name === 'error_log_add').length, 1);
});

test('من غير أسرار الإرسال بيتخطى من غير أي نداء', async () => {
    const { fetchImpl, calls } = makeFetch({});
    const out = await pushTick({ SUPA_URL: 'x', SUPA_KEY: 'k' }, { fetch: fetchImpl });
    assert.equal(out.skipped, 'not-configured');
    assert.equal(calls.length, 0);
});
