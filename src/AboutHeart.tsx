import React from 'react';
import { Link } from '@app/router';
import { useAuth, ensureFreshToken, SUPA_URL, SUPA_KEY } from './auth';
import { Icon } from './Icon';
import { humanErr } from './errs';

/* قلب واحد لكل مستخدم على بطاقة المؤسس في صفحة About — نفس سلوك قلب التجارب:
   العدّ والتبديل بيحصلوا في السيرفر (جدول about_hearts + دوال security definer)
   عشان محدش يقدر يزوّر العدد. الضيف يشوف العدد لكن لازم يسجّل دخول عشان يضغط. */

async function call(path: string, init: RequestInit = {}, authed = false): Promise<Response> {
    const token = authed ? await ensureFreshToken() : SUPA_KEY;
    const r = await fetch(`${SUPA_URL}/rest/v1${path}`, { ...init, headers: { apikey: SUPA_KEY, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...(init.headers || {}) } });
    if (!r.ok) {
        const d = await r.json().catch(() => ({}));
        throw new Error(d.message || 'Something went wrong. Try again.');
    }
    return r;
}

export function AboutHeart() {
    const session = useAuth();
    const [st, setSt] = React.useState<{ n: number; mine: boolean } | null>(null);
    const [busy, setBusy] = React.useState(false);
    const [msg, setMsg] = React.useState('');

    const load = React.useCallback(() => {
        call('/rpc/about_heart_counts', { method: 'POST' }, !!session).then((r) => r.json())
            .then((h: { n: number; mine: boolean }[]) => { if (h[0]) setSt({ n: h[0].n, mine: h[0].mine }); })
            .catch(() => { setSt(null); });
    }, [session]);
    React.useEffect(() => { load(); }, [load]);

    const toggle = async () => {
        setMsg('');
        if (!session) { setMsg('Sign in first to react.'); return; }
        if (busy) return;
        setBusy(true);
        try {
            const res: { n: number; mine: boolean }[] = await (await call('/rpc/about_heart_toggle', { method: 'POST' }, true)).json();
            if (res[0]) setSt({ n: res[0].n, mine: res[0].mine });
        } catch (e) { load(); setMsg(humanErr(e, 'Something went wrong.')); }
        setBusy(false);
    };

    return <div className="azu-about-heart">
        <button type="button" className={`azu-heart${st?.mine ? ' is-on' : ''}`} disabled={busy || st === null}
            onClick={toggle} aria-pressed={!!st?.mine}
            aria-label={st?.mine ? 'Remove your like from the founder page' : 'Like the founder page'}>
            <Icon name="heart" size={17} />
            <span className="azu-heart-n">{st === null ? '–' : st.n}</span>
        </button>
        {msg && <p className="azu-admin-note" role="status" dir="auto">{msg} {!session && <Link to="/signin">Sign in</Link>}</p>}
    </div>;
}
