/* تجديد جلسة الاختبار قبل ما البوابة تشتغل.
   الجلسات بتتحفظ في /tmp/sess-*.json بشكل {access_token, refresh_token, user}،
   وصلاحيتها بتنتهي بعد ساعة. قبل كده البوابة كانت بتفشل برسالة «session expired»
   جوّه تقرير الفحص، وده كان بيخلّي الرفع يقف من غير ما حد يعرف السبب.

   التشغيل: node scripts/session-refresh.mjs /tmp/sess-test-super.json
   أكواد الخروج:
     0 = الجلسة صالحة (أو اتجددت واتكتبت في نفس الملف)
     4 = مفيش تجديد ممكن — الجلسة منتهية نهائي، لازم حد يدخل من جديد ويحفظ جلسة جديدة
*/
import fs from 'fs';

const file = process.argv[2] || '';
const SUPA = process.env.AZU_SUPA_URL || 'https://jmasuuflxbpomzodiyqo.supabase.co';
const KEY = process.env.AZU_SUPA_KEY || 'sb_publishable_l1dz5LarW7RJkrCdRH2-Ug_X5D0Orn_';

const says = (m) => process.stdout.write(m + '\n');

if (!file || !fs.existsSync(file)) {
    says(`✗ ملف الجلسة مش موجود: ${file}`);
    process.exit(4);
}

let sess;
try { sess = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { sess = null; }
if (!sess || !sess.access_token || !sess.refresh_token) {
    says(`✗ ملف الجلسة مش مقروء أو ناقص التوكنات: ${file}`);
    process.exit(4);
}

/* exp جوه الـJWT بالسيكوند. لو مفيش exp، بنعتبره محتاج تجديد. */
const expOf = (jwt) => {
    try {
        const p = JSON.parse(Buffer.from(String(jwt).split('.')[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
        return Number(p.exp) || 0;
    } catch { return 0; }
};

const now = Math.floor(Date.now() / 1000);
const exp = expOf(sess.access_token);
if (exp && exp - 120 > now) {
    says(`✓ الجلسة صالحة لحد ${new Date(exp * 1000).toISOString()} (${file})`);
    process.exit(0);
}

const res = await fetch(`${SUPA}/auth/v1/token?grant_type=refresh_token`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', apikey: KEY },
    body: JSON.stringify({ refresh_token: sess.refresh_token }),
});
if (!res.ok) {
    says(`✗ الجلسة منتهية ومش بتتجدد (${res.status}). لازم حد يدخل بحساب الاختبار ويحفظ جلسة جديدة في ${file}`);
    process.exit(4);
}
const j = await res.json();
if (!j.access_token) {
    says(`✗ رد التجديد مفيهوش توكن. لازم جلسة جديدة في ${file}`);
    process.exit(4);
}
const next = { ...sess, access_token: j.access_token, refresh_token: j.refresh_token || sess.refresh_token, user: j.user || sess.user };
fs.writeFileSync(file, JSON.stringify(next));
says(`✓ اتجددت الجلسة واتكتبت في ${file} (لحد ${new Date(expOf(next.access_token) * 1000).toISOString()})`);
process.exit(0);
