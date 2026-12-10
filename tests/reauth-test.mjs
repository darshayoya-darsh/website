/* Test-only harness: prove what the account screen shows when the auth server
   refuses a password change with reauthentication_needed (session older than 24h).
   Runs a real build, signs in with a fake stored session, and stubs only the
   password PUT so nothing on any real account is touched.
   Usage: node tests/reauth-test.mjs <BASE_URL> <SHOT_PATH> */
import puppeteer from 'puppeteer-core';

const BASE = process.argv[2] || 'http://127.0.0.1:8099/website/';
const SHOT = process.argv[3] || '/downloads/reauth.png';
const EXEC = process.env.CHROME_BIN || '/opt/google/chrome/chrome';

const browser = await puppeteer.launch({ executablePath: EXEC, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 900 });

const AR = process.env.AR === '1';
await page.evaluateOnNewDocument((AR) => {
    const b64 = (o) => btoa(JSON.stringify(o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const tok = b64({ alg: 'HS256', typ: 'JWT' }) + '.' + b64({ sub: '00000000-0000-4000-8000-000000000000', exp: Math.floor(Date.now() / 1000) + 3600, role: 'authenticated', aal: 'aal1' }) + '.sig';
    localStorage.setItem('azu_auth_v1', JSON.stringify({
        access_token: tok, refresh_token: 'fake.rt',
        user: { id: '00000000-0000-4000-8000-000000000000', email: 'student@example.com', fullName: 'طالب تجريبي', role: 'student', faculty: 'boys-cairo', department: 'chemistry', year: 1, track: null },
    }));
    localStorage.setItem('azu_has_account', '1');
    if (AR) localStorage.setItem('azu-lang', 'ar');
    const orig = window.fetch.bind(window);
    window.fetch = async (input, init) => {
        const url = typeof input === 'string' ? input : (input instanceof URL ? input.href : input.url);
        const method = ((init && init.method) || 'GET').toUpperCase();
        const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
        if (url.includes('/auth/v1/user') && method === 'PUT') {
            return json({ code: 400, error_code: 'reauthentication_needed', msg: 'Password update requires reauthentication' }, 400);
        }
        if (url.includes('/auth/v1/user')) {
            return json({ id: '00000000-0000-4000-8000-000000000000', email: 'student@example.com', user_metadata: { full_name: 'طالب تجريبي' } });
        }
        if (url.includes('/rest/v1/profiles')) {
            return json([{ full_name: 'طالب تجريبي', role: 'student', faculty: 'boys-cairo', department: 'chemistry', year: 1, track: null, status: 'active', avatar_path: null }]);
        }
        if (url.includes('/rest/v1/admin_grants')) return json([]);
        return orig(input, init);
    };
}, AR);

const out = { base: BASE };
await page.goto(BASE + '#/account', { waitUntil: 'networkidle0', timeout: 45000 });
await new Promise((r) => setTimeout(r, 1500));
out.diag = await page.evaluate(() => ({
    h1: (document.querySelector('h1') || {}).textContent || '',
    inputs: [...document.querySelectorAll('input')].map((i) => i.type + ':' + (i.getAttribute('autocomplete') || '-')),
    stored: !!localStorage.getItem('azu_auth_v1'),
    text: document.body.innerText.replace(/\s+/g, ' ').slice(0, 200),
}));
out.accountLoaded = await page.evaluate(() => !!document.querySelector('input[autocomplete="new-password"]'));

if (out.accountLoaded) {
    await page.waitForSelector('input[autocomplete="new-password"]', { timeout: 8000 });
    await page.type('input[autocomplete="current-password"]', 'Oldpass123');
    await new Promise((r) => setTimeout(r, 300));
    await page.evaluate(() => {
        const set = (el, v) => {
            const d = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
            d.set.call(el, v);
            el.dispatchEvent(new Event('input', { bubbles: true }));
        };
        const news = [...document.querySelectorAll('input[autocomplete="new-password"]')];
        if (news[0]) set(news[0], 'Newpass123');
        if (news[1]) set(news[1], 'Newpass123');
    });
    await new Promise((r) => setTimeout(r, 400));
    await page.evaluate(() => {
        const b = [...document.querySelectorAll('button')].find((x) => /Change password|تغيير كلمة السر/.test(x.textContent || ''));
        if (b) b.click();
    });
    await new Promise((r) => setTimeout(r, 1200));
    out.afterAttempt = await page.evaluate(() => {
        const el = document.querySelector('.azu-auth-err');
        return el ? el.textContent.trim() : '';
    });
    out.extraButtons = await page.evaluate(() => [...document.querySelectorAll('button')]
        .map((b) => (b.textContent || '').trim())
        .filter((t) => /Sign out and sign in again|اعمل خروج وادخل تاني/.test(t)));
    await page.evaluate(() => { const e = document.querySelector('.azu-auth-err'); if (e) e.scrollIntoView({ block: 'center' }); });
    await new Promise((r) => setTimeout(r, 400));
    await page.screenshot({ path: SHOT, fullPage: false });

    if (out.extraButtons.length) {
        await page.evaluate(() => {
            const b = [...document.querySelectorAll('button')].find((x) => /Sign out and sign in again|اعمل خروج وادخل تاني/.test(x.textContent || ''));
            if (b) b.click();
        });
        await new Promise((r) => setTimeout(r, 1200));
        out.signedOut = await page.evaluate(() => localStorage.getItem('azu_auth_v1') === null);
        out.loginFormShown = await page.evaluate(() => !!document.querySelector('input[autocomplete="email"], input[type="email"]'));
        out.headingAfter = await page.evaluate(() => (document.querySelector('h1') || {}).textContent || '');
    }
}
console.log(JSON.stringify(out, null, 1));
await browser.close();
