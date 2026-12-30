/* قياس داخلي (٢٩ ديسمبر): بنعرف إيه اللي الطلبة بتفتحه وإيه اللي محدش بيلمسه، من غير
   Google ومن غير أي بيانات شخصية. مفيش IP ومفيش إيميل: بس المسار والقسم، ومسجّل ولا
   زائر، ومعرّف جلسة عشوائي في التاب.

   الحجم: القاعدة بتجمع في صف واحد لكل (يوم/مسار) وصف واحد لكل (يوم/جلسة)، مش صف لكل
   فتحة صفحة — عشان ١٠ آلاف طالب × ٢٠ صفحة ما يبلعوش القاعدة. الكتابة كلها عبر دالة
   usage_hit على السيرفر، والقراءة للأدمن بس. */
import React from 'react';
import { useLocation } from '@app/router';
import { call } from './api';
import { getAuth } from './auth';

const SID_KEY = 'azu_usage_sid_v1';
let lastKey = '';

function sessionId(): string {
    try {
        let v = sessionStorage.getItem(SID_KEY);
        if (!v) {
            v = (Math.random().toString(36).slice(2, 10) + Date.now().toString(36)).slice(0, 12);
            sessionStorage.setItem(SID_KEY, v);
        }
        return v;
    } catch { return ''; }
}

export function trackView(pathname: string): void {
    const path = ('/' + String(pathname || '/').replace(/^\/+/, '')).split('?')[0].slice(0, 80);
    const section = (path.split('/').filter(Boolean)[0] || 'home').slice(0, 30);
    const key = `${path}|${section}`;
    if (key === lastKey) return;
    lastKey = key;
    const sid = sessionId();
    if (!sid) return;
    const authed = !!getAuth();
    pending.push({ path, section, authed, sid });
    schedule();
}

/* ٣٠ ديسمبر (طلب الوالد): النداء كان بيطلع مع تغيير المسار نفسه، فكان بيتزاحم مع طلب
   بيانات الشاشة وبيأخّر «الشبكة هديت» في القياس — والطالب مش مستفيد حاجة من إن النداء
   يسبق البيانات. بقى بيتأجل لما الصفحة تبقى جاهزة وساكتة، ولو التاب اتقفل أو المستخدم
   خبّى الصفحة قبل الميعاد بنبعته ساعتها. اللي بيتسجل بالحرف زي ما هو. */
const HIT_DELAY_MS = 2000;
type Hit = { path: string; section: string; authed: boolean; sid: string };
let pending: Hit[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;

function flush(): void {
    if (timer) { clearTimeout(timer); timer = null; }
    if (!pending.length) return;
    const hits = pending;
    pending = [];
    for (const h of hits) {
        try {
            call('/rpc/usage_hit', {
                method: 'POST',
                body: JSON.stringify({ p_path: h.path, p_section: h.section, p_signed_in: h.authed, p_session: h.sid }),
            }, h.authed).catch(() => { /* القياس عمره ما يكسر الصفحة */ });
        } catch { /* القياس عمره ما يكسر الصفحة */ }
    }
}

function schedule(): void {
    if (timer) return;
    timer = setTimeout(flush, HIT_DELAY_MS);
}

if (typeof window !== 'undefined') {
    /* لو الصفحة اختفت قبل الميعاد: من غير ده بنخسر آخر مسار في كل جلسة. */
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
}

/* بيتنادى مرة واحدة جوه شل الصفحة، وبيتابع تغيّر المسار. */
export function useTrackViews(): void {
    const { pathname } = useLocation();
    React.useEffect(() => { trackView(pathname); }, [pathname]);
}
