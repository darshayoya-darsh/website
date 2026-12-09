/* Service worker لإشعارات الموبايل — AZU Science */
self.addEventListener('install', (e) => { self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(self.clients.claim()); });

self.addEventListener('push', (e) => {
    let d = {};
    try { d = e.data ? e.data.json() : {}; } catch (err) { d = {}; }
    const title = d.title || 'AZU Science';
    const body = d.body || 'فيه جديد على المنصة.';
    e.waitUntil(self.registration.showNotification(title, {
        body,
        lang: 'ar',
        dir: 'rtl',
        icon: 'favicon.jpg',
        badge: 'favicon.jpg',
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
