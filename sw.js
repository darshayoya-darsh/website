/* Service worker — AZU Science
   نسخة الكاش بتتغيّر مع كل نشر (CNALYUHD بيستبدلها سكربت البناء)،
   و index.html بيتجاب من الشبكة الأول عشان أي رفعة جديدة توصل فورًا.
   نفس الملف فيه كمان استقبال إشعارات الويب. */
const VERSION = 'CNALYUHD';
const SHELL = 'azu-shell-' + VERSION;
const ASSETS = 'azu-assets-' + VERSION;
const PRECACHE = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./icon-maskable-512.png", "./apple-touch-icon.png", "./favicon.png", "./assets/index-CNALYUHD.js", "./assets/index-CUE2P0ue.css"];

self.addEventListener('install', (e) => {
    e.waitUntil((async () => {
        const c = await caches.open(SHELL);
        await Promise.all(PRECACHE.map((u) => c.add(new Request(u, { cache: 'reload' })).catch(() => {})));
        await self.skipWaiting();
    })());
});

self.addEventListener('activate', (e) => {
    e.waitUntil((async () => {
        const keep = [SHELL, ASSETS];
        for (const k of await caches.keys()) if (!keep.includes(k)) await caches.delete(k);
        await self.clients.claim();
    })());
});

const isPrivate = (u) => /\/rest\/|\/auth\/|supabase\.co|workers\.dev/.test(u.href);

self.addEventListener('fetch', (e) => {
    const req = e.request;
    if (req.method !== 'GET') return;
    const u = new URL(req.url);
    if (u.origin !== self.location.origin || isPrivate(u)) return;

    /* صفحات: الشبكة الأول، ولو مفيش نت نرجّع قشرة التطبيق المحفوظة. */
    if (req.mode === 'navigate') {
        e.respondWith((async () => {
            try {
                /* cache: 'reload' so GitHub Pages' ten-minute HTML cache cannot hand back
                   the shell we just replaced. */
                const r = await fetch(new Request(req, { cache: 'reload' }));
                const c = await caches.open(SHELL);
                c.put(new Request(self.registration.scope + 'index.html'), r.clone());
                return r;
            } catch {
                const c = await caches.open(SHELL);
                return (await c.match(self.registration.scope + 'index.html')) || (await c.match(self.registration.scope)) || Response.error();
            }
        })());
        return;
    }

    /* أصول بأسماء فيها هاش: الكاش الأول (الاسم بيتغيّر مع كل بناء). */
    if (/\/assets\//.test(u.pathname)) {
        e.respondWith((async () => {
            const hit = await caches.match(req);
            if (hit) return hit;
            const r = await fetch(req);
            if (r.ok) (await caches.open(ASSETS)).put(req, r.clone());
            return r;
        })());
        return;
    }

    /* الباقي (أيقونات، خطوط، ملفات ثابتة): قديم-مع-تحديث في الخلفية. */
    e.respondWith((async () => {
        const hit = await caches.match(req);
        const net = fetch(req).then((r) => { if (r.ok) caches.open(ASSETS).then((c) => c.put(req, r.clone())); return r; }).catch(() => null);
        return hit || (await net) || Response.error();
    })());
});

/* إشعارات الويب */
self.addEventListener('push', (e) => {
    let d = {};
    try { d = e.data ? e.data.json() : {}; } catch { d = {}; }
    const title = d.title || 'AZU Science';
    const body = d.body || 'فيه جديد على المنصة.';
    e.waitUntil(self.registration.showNotification(title, {
        body,
        lang: 'ar',
        dir: 'rtl',
        icon: 'icon-192.png',
        badge: 'icon-192.png',
        data: { url: d.url || 'notifications', id: d.id || null },
    }));
});

self.addEventListener('notificationclick', (e) => {
    e.notification.close();
    const target = (e.notification.data && e.notification.data.url) || 'notifications';
    const full = new URL(target.startsWith('http') ? target : self.registration.scope + '#' + target.replace(/^#/, ''), self.location).href;
    e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
        for (const c of list) { if ('focus' in c) { c.focus(); return; } }
        return self.clients.openWindow(full);
    }));
});
