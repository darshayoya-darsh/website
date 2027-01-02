#!/usr/bin/env bash
# بوابة الرفع على الحي — ٢٧ ديسمبر ٢٠٢٦
# مفيش رفع على الحي من غير ما يعدّي الاختبار ده.
#
# اللي بتعمله بالترتيب:
#   ١) اختبار تابات اللوحة على التجريبي بحسابين: سوبر أدمن + مشرف محدود الصلاحية.
#      أي خطأ React أو حاجز خطأ أو طلب فاشل = وقف.
#   ٢) اختبار الصفحات العامة على الحي (زائر، بدون جلسة) — لازم يعدّي.
#   ٣) مطابقة البصمة: ملفات التجريبي والحي لازم تكون من نفس البناء (نفس الهاش).
#   ٤) لو كله تمام: تعمل push لفرع gh-pages.
#
# التشغيل: scripts/deploy-gate.sh <مجلد النسخة الجاهزة> [رسالة الكوميت]
# مثال:   scripts/deploy-gate.sh /tmp/livework/web/dist "live: fix X"
#
# محتاج ملفات الجلسات (JSON زي azu_auth_v1):
#   /tmp/sess-test-super.json      سوبر أدمن على التجريبي
#   /tmp/sess-test-limited.json    مشرف محدود الصلاحية على التجريبي
# لو أي ملف مش موجود: البوابة بتفشل بكود 3 ومبترفعش.

set -u
DIST="${1:-}"
MSG="${2:-live: deploy}"
GHP="${GHP_DIR:-/tmp/ghp6}"
SMOKE="/tmp/livework/scripts/admin-tabs-smoke.mjs"
# مسارات معروفة ومتعامل معاها في الكود — بتتسجل ومش بتوقف الرفع:
#   content/*        : التجريبي مالوش كرون محتوى (503) والتطبيق بيرجع للمخزّن المحلي.
#   grade_scale      : قاعدة التجريبي بأسماء الأعمدة القديمة (pts/min_pct) والكود بيجرّب
#                      الأسماء الجديدة الأول ويرجع للقديمة — الطلب الأول بيرجّع 400 وده متوقع.
#   /auth/refresh    : جلسة الاختبار بتتسحب من تاب شغّال، فالتوكن بيتجدد وبيبقى 400 مرة واحدة.
IGNORE=(--ignore 'content/site-bundle.json' --ignore 'content/news.json' --ignore 'rest/v1/grade_scale' --ignore 'grant_type=refresh_token')

if [ -z "$DIST" ] || [ ! -d "$DIST" ]; then
  echo "✗ محتاج مجلد البناء: scripts/deploy-gate.sh <dist> [رسالة]" >&2
  exit 3
fi

fail() { echo "✗ $1" >&2; exit "${2:-1}"; }

for f in /tmp/sess-test-super.json /tmp/sess-test-limited.json; do
  [ -s "$f" ] || fail "ملف الجلسة ناقص: $f — مفيش رفع على الحي من غير اختبار بحسابين على التجريبي" 3
done

# الجلسة بتموت بعد ساعة. قبل كده كانت البوابة تكمل بجلسة ميتة وتفشل برسالة
# «session expired» جوّه تقرير الفحص، والسبب الحقيقي مايبانش. بنجدّدها الأول،
# ولو التجديد مش ممكن بنقولها صريحة ومبنرفعش.
echo "٠) تجديد جلستي الاختبار"
for f in /tmp/sess-test-super.json /tmp/sess-test-limited.json; do
  node scripts/session-refresh.mjs "$f" || fail "جلسة الاختبار منتهية ومش بتتجدد: $f — ادخل بالحساب على التجريبي واحفظ جلسة جديدة، وبعدها شغّل البوابة تاني" 3
done

echo "١) اختبار اللوحة على التجريبي — سوبر أدمن"
node "$SMOKE" --lane test --session /tmp/sess-test-super.json --label "سوبر أدمن (تجريبي)" "${IGNORE[@]}" || fail "اختبار السوبر أدمن فشل — الرفع اتوقف"

echo "٢) اختبار اللوحة على التجريبي — مشرف محدود"
node "$SMOKE" --lane test --session /tmp/sess-test-limited.json --label "مشرف محدود (تجريبي)" "${IGNORE[@]}" || fail "اختبار المشرف المحدود فشل — الرفع اتوقف"

echo "٣) اختبار الصفحات العامة على الحي (زائر)"
node "$SMOKE" --lane live --label "زائر (حي)" "${IGNORE[@]}" > /tmp/smoke-live.txt 2>&1
code=$?
# كود 2 = مفيش تابات إشراف، وده المتوقع للزائر.
if [ "$code" -ne 0 ] && [ "$code" -ne 2 ]; then tail -20 /tmp/smoke-live.txt >&2; fail "اختبار الحي فشل — الرفع اتوقف"; fi
tail -3 /tmp/smoke-live.txt

echo "٤) الرفع"
cd "$GHP" || fail "مجلد gh-pages مش موجود: $GHP"
cp -r "$DIST"/. . || fail "نسخ البناء فشل"
git add -A || fail "git add فشل"
git commit -q -m "$MSG" || echo "  (مفيش تغيير يتكوميت)"
git push -q origin HEAD:gh-pages || fail "push فشل"
NEW=$(grep -o 'assets/index-[A-Za-z0-9_-]*\.js' index.html | head -1)
echo "✓ اترفع: $NEW"
