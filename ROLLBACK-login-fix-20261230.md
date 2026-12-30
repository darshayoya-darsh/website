# Rollback: login captcha fix (2026-12-30)

Deployed: gh-pages root, bundle `index-DP97oHWi.js`, from source `378c8f18f` + this branch.
Live source record: `docs/deploy-source.txt` on gh-pages.

## Roll back the front end (1 command, ~2 min)
1. `git worktree add /tmp/rb 378c8f18f`
2. `cd /tmp/rb/web && npm ci && ln -sfn web/node_modules ../node_modules && AZU_BASE=/website/ npm run build`
3. Publish the built `dist/` to gh-pages root the same way it was deployed (keep `test/`, `content/`,
   `docs/`; keep the previous `assets/` alongside so cached clients still find their files).
4. Update `docs/deploy-source.txt` (live bundle name + source commit).

## Roll back the Worker (30 s)
`npx wrangler@4 rollback --config worker/wrangler.toml` (live) or `wrangler.test.toml` (trial),
or deploy the previous version id from the Cloudflare dashboard (Workers → azu-science-agent → Deployments).
Current fixed versions: live `74c7779f`, trial `2866f296`.

## Roll back the database objects (optional, additive only)
`signin_events`, `signin_event_add`, `signin_events_recent`, `signin_events_summary` are new and unused by
anything else; dropping them loses only the sign-in log. Nothing existing was altered.

## Why the fix exists
8s captcha script timeout → widget marked failed → page submitted without a token → Supabase (captcha on)
returned 400 captcha_failed → the Worker counted it as a wrong password → 15-min account lock.
Guards: `node scripts/login-guards.mjs` (wired into `scripts/deploy-gate.sh` as step 0).
