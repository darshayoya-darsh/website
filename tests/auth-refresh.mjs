import fs from 'node:fs';
const SUPA = 'https://jmasuuflxbpomzodiyqo.supabase.co';
const KEY = 'sb_publishable_l1dz5LarW7RJkrCdRH2-Ug_X5D0Orn_';
export async function fresh(file) {
  const st = JSON.parse(fs.readFileSync(file, 'utf8'));
  const r = await fetch(`${SUPA}/auth/v1/token?grant_type=refresh_token`, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: st.refresh_token }) });
  if (!r.ok) return st;
  const d = await r.json();
  const next = { access_token: d.access_token, refresh_token: d.refresh_token, user: d.user };
  fs.writeFileSync(file, JSON.stringify(next));
  return next;
}
