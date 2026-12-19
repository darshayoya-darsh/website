import React from 'react';
import { createPortal } from 'react-dom';
import { Link } from '@app/router';
import { pickLang } from '../labels';
import { getAuth, ensureFreshToken, SUPA_URL, SUPA_KEY } from '../auth';
import { suggSubmit, suggUploadImage } from '../sugg';
import { humanErr } from '../errs';

/* «مش لاقي عينتك؟ اقترحها»: الطالب اللي مش لاقي شريحة بيقترحها بالاسم العربي
   والإنجليزي وبأربع صور للمقاسات 4x و10x و40x و100x — الأربعة إجباريين.
   الصور بتروح لمخزن خاص (bucket مش عام)، والصف في جدول sample_suggestions
   بحالة pending لحد ما الإشراف يراجعها. */

const BUCKET = 'sample-suggestions';
const MAGS = [4, 10, 40, 100] as const;
const MAX_BYTES = 8 * 1024 * 1024;

type Mag = typeof MAGS[number];

export function SampleSuggest({ onClose }: { onClose: () => void }) {
    const L = (en: string, arabic: string) => pickLang(en, arabic);
    const session = getAuth();
    const [nameAr, setNameAr] = React.useState('');
    const [nameEn, setNameEn] = React.useState('');
    const [files, setFiles] = React.useState<Record<number, File | null>>({});
    const [err, setErr] = React.useState('');
    const [ok, setOk] = React.useState(false);
    const [busy, setBusy] = React.useState(false);
    const [progress, setProgress] = React.useState('');
    const [ref, setRef] = React.useState('');

    React.useEffect(() => {
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const key = (e: KeyboardEvent) => { if (e.key === 'Escape' && !busy) onClose(); };
        window.addEventListener('keydown', key);
        return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', key); };
    }, [onClose, busy]);

    const pick = (m: Mag, f: File | null) => {
        setErr('');
        if (f && !f.type.startsWith('image/')) { setErr(L('Every file has to be an image.', 'كل ملف لازم يكون صورة.')); return; }
        if (f && f.size > MAX_BYTES) { setErr(L('Each image must be smaller than 8 MB.', 'كل صورة لازم تكون أقل من ٨ ميجا.')); return; }
        setFiles((prev) => ({ ...prev, [m]: f }));
    };

    const upload = async (m: Mag, f: File, uid: string): Promise<string> => {
        const at = await ensureFreshToken();
        const ext = (f.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
        const path = `${uid}/${Date.now()}-${m}x.${ext}`;
        const r = await fetch(`${SUPA_URL}/storage/v1/object/${BUCKET}/${path}`, {
            method: 'POST',
            headers: { apikey: SUPA_KEY, Authorization: `Bearer ${at}`, 'Content-Type': f.type || 'image/jpeg', 'x-upsert': 'true' },
            body: f,
        });
        if (!r.ok) throw new Error(L(`The ${m}x image could not be uploaded.`, `صورة ${m}x ما اترفعتش.`));
        return path;
    };

    const submit = async () => {
        setErr('');
        if (!session) { setErr(L('Sign in first so we can tell you when your sample is published.', 'سجّل دخولك الأول عشان نقدر نقولك لما العينة تتنشر.')); return; }
        if (!nameAr.trim()) { setErr(L('Write the sample name in Arabic.', 'اكتب اسم العينة بالعربي.')); return; }
        if (!nameEn.trim()) { setErr(L('Write the sample name in English.', 'اكتب اسم العينة بالإنجليزي.')); return; }
        const missing = MAGS.filter((m) => !files[m]);
        if (missing.length) { setErr(L(`Four images are required — missing: ${missing.map((m) => `${m}x`).join(', ')}.`, `الأربع صور إجباريين — الناقص: ${missing.map((m) => `${m}x`).join('، ')}.`)); return; }
        setBusy(true);
        try {
            const uid = session.user.id;
            const paths: Record<string, string> = {};
            for (const m of MAGS) {
                setProgress(L(`Uploading the ${m}x image…`, `بيرفع صورة ${m}x…`));
                paths[`img_${m}x`] = await upload(m, files[m] as File, uid);
            }
            setProgress(L('Saving the suggestion…', 'بيحفظ الاقتراح…'));
            /* الصورة الأساسية بتروح لنفس مسار صور المقترحات (sugg/…) عشان تظهر
               كرابط في اللوحة، وباقي المقاسات بتتحفظ في وصف المقترح. */
            let attachment: string | null = null;
            const slug = (nameEn.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'sample').slice(0, 40);
            try {
                const k = await suggUploadImage(files[40] as File, `${slug}-40x`);
                /* لو المفتاح مش بالشكل اللي جدول المقترحات بيقبله، سيبنا Attachment_key فاضي
                   بدل ما الإرسال كله يفشل — مسارات الصور الأربعة محفوظة في الوصف. */
                attachment = /^sugg\/[0-9a-f-]{36}\/[a-z0-9-]+\.(jpg|jpeg|png|webp)$/.test(k) ? k : null;
            } catch { attachment = null; }
            const uname = (session.user as any)?.user_metadata?.full_name || (session.user as any)?.user_metadata?.name || nameEn.trim();
            const ref = await suggSubmit({
                title: `${nameAr.trim()} — ${nameEn.trim()}`.slice(0, 120),
                category: 'sample',
                target_section: 'Tools',
                description: [
                    `اقتراح عينة للمكتبة — Sample suggestion`,
                    `الاسم بالعربي: ${nameAr.trim()}`,
                    `الاسم بالإنجليزي: ${nameEn.trim()}`,
                    `صور المقاسات: 4× ${paths['img_4x']} | 10× ${paths['img_10x']} | 40× ${paths['img_40x']} | 100× ${paths['img_100x']}`,
                ].join('\n'),
                attachment_key: attachment,
                contact_name: String(uname).slice(0, 80),
                contact_email: session.user.email || '',
            });
            setRef(ref);
            setOk(true);
        } catch (e) {
            setErr(humanErr(e, L('The suggestion did not go through. Try again.', 'الاقتراح ما وصلش. جرّب تاني.')));
        }
        setProgress('');
        setBusy(false);
    };

    return createPortal(<div className="azu-viewer" role="dialog" aria-modal="true" aria-label={L('Suggest a sample', 'اقترح عينة')} dir="auto">
        <div className="azu-viewer-bar">
            <button type="button" className="azu-btn azu-btn-outline" onClick={onClose} disabled={busy}>{L('Close', 'إغلاق')}</button>
            <span className="azu-viewer-title">{L('Suggest a sample', 'اقترح عينة')}</span>
            <div className="azu-viewer-tools" />
        </div>
        <div className="azu-viewer-body">
            <div className="azu-suggest">
                {ok ? <div className="azu-suggest-done" role="status">
                    <h3>{L('Thank you — it is with the reviewers.', 'شكرًا، الاقتراح وصل للمراجعة.')}</h3>
                    <p>{L('We will look at it, and if it is accepted it appears in the slide library with your name on the credit line.', 'هنراجعه، ولو اتقبل هيظهر في مكتبة الشرائح ومكتوب اسمك في سطر المصدر.')}</p>
                    {ref && <p>{L('Your reference number: ', 'رقمك المرجعي: ')}<b dir="ltr">{ref}</b></p>}
                    <button type="button" className="azu-btn azu-btn-primary" onClick={onClose}>{L('Done', 'تم')}</button>
                </div> : <>
                    <p className="azu-suggest-lead">{L('Could not find your sample in the library? Suggest it with four photos, one for each magnification.', 'مش لاقي عينتك في المكتبة؟ اقترحها بأربع صور، صورة لكل تكبير.')}</p>
                    <label className="azu-field">
                        <span>{L('Sample name in Arabic', 'اسم العينة بالعربي')}</span>
                        <input className="azu-input" dir="rtl" value={nameAr} maxLength={120} onChange={(e) => setNameAr(e.target.value)} placeholder="مثال: بشرة بصلة" />
                    </label>
                    <label className="azu-field">
                        <span>{L('Sample name in English', 'اسم العينة بالإنجليزي')}</span>
                        <input className="azu-input" dir="ltr" value={nameEn} maxLength={120} onChange={(e) => setNameEn(e.target.value)} placeholder="Onion epidermis" />
                    </label>
                    <div className="azu-suggest-imgs">
                        {MAGS.map((m) => <label key={m} className="azu-field azu-suggest-img">
                            <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>{m}× {files[m] ? <b className="azu-suggest-ok">✓</b> : <b className="azu-suggest-req">*</b>}</span>
                            <input className="azu-input azu-suggest-file" id={`azu-suggest-${m}`} type="file" accept="image/*" onChange={(e) => pick(m, e.target.files?.[0] || null)} />
                            <label className="azu-btn azu-btn-outline azu-suggest-pick" htmlFor={`azu-suggest-${m}`}>{L('Choose image', 'اختر صورة')}</label>
                            {files[m] && <small dir="auto">{files[m]!.name}</small>}
                        </label>)}
                    </div>
                    {err && <p className="azu-admin-err" role="alert">{err}</p>}
                    {progress && <p className="azu-admin-note" role="status">{progress}</p>}
                    {!session && <p className="azu-admin-note">{L('You need an account to suggest a sample.', 'محتاج حساب عشان تقدر تقترح عينة.')} <Link to="/signin" onClick={onClose}>{L('Sign in', 'تسجيل الدخول')}</Link></p>}
                    <div className="azu-suggest-actions">
                        <button type="button" className="azu-btn azu-btn-primary" onClick={submit} disabled={busy}>{busy ? L('Sending…', 'بيبعت…') : L('Send the suggestion', 'ابعت الاقتراح')}</button>
                    </div>
                </>}
            </div>
        </div>
    </div>, document.body);
}
