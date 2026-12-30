#!/usr/bin/env node
/* حراس مسار الدخول — ٣٠ ديسمبر ٢٠٢٦
   اختبارات ثابتة على الكود بتفشل البناء لو العيب رجع تاني. العيب اللي حصل النهاردة
   (طالب مش قادر يدخل) مكانش سطر منطق واضح، كان سلسلة: مهلة ٨ ثواني على تحميل سكربت
   hCaptcha → الصندوق يتعلّم «فشل» → الصفحة تبعت دخول من غير توكن → السيرفر يرفض →
   الـWorker يحسبها كلمة سر غلط → قفل الحساب ٩٠٠ ثانية.

   التشغيل: node scripts/login-guards.mjs        (من جذر المستودع)
   بترجع 0 لو كله تمام، و1 لو أي حارس فشل.
*/
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');

let failed = 0;
const ok = (name) => console.log(`  ✓ ${name}`);
const bad = (name, why) => { failed++; console.error(`  ✗ ${name}\n      ${why}`); };
const must = (cond, name, why) => (cond ? ok(name) : bad(name, why));

/* ── ١) الكابتشا: البطء مش فشل، والمهلة طويلة ───────────────────────────── */
const cap = read('src/captcha.tsx');

must(/setTimeout\(\s*done\s*,\s*45000\s*\)/.test(cap),
  'مهلة تحميل صندوق التحقق ٤٥ ثانية',
  'مفيش setTimeout(done, 45000) — المهلة القصيرة هي أصل العيب (شبكة الموبايل بتاخد أكتر من ٨ ثواني)');

must(!/setTimeout\(\s*done\s*,\s*\d{1,4}\s*\)/.test(cap),
  'مفيش مهلة قصيرة بتعلّم الصندوق فشل',
  'لقيت setTimeout(done, <4 أرقام>) — ده اللي كان بيعلّم الصندوق «فشل» بعد ٨ ثواني ويعدّي الدخول من غير توكن');

must(/failed\s*=\s*!window\.hcaptcha/.test(cap),
  '«فشل» بيتعلّم بس لما السكربت ماوصلش',
  'الفشل لازم يتعلّم من غياب window.hcaptcha بعد انتهاء المهلة، مش من البطء');

must(/export function captchaRequired\(\)\s*:\s*boolean\s*\{\s*return captchaOn\(\)\s*;?\s*\}/.test(cap),
  'captchaRequired بترجع captchaOn من غير استثناء «فشل»',
  'captchaRequired لازم ترجع captchaOn() بس. أي شرط زيادة (زي && !failed) بيرجّع العيب: الصفحة تبعت من غير توكن');

must(/CaptchaWait\s*=\s*'ready'\s*\|\s*'loading'\s*\|\s*'failed'/.test(cap),
  'الانتظار بيفرّق بين «لسه بيحمّل» و«فشل»',
  'ensureCaptcha لازم ترجّع ready/loading/failed — من غير التفريق ده الضغط بيعلن فشل والسكربت لسه بيمشي');

must(/return failed \? 'failed' : 'loading'/.test(cap),
  'انتهاء مهلة الانتظار مش فشل في حد ذاته',
  'بعد مهلة الانتظار لازم ترجّع loading طالما اللودر مجهّزش فشل');

must(!/style=\{[^}]*display:\s*'none'[^}]*\}/.test(cap),
  'صندوق التحقق مش بيتخفي لما يفشل',
  'لقيت display: none على الصندوق — الرسالة بتقول «حاول تاني في الصندوق فوق» فلازم الصندوق يفضل ظاهر');

must(/export function onCaptchaReady/.test(cap) && /markReady\(\)/.test(cap),
  'فيه إشعار لما الصندوق يوصل',
  'من غير onCaptchaReady/markReady الرسالة القديمة بتفضل على الشاشة بعد ما الصندوق يوصل');

/* ── ٢) الصفحة: مفيش طلب دخول من غير توكن، والانتظار مش فشل ─────────────── */
const page = read('src/AuthPage.tsx');

must(/captchaRequired\(\)\s*&&\s*!capTok/.test(page),
  'حاجز التوكن موجود قبل الإرسال',
  'مفيش حاجز if (captchaRequired() && !capTok …) في مسار الإرسال');

must(/signIn\(\s*email\.trim\(\)\s*,\s*pw\s*,\s*capTokRef\.current\s*\|\|\s*capTok\s*\)/.test(page),
  'الدخول بياخد التوكن من الـref أو الحالة',
  'النداء لازم يكون signIn(email.trim(), pw, capTokRef.current || capTok) — أي صيغة تانية ممكن تبعت توكن فاضي');

must(!/signIn\(\s*email\.trim\(\)\s*,\s*pw\s*,\s*capTok\s*\)/.test(page),
  'مفيش نداء دخول بالحالة لوحدها',
  'لقيت signIn(email.trim(), pw, capTok) — الحالة بتتأخر عن الأوتوفيل فممكن تبعت توكن فاضي');

must(/capState === 'loading'/.test(page) && /capPending\.current = true/.test(page),
  '«لسه بيحمّل» بيتعامل كاستنى، مش كفشل',
  'لازم فرع capState === \'loading\' يسيب الضغط شغال ويعلّم capPending بدل ما يقول فشل');

must(/onCaptchaReady\(/.test(page),
  'الصفحة بتشيل رسالة الانتظار لما الصندوق يوصل',
  'من غير الاشتراك في onCaptchaReady الرسالة القديمة بتفضل على الشاشة');

must(/submitRef\.current = submit/.test(page) && /submitRef\.current\?\.\(\)/.test(page),
  'الدخول بيكمّل لوحده لما التوكن ييجي',
  'لازم submitRef يتخزن ويتنادى بعد وصول التوكن، وإلا الطالب يضغط تاني');

/* ── ٣) الـWorker (لما نسخة الـWorker في المستودع تبقى هي المنشورة) ─────── */
const worker = read('worker/src/index.js');
const workerHasCaptchaCode = /code:\s*['"]captcha['"]/.test(worker);

if (workerHasCaptchaCode) {
  must(!/const bad\s*=\s*r\.status\s*===\s*400\s*\|\|\s*r\.status\s*===\s*401\s*\|\|/.test(worker),
    'العدّاد مش بيتزوّد على أي 400/401',
    'لقيت const bad = r.status === 400 || r.status === 401 || … — ده اللي كان بيخلي رفض الكابتشا يقفل الحساب');
  must(/signin_event_add/.test(worker),
    'الـWorker بيسجّل محاولات الدخول',
    'مفيش نداء لـ signin_event_add — من غيره أي مشكلة زي دي بترجع شكاوى مش أرقام');
} else {
  console.log('  ! حراس الـWorker متخطّاة: نسخة worker/src/index.js في المستودع لسه مش فيها إصلاح الكابتشا (المنشور فيه)');
}

console.log(failed ? `\n✗ حراس الدخول: ${failed} فشل` : '\n✓ حراس الدخول كلهم عدّوا');
process.exit(failed ? 1 : 0);
