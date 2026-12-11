#!/usr/bin/env bash
# بناء نسخة التجربة: مشروع Supabase التجريبي + الـ Worker التجريبي، والقاعدة /website/test/.
# النسخة دي بتروح مجلد test/ على فرع gh-pages، ومش بتلمس الحي.
# الاستخدام: bash scripts/build-test.sh  (الناتج في web/dist)
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT=$(pwd)

TEST_SUPA_URL="https://jmasuuflxbpomzodiyqo.supabase.co"
TEST_SUPA_KEY="sb_publishable_l1dz5LarW7RJkrCdRH2-Ug_X5D0Orn_"

files="src/admin.ts src/agent.ts src/news.ts src/sugg.ts src/App.tsx src/ItemViewer.tsx src/StudyHelper.tsx src/auth.ts"

restore() { git -C "$ROOT" checkout -- $files; }
trap restore EXIT

for f in $files; do
  [ "$f" = "src/auth.ts" ] && continue
  sed -i 's/azu-science-agent\.darshayoya\.workers\.dev/azu-science-agent-test.darshayoya.workers.dev/g' "$f"
done

python3 - "$TEST_SUPA_URL" "$TEST_SUPA_KEY" <<'PY'
import sys
url, key = sys.argv[1], sys.argv[2]
p = 'src/auth.ts'
s = open(p).read()
s = s.replace("https://nhufspxzwbtvmamukpoa.supabase.co", url)
s = s.replace("sb_publishable_Q0OuPQHYGAb271d0jkxIBw_6yMueXMk", key)
open(p, 'w').write(s)
PY

cd web
AZU_BASE=/website/test/ npm run build
