/* Web Push (RFC 8291 aes128gcm + VAPID ES256) داخل الـ Worker بدون مكتبات Node.
   يُنادى من مجدول الـ Worker كل دقيقتين، ويرسل إشعارات الموبايل للاشتراكات المستهدفة. */

const te = new TextEncoder();

function b64u(buf) {
    const b = new Uint8Array(buf);
    let s = '';
    for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function unb64u(str) {
    const s = str.replace(/-/g, '+').replace(/_/g, '/');
    const pad = s.length % 4 ? '='.repeat(4 - (s.length % 4)) : '';
    const raw = atob(s + pad);
    const out = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
}

async function hkdf(salt, ikm, info, len) {
    const key = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, len * 8);
    return new Uint8Array(bits);
}

/* مفتاح VAPID الخاص (32 بايت) إلى JWK مع x/y من المفتاح العام. */
async function vapidKey(privateB64u, publicB64u) {
    const pub = unb64u(publicB64u);
    const d = unb64u(privateB64u);
    const x = pub.slice(1, 33);
    const y = pub.slice(33, 65);
    return crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', d: b64u(d), x: b64u(x), y: b64u(y), ext: true }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
}

async function vapidHeader(endpoint, env) {
    const aud = new URL(endpoint).origin;
    const header = b64u(te.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
    const claims = b64u(te.encode(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: env.VAPID_SUBJECT || 'mailto:darsh.nassar.cr7@gmail.com' })));
    const key = await vapidKey(env.VAPID_PRIVATE, env.VAPID_PUBLIC);
    const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, te.encode(`${header}.${claims}`));
    return `vapid t=${header}.${claims}.${b64u(sig)}, k=${env.VAPID_PUBLIC}`;
}

/* تشفير الحمولة وفق RFC 8291. */
async function encryptPayload(payloadObj, p256dhB64, authB64) {
    const clientPub = unb64u(p256dhB64);
    const authSecret = unb64u(authB64);
    const eph = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
    const asPublic = new Uint8Array(await crypto.subtle.exportKey('raw', eph.publicKey));
    const clientKey = await crypto.subtle.importKey('raw', clientPub, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
    const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: clientKey }, eph.privateKey, 256));

    const authInfo = new Uint8Array([...te.encode('WebPush: info'), 0, ...clientPub, ...asPublic]);
    const ikm = await hkdf(authSecret, ecdh, authInfo, 32);
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const cek = await hkdf(salt, ikm, te.encode('Content-Encoding: aes128gcm\0'), 16);
    const nonce = await hkdf(salt, ikm, te.encode('Content-Encoding: nonce\0'), 12);

    const plain = new Uint8Array([...te.encode(JSON.stringify(payloadObj)), 2]);
    const aesKey = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
    const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, aesKey, plain));

    const rs = new Uint8Array([0, 0, 16, 0]);
    const idlen = new Uint8Array([asPublic.length]);
    const body = new Uint8Array(salt.length + rs.length + idlen.length + asPublic.length + cipher.length);
    let o = 0;
    body.set(salt, o); o += salt.length;
    body.set(rs, o); o += rs.length;
    body.set(idlen, o); o += idlen.length;
    body.set(asPublic, o); o += asPublic.length;
    body.set(cipher, o);
    return body;
}

async function sendOne(env, sub, payload, fetchImpl = fetch) {
    const body = await encryptPayload(payload, sub.p256dh, sub.auth_key);
    const auth = await vapidHeader(sub.endpoint, env);
    const res = await fetchImpl(sub.endpoint, {
        method: 'POST',
        headers: {
            TTL: '86400',
            'Content-Encoding': 'aes128gcm',
            'Content-Type': 'application/octet-stream',
            Authorization: auth,
        },
        body,
    });
    return res.status;
}

async function rpc(env, name, args, fetchImpl = fetch) {
    const r = await fetchImpl(`${env.SUPA_URL}/rest/v1/rpc/${name}`, {
        method: 'POST',
        headers: { apikey: env.SUPA_KEY, Authorization: `Bearer ${env.SUPA_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(args),
    });
    if (!r.ok) throw new Error(`${name}: ${r.status}`);
    const txt = await r.text();
    return txt ? JSON.parse(txt) : null;
}

/* فشل دورة الإرسال كان بيفضل صامت (5 أيام في 9 ديسمبر). كل فشل بيتسجل في error_logs. */
async function logPushError(env, e, fetchImpl = fetch) {
    try {
        await fetchImpl(`${env.SUPA_URL}/rest/v1/rpc/error_log_add`, {
            method: 'POST',
            headers: { apikey: env.SUPA_KEY, Authorization: `Bearer ${env.SUPA_KEY}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({
                p_route: '/push-tick', p_status: 500,
                p_msg: String((e && e.stack) || (e && e.message) || e || '').slice(0, 900),
            }),
            signal: AbortSignal.timeout(4000),
        });
    } catch { /* التسجيل عمره ما يكسر الدورة */ }
}

export async function pushTick(env, deps = {}) {
    const secret = env.PUSH_SECRET;
    const fetchImpl = deps.fetch || fetch;
    const send = deps.send || ((e2, sub, payload) => sendOne(e2, sub, payload, fetchImpl));
    if (!secret || !env.VAPID_PRIVATE || !env.VAPID_PUBLIC) return { skipped: 'not-configured' };
    let pending = [];
    let sent = 0, dead = 0, gone = 0, failed = 0;
    try {
        pending = (await rpc(env, 'push_pending', { p_secret: secret, p_limit: 20 }, fetchImpl)) || [];
    } catch (e) {
        await logPushError(env, e, fetchImpl);
        return { error: String((e && e.message) || e) };
    }
    for (const n of pending) {
        try {
            const targets = await rpc(env, 'push_targets', { p_secret: secret, p_notification_id: n.id }, fetchImpl);
            const ok = [], bad = [], goneSubs = [];
            for (const t of targets || []) {
                try {
                    const status = await send(env, t, { title: n.title, body: n.body || '', url: n.link || '/notifications', id: n.id });
                    if (status >= 200 && status < 300) { ok.push(t.sub_id); sent++; }
                    else if (status === 404 || status === 410) { goneSubs.push(t.sub_id); gone++; }
                    else { bad.push(t.sub_id); dead++; }
                } catch {
                    bad.push(t.sub_id); dead++;
                }
            }
            await rpc(env, 'push_done', { p_secret: secret, p_notification_id: n.id, p_ok: ok, p_dead: bad, p_gone: goneSubs }, fetchImpl);
        } catch (e) {
            failed++;
            await logPushError(env, e, fetchImpl);
        }
    }
    return { pending: pending.length, sent, dead, gone, failed };
}

/* إشعار المصطلح: الاختيار والحدود كلها في الدالة term_notify_run على السيرفر
   (٣ إشعارات في الأسبوع بالكتير، فاصل ٤٨ ساعة، وجوه حد الخمسة في اليوم).
   الـWorker بيناديها مرة واحدة في اليوم، فالتكرار مش ممكن يعمل إشعار زيادة. */
export async function termTick(env, deps = {}) {
    const secret = env.PUSH_SECRET;
    const fetchImpl = deps.fetch || fetch;
    if (!secret) return { skipped: 'not-configured' };
    try {
        const n = await rpc(env, 'term_notify_run', { p_secret: secret, p_max: 500 }, fetchImpl);
        return { term: n };
    } catch (e) {
        await logPushError(env, e, fetchImpl);
        return { error: String((e && e.message) || e) };
    }
}

export async function digestTick(env) {
    const secret = env.PUSH_SECRET;
    if (!secret) return { skipped: 'not-configured' };
    const n = await rpc(env, 'notif_digest_run', { p_secret: secret });
    return { digest: n };
}
