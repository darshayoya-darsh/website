/* اختبار تلقائي لتابات لوحة الإشراف — بمتصفح حقيقي.
   الهدف: أي خطأ React أو حاجز خطأ أو طلب فاشل يوقف الرفع، بدل ما نكتشفه من مصطفى.

   التشغيل:
     node scripts/admin-tabs-smoke.mjs --lane test --session /tmp/sess-test-super.json --label "سوبر أدمن (تجريبي)"
   الخيارات:
     --lane live|test        المسار اللي بيتختبر
     --session <file>        ملف جلسة JSON (نفس شكل azu_auth_v1 / azu_test_auth_v1)
     --label <text>          اسم الحساب في التقرير
     --allow <codes>         أكواد HTTP مسموح بيها مفصولة بفاصلة (افتراضي: 401,403)
     --json                  طباعة ملخص JSON فقط

   أكواد الخروج:
     0 = نجح · 1 = فشل (خطأ/حاجز/طلب فاشل) · 2 = الجلسة مش أدمن (مفيش تابات إشراف)
*/
import fs from 'fs';

const args = process.argv.slice(2);
const opt = (name, def = '') => {
    const i = args.indexOf('--' + name);
    return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : def;
};
const LANE = opt('lane', 'test') === 'live' ? 'live' : 'test';
const SESSION_FILE = opt('session', '');
const LABEL = opt('label', LANE);
const ALLOW = new Set(opt('allow', '401,403').split(',').map((x) => x.trim()).filter(Boolean));
/* مسارات معروفة إنها بترجع خطأ وبيتعامل معاها في الكود (محتوى الموقع بيرجع للمخزّن المحلي).
   بتتسجل في التقرير كـ«متجاهَل» عشان تفضل ظاهرة، ومش بتوقف الرفع. */
const IGNORE = args.reduce((acc, a, i) => (a === '--ignore' && args[i + 1] ? acc.concat(args[i + 1]) : acc), []);
const ignored = (url) => IGNORE.some((p) => url.includes(p));
const JSON_ONLY = args.includes('--json');
const BASE = LANE === 'test'
    ? 'https://darshayoya-darsh.github.io/website/test/'
    : 'https://darshayoya-darsh.github.io/website/';
const LS_KEY = LANE === 'test' ? 'azu_test_auth_v1' : 'azu_auth_v1';
const OTHER_PAGE = LANE === 'test' ? '#/academic' : '#/academic';

/* جلسة منتهية مش «مفيش تابات»: كانت بتطلع كفشل غامض. بنقولها صريحة قبل ما نفتح متصفح. */
if (SESSION_FILE && fs.existsSync(SESSION_FILE)) {
    try {
        const raw = JSON.parse(fs.readFileSync(SESSION_FILE, 'utf8'));
        const p = JSON.parse(Buffer.from(String(raw.access_token).split('.')[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
        if (Number(p.exp) && Number(p.exp) * 1000 < Date.now()) {
            console.error(`✗ جلسة الاختبار منتهية (${SESSION_FILE}). جدّدها: node scripts/session-refresh.mjs ${SESSION_FILE}`);
            process.exit(4);
        }
    } catch { /* ملف غريب: نكمّل والمتصفح يقول */ }
}

const { default: puppeteer } = await import('puppeteer-core');
const sess = SESSION_FILE && fs.existsSync(SESSION_FILE) ? fs.readFileSync(SESSION_FILE, 'utf8') : '';

const failures = [];
const fail = (kind, detail) => failures.push({ kind, detail: String(detail).slice(0, 400) });

const browser = await puppeteer.launch({
    executablePath: '/usr/bin/google-chrome',
    headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
    defaultViewport: { width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
});
const page = await browser.newPage();
await page.setUserAgent('Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36');
if (sess) {
    await page.evaluateOnNewDocument((k, s) => {
        try { localStorage.setItem(k, s); localStorage.setItem('azu_has_account', '1'); } catch { /* ignore */ }
    }, LS_KEY, sess);
}

/* أي خطأ صفحة أو خطأ React في الكونسول = فشل. */
page.on('pageerror', (e) => fail('pageerror', e && e.message ? e.message : e));
page.on('console', (m) => {
    const t = m.text();
    if (m.type() === 'error' && /(Minified React error|invariant=\d+|Rendered more hooks|Rendered fewer hooks|Cannot read|is not a function)/i.test(t)) {
        fail('console', t);
    }
});
/* أي طلب فاشل = فشل (مع استثناء الأكواد المسموح بيها). */
const skipped = [];
page.on('response', (r) => {
    const st = r.status();
    if (st < 400 || ALLOW.has(String(st))) return;
    if (ignored(r.url())) { skipped.push(`${st} ${r.url().slice(0, 120)}`); return; }
    fail('http', `${st} ${r.url().slice(0, 200)}`);
});
page.on('requestfailed', (r) => {
    const err = r.failure() && r.failure().errorText;
    if (err && err !== 'net::ERR_ABORTED') fail('requestfailed', `${err} ${r.url().slice(0, 160)}`);
});

const settle = async (ms = 900) => { await new Promise((r) => setTimeout(r, ms)); };
const boundaryText = () => page.evaluate(() => {
    const b = document.querySelector('.azu-chunk-fail');
    return b ? b.innerText.replace(/\s+/g, ' ').slice(0, 300) : '';
});
const tabLabels = () => page.evaluate(() => [...document.querySelectorAll('.azu-admin-tab')].map((b) => (b.getAttribute('aria-label') || b.textContent || '').trim()).filter(Boolean));

let steps = 0;
let tabs = [];
let exitCode = 0;
let note = '';

try {
    await page.goto(BASE + '#/admin', { waitUntil: 'load', timeout: 90000 });
    /* استنى لحد ما اللوحة تستقر: يا تابات ظهرت، يا رسالة «مفيش صلاحية» ظهرت. */
    try {
        await page.waitForFunction(
            () => document.querySelectorAll('.azu-admin-tab').length > 0
                || /no supervisor permission|ليس لديك صلاحية|not have supervisor|need_signin|سجّل الدخول|Sign in/i.test(document.body.innerText),
            { timeout: 25000, polling: 250 },
        );
    } catch { /* لو ما استقرتش، الفحص اللي بعدها هيقول */ }
    await settle(1200);

    let boundary = await boundaryText();
    if (boundary) fail('boundary-on-open', boundary);

    tabs = await tabLabels();
    if (!tabs.length) {
        /* مفيش تابات إشراف: يا إما الجلسة مش أدمن، يا إما الصفحة وقعت قبل ما ترسم. */
        const body = await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 240));
        note = 'no-admin-tabs: ' + body;
        exitCode = 2;
    } else {
        const clickTab = async (label, idx) => {
            const clicked = await page.evaluate((i) => {
                const b = [...document.querySelectorAll('.azu-admin-tab')][i];
                if (!b) return false;
                b.click();
                return true;
            }, idx);
            if (!clicked) { fail('click', `tab ${idx} (${label}) not found`); return; }
            steps++;
            await settle(1100);
            const bt = await boundaryText();
            if (bt) fail('boundary', `${label}: ${bt}`);
            const txt = await page.evaluate(() => document.body.innerText.trim().length);
            if (txt < 200) fail('empty', `${label}: body text ${txt}`);
        };

        /* رايح: كل تاب بالترتيب */
        for (let i = 0; i < tabs.length; i++) await clickTab(tabs[i], i);
        /* جاي: نفس التابات بالعكس */
        for (let i = tabs.length - 1; i >= 0; i--) await clickTab(tabs[i], i);
        /* صفحة تانية وبعدين رجوع للوحة */
        await page.goto(BASE + OTHER_PAGE, { waitUntil: 'load', timeout: 60000 });
        steps++;
        await settle(1200);
        if (await boundaryText()) fail('boundary', 'other page: ' + await boundaryText());
        await page.goto(BASE + '#/admin', { waitUntil: 'load', timeout: 60000 });
        steps++;
        await settle(1800);
        if (await boundaryText()) fail('boundary', 'back to panel: ' + await boundaryText());
        const tabs2 = await tabLabels();
        if (tabs2.length !== tabs.length) fail('tabs-changed', `before ${tabs.length}, after ${tabs2.length}`);
    }
} catch (e) {
    fail('script', e && e.message ? e.message : e);
}

await browser.close();

if (!failures.length && exitCode === 0) exitCode = 0;
else if (failures.length) exitCode = 1;

const summary = {
    lane: LANE, label: LABEL, session: SESSION_FILE ? SESSION_FILE.split('/').pop() : '(none)',
    tabs: tabs.length, steps, failures: failures.slice(0, 20), failureCount: failures.length,
    exit: exitCode, note,
};
if (JSON_ONLY) console.log(JSON.stringify(summary));
else {
    console.log(`[${LANE}] ${LABEL}: ${tabs.length} تاب، ${steps} خطوة، ${failures.length} فشل — خروج ${exitCode}`);
    if (tabs.length) console.log('التابات: ' + tabs.join(' · '));
    for (const f of summary.failures) console.log(`  ✗ ${f.kind}: ${f.detail}`);
    if (note) console.log('  ملاحظة: ' + note);
}
process.exit(exitCode);
