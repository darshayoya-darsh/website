/* ── روابط مشاركة الملفات — تعديل جاهز للـWorker (مش متنشر) ─────────────────────
   الاستخدام: الصق الدالة تحت handleFileUrl، وضيف سطر المسار جوه الراوتر جنب
   مسار /file-url. بعدها انشر:  npx wrangler deploy -c wrangler.toml
   (والتجريبي:  npx wrangler deploy -c wrangler.test.toml)

   الفكرة: الرابط /share/<token> بيتفتح من غير تسجيل دخول. التوكن بيتقرا من
   دالة القاعدة file_share_open (بتتحقق من الإلغاء والانتهاء وحالة الملف)، وبعدها
   الـWorker بيعمل رابط B2 موقّع قصير العمر ويرجّع redirect عليه.
   مفيش أي مفتاح خدمة جديد في الـWorker: بيستخدم نفس SUPA_URL و SUPA_KEY. */

async function handleShareLink(request, env, url) {
    const m = url.pathname.match(/^\/share\/([A-Za-z0-9]{16,64})$/);
    if (!m) return json({ error: 'رابط غير صالح.' }, 400);
    const token = m[1];

    /* القاعدة هي اللي بتحكم: ملغي؟ منتهي؟ الملف لسه منشور؟ */
    const r = await fetch(`${env.SUPA_URL}/rest/v1/rpc/file_share_open`, {
        method: 'POST',
        headers: {
            apikey: env.SUPA_KEY,
            Authorization: `Bearer ${env.SUPA_KEY}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ p_token: token }),
    });
    if (!r.ok) return json({ error: 'الرابط مش متاح.' }, 404);
    const row = await r.json().catch(() => null);
    if (!row || !row.b2_key) return json({ error: 'الرابط مش متاح.' }, 404);

    const auth = await b2Call(env, 'b2_get_download_authorization', {
        bucketId: env.B2_BUCKET_ID,
        fileNamePrefix: row.b2_key,
        validDurationInSeconds: Number(env.FILE_URL_TTL || 300),
    });
    const a = await b2Authorize(env);
    const name = row.b2_key.split('/').map(encodeURIComponent).join('/');
    const target = `${a.downloadUrl}/file/${env.B2_BUCKET_NAME}/${name}?Authorization=${encodeURIComponent(auth.authorizationToken)}`;
    return Response.redirect(target, 302);
}

/* جوه الراوتر، بعد سطر /file-url:
   if (/^\/share\/[A-Za-z0-9]{16,64}$/.test(url.pathname) && request.method === 'GET') return await handleShareLink(request, env, url);
*/
