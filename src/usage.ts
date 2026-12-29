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
            v = (Math.random().toString(36).slice(2, 10) + Date.now().toString(36)).slice(0, 32);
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
    try {
        call('/rpc/usage_hit', {
            method: 'POST',
            body: JSON.stringify({ p_path: path, p_section: section, p_signed_in: authed, p_session: sid }),
        }, authed).catch(() => { /* القياس عمره ما يكسر الصفحة */ });
    } catch { /* القياس عمره ما يكسر الصفحة */ }
}

/* بيتنادى مرة واحدة جوه شل الصفحة، وبيتابع تغيّر المسار. */
export function useTrackViews(): void {
    const { pathname } = useLocation();
    React.useEffect(() => { trackView(pathname); }, [pathname]);
}
