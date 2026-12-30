#!/usr/bin/env node
/* حراس مسار الدخول — ٣٠ ديسمبر ٢٠٢٦
   اختبارات ثابتة على الكود بتفشل البناء لو العيب رجع تاني. السبب إن العيب اللي حصل
   النهاردة (طالب مش قادر يدخل) مكانش عيب منطق واضح، كان سلسلة: مهلة ٨ ثواني على
   تحميل سكربت hCaptcha → الصندوق يتعلّم «فشل» → الصفحة تبعت دخول من غير توكن →
   السيرفر يرفض → الـWorker يحسبها كلمة سر غلط → قفل الحساب.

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

function must(cond, name, why) { cond ? ok(name) : bad(name, why); }

/* ── ١) الكابتشا: البطء مش فشل، والمهلة طويلة ───────────────────────────── */
const cap = read('src/captcha.tsx');

must(/setTimeout\(\s*\(\)\s*=>\s*done\(\s*['"]slow['"]\s*\)\s*,\s*45000\s*\)/.test(cap),
  'مهلة تحميل صندوق التحقق ٤٥ ثانية',
  'مفيش setTimeout(() => done(\'slow\'), 45000) — المهلة القصيرة هي أصل العيب (شبكة الموبايل بتاخد أكتر من ٨ ثواني)');

must(!/setTimeout\(\s*done\s*,\s*\d{4}\s*\)/.test(cap),
  'مفيش مهلة قديمة بتعلّم الصندوق فشل',
  'لقيت setTimeout(done, <4 أرقام>) — ده اللي كان بيعلّم الصندوق «فشل» بعد ٨ ثواني ويعدّي الدخول من غير توكن');

must(/failed\s*=\s*true[\s\S]{0,120}why\s*===\s*['"]error['"]|why\s*===\s*['"]error['"][\s\S]{0,120}failed\s*=\s*true/.test(cap),
  '«فشل» بيتعلّم على خطأ حقيقي بس',
  'مفيش ربط بين failed = true و why === \'error\' — يعني البطء ممكن يتعلّم فشل تاني');

must(/export function captchaRequired\(\)\s*:\s*boolean\s*\{\s*return captchaOn\(\)\s*;?\s*\}/.test(cap),
  'captchaRequired بترجع captchaOn من غير استثناء «فشل»',
  'captchaRequired لازم ترجع captchaOn() بس. أي شرط زيادة (زي && !failed) بيرجّع العيب: الصفحة تبعت من غير توكن');

/* ── ٢) الصفحة: مفيش طلب دخول من غير توكن ───────────────────────────────── */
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

/* ── ٣) الـWorker: رفض الكابتشا مش كلمة سر غلط ──────────────────────────── */
const worker = read('worker/src/index.js');

must(/code:\s*['"]captcha['"]/.test(worker),
  'الـWorker بيرجّع كود captcha خاص',
  'مفيش رد بكود captcha في handleLogin — يعني رفض الكابتشا هيرجع كخطأ عادي');

must(!/const bad\s*=\s*r\.status\s*===\s*400\s*\|\|\s*r\.status\s*===\s*401\s*\|\|/.test(worker),
  'العدّاد مش بيتزوّد على أي 400/401',
  'لقيت const bad = r.status === 400 || r.status === 401 || … — ده اللي كان بيخلي رفض الكابتشا يقفل الحساب');

must(/invalid_credentials\|invalid login\|invalid_grant/.test(worker),
  'العدّاد بيتزوّد على رفض بيانات الدخول بس',
  'مفيش مطابقة invalid_credentials/invalid login/invalid_grant في حساب المحاولات الفاشلة');

/* ── ٤) السجل الدائم موجود وموصول ───────────────────────────────────────── */
must(/signin_event_add/.test(worker),
  'الـWorker بيسجّل محاولات الدخول',
  'مفيش نداء لـ signin_event_add — من غيره أي مشكلة زي دي بترجع شكاوى مش أرقام');

console.log(failed ? `\n✗ حراس الدخول: ${failed} فشل` : '\n✓ حراس الدخول كلهم عدّوا');
process.exit(failed ? 1 : 0);
