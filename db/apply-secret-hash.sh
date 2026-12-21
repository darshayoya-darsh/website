#!/usr/bin/env bash
# تطبيق بند 7 (السر الداخلي): بيدوّر السرين، يحطهم في Cloudflare Secrets، ويخزّن الـhash بس في القاعدة.
# ممنوع يتشغل على اللايف غير بعد "يلا رفع".
set -euo pipefail
cd "$(dirname "$0")"
: "${CF_TOKEN:?CF_TOKEN مطلوب}" ; export CLOUDFLARE_API_TOKEN="$CF_TOKEN"
OUT=/downloads/azu-backups/secrets-$(date +%Y%m%d-%H%M%S).env
mkdir -p /downloads/azu-backups
PUSH=$(openssl rand -hex 32); RATE=$(openssl rand -hex 32)
PH=$(printf '%s' "$PUSH" | openssl dgst -sha256 -hex | awk '{print $NF}')
RH=$(printf '%s' "$RATE" | openssl dgst -sha256 -hex | awk '{print $NF}')
umask 077; printf 'PUSH_SECRET=%s\nRL_SECRET=%s\n' "$PUSH" "$RATE" > "$OUT"
echo "الأسرار الجديدة اتحفظت في $OUT (بره الريبو) — دي نقطة الرجوع"
export PGPASSWORD=$(cat /home/sandbox/.vault/supabase-db-azu-science-414944/password)
PSQL="psql host=aws-0-eu-west-1.pooler.supabase.com hostaddr=18.202.64.2 port=5432 user=postgres.nhufspxzwbtvmamukpoa dbname=postgres sslmode=require -v ON_ERROR_STOP=1"
$PSQL -v push_hash="$PH" -v rate_hash="$RH" -f 2026-12-08-secret-hash.sql
cd ../worker && npx --yes wrangler@3 secret put PUSH_SECRET --name azu-science-agent <<< "$PUSH"
npx --yes wrangler@3 secret put RL_SECRET  --name azu-science-agent <<< "$RATE"
echo "تم. اتأكد بعدها إن الإشعارات والحد اليومي شغالين."
