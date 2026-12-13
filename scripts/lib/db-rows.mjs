// One read-only way to pull rows out of a Supabase project, for the two phase-2 scripts.
//
// Two modes, because the public API and the deploy machine see different things:
//   rest   — SUPA_URL + SUPA_KEY (optionally SUPA_TOKEN). What a visitor can read. Used on the trial
//            project and for the diff check, where "what the app can read" is the whole point.
//   mgmt   — SUPA_MGMT_TOKEN + SUPA_PROJECT_REF. The Management API query endpoint, which reads as the
//            owner. Needed for the live fallback: the public role has no SELECT on some tables (news),
//            and a fallback that silently came out empty would be worse than no fallback at all.
//
// Every function here only reads.

export function makeReader(env = process.env) {
    const mgmt = env.SUPA_MGMT_TOKEN && env.SUPA_PROJECT_REF;
    if (mgmt) {
        const ref = env.SUPA_PROJECT_REF;
        return {
            mode: 'mgmt',
            target: `project ${ref}`,
            async rows(sql) {
                const r = await fetch(`https://api.supabase.com/v1/projects/${ref}/database/query`, {
                    method: 'POST',
                    headers: { Authorization: `Bearer ${env.SUPA_MGMT_TOKEN}`, 'Content-Type': 'application/json' },
                    body: JSON.stringify({ query: sql }),
                });
                const text = await r.text();
                if (!r.ok) throw new Error(`management query failed (${r.status}): ${text.slice(0, 200)}`);
                const v = JSON.parse(text);
                if (!Array.isArray(v)) throw new Error('management query did not return a list');
                return v;
            },
        };
    }
    const URL = env.SUPA_URL;
    const KEY = env.SUPA_KEY;
    if (!URL || !KEY) throw new Error('set SUPA_MGMT_TOKEN + SUPA_PROJECT_REF, or SUPA_URL + SUPA_KEY');
    const TOKEN = env.SUPA_TOKEN || KEY;
    return {
        mode: 'rest',
        target: URL,
        async rows(path) {
            const r = await fetch(`${URL}/rest/v1/${path}`, { headers: { apikey: KEY, Authorization: `Bearer ${TOKEN}` } });
            const text = await r.text();
            if (!r.ok) throw new Error(`${path.split('?')[0]}: HTTP ${r.status} ${text.slice(0, 120)}`);
            const v = JSON.parse(text);
            if (!Array.isArray(v)) throw new Error(`${path.split('?')[0]}: not a list`);
            return v;
        },
    };
}

/* The three datasets, described once so the snapshot and the diff check cannot drift apart.
   `rest` is the path the app itself uses; `sql` is the same query for the management mode. */
export const DATASETS = {
    scholarships: {
        rest: 'scholarships?select=id,sort,name,ar,country,country_en,cc,levels,fields,coverage,eligibility,conditions,deadline,status_note,coverage_en,eligibility_en,conditions_en,deadline_en,status_note_en,url,extra_label,extra_label_en,extra_url,pub&pub=eq.published&deleted_at=is.null&order=sort.asc,id.asc&limit=500',
        /* select * on purpose: the two projects do not carry the same columns yet (live is missing
           country_en), and naming a column that does not exist would fail the whole copy. */
        sql: `select * from public.scholarships where pub='published' and deleted_at is null order by sort asc, id asc limit 500`,
    },
    news: {
        rest: 'news?select=id,news_date,chip,title,body,points,image_key,image_alt,source_label,source_href,status,lang&status=eq.live&order=news_date.desc,id.desc&limit=200',
        sql: `select * from public.news where status='live' order by news_date desc, id desc limit 200`,
    },
    faq: {
        rest: 'site_faq?select=id,pos,q,a,status,lang&order=pos.asc,id.asc&limit=300',
        sql: `select * from public.site_faq order by pos asc, id asc limit 300`,
    },
};
