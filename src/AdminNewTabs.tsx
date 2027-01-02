/* Admin panels for the two new tabs: the activities queue with its join
   requests, and the graduates queue with its contact inbox. The database owns
   every rule; these panels only send the call and show the answer. */
import React from 'react';
import { pickLang, cityLabel } from './labels';
import { useLang } from './i18n';
import { FACULTIES } from './data';
import { useAuth } from './auth';
import { rest } from './api';
import { myActivityPost, type ActivityPost } from './admin';
import {
    COMMITTEES, activitySave, activityStatus, activityReorder, joinList, joinDecide,
    alumniReview, alumniAdminAdd, contactList, contactDecide, newTabError, activityStatusText, joinStatusText,
    contactStatusText, committeeLabel, fmtDateTime, fmtDate, PURPOSE_LABELS,
    activityImageUrl, validateActivityImage, uploadActivityImage,
    type Activity, type ActivityStatus, type JoinRow, type ContactRow, type JoinMode,
} from './newtabs';
import { POSITIONS } from './AdminObservers';

const L = pickLang;
/* ٣١ ديسمبر: اسم المنصب من الصف نفسه (position)، مش استنتاج من صلاحيات النشر.
   قبل كده الأمين المساعد كان بيظهر باسم أمين اللجنة، والمقرر المساعد باسم المقرر. */
/* ٣١ ديسمبر: الاسم بيتاخد من نفس مصدر باقي الواجهة (POSITIONS فيه en وar)،
   فالواجهة الإنجليزية مبقيتش بتكتب «مقرر أسرة» جوه جملة إنجليزية. */
const postName = (post: { position?: string | null; scope: string }) => {
    const p = POSITIONS.find((x) => x.id === (post.position || ''));
    if (p) return L(p.en, p.ar);
    return post.scope === 'faculty' ? L('Family head', 'مقرر الأسرة') : L('Committee secretary', 'أمين اللجنة');
};
const facultyLabel = (id: string | null | undefined) => {
    const f = FACULTIES.find((x) => x.id === id);
    return f ? `${pickLang(f.en, f.ar)} - ${cityLabel(f.city)}` : (id || '');
};


const blank = {
    id: '', committee: 'scientific', title_en: '', title_ar: '', summary_en: '', summary_ar: '',
    body_en: '', body_ar: '', starts_at: '', ends_at: '', place: '', seats: '', join_mode: 'none' as JoinMode,
    join_url: '', all_day: false, is_online: false, meeting_url: '', contact_name: '', contact_email: '',
    is_shared: false,
    /* ٣١ ديسمبر: مفتاح صورة النشاط في نفس مخزن صور الأخبار (activities/…)، ووصفها. */
    cover_path: '', cover_alt: '',
};

const toLocal = (iso: string | null) => {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
/* نفس المُنسّق: التاريخ بلغة الواجهة، مش لغة المتصفح. */
const when = (iso: string | null) => fmtDateTime(iso);

export function AdminActivities() {
    useLang();
    const auth = useAuth();
    const isSuper = auth?.user.role === 'admin';
    const [fac, setFac] = React.useState<string>(auth?.user.faculty || 'boys-cairo');
    const [rows, setRows] = React.useState<Activity[] | null>(null);
    const [err, setErr] = React.useState('');
    const [msg, setMsg] = React.useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
    const [busy, setBusy] = React.useState('');
    const [form, setForm] = React.useState({ ...blank });
    const [openForm, setOpenForm] = React.useState(false);
    const [note, setNote] = React.useState('');
    const [reqFor, setReqFor] = React.useState<number | null>(null);
    const [reqs, setReqs] = React.useState<JoinRow[] | null>(null);
    /* ٢٨ ديسمبر: منصب الأنشطة. أمين اللجنة بيشوف لجنته بس والأزرار اللي منصبه
       مسموح له بيها؛ مقرر الأسرة بيشوف كل اللجان؛ السوبر أدمن post = null. */
    const [post, setPost] = React.useState<ActivityPost | null>(null);
    React.useEffect(() => {
        let dead = false;
        myActivityPost(auth?.user.email).then((p) => { if (!dead) setPost(p); }).catch(() => setPost(null));
        return () => { dead = true; };
    }, []);
    /* ٣١ ديسمبر: اللوحة بتفتح على كلية المنصب نفسه، مش على كلية حساب المشرف.
       لو الاتنين مختلفين، صاحب المنصب كان بيشوف كلية غلط أول ما يفتح. */
    React.useEffect(() => { if (post?.faculty && post.faculty !== fac) setFac(post.faculty); }, [post?.faculty]);
    const myCommittees = post && post.scope === 'committee' && post.committee
        ? COMMITTEES.filter((c) => c.id === post.committee) : COMMITTEES;
    const allowPublish = !post || post.publish;
    const allowReview = !post || post.review;
    const allowCreate = !post || post.create;
    /* الصفوف اللي المنصب بيسمح بشوفتها: أمين اللجنة بيشوف لجنته بس. */
    const shown = rows === null ? null
        : (post && post.scope === 'committee' && post.committee ? rows.filter((r) => r.committee === post.committee) : rows);

    const load = React.useCallback(async (f: string) => {
        setRows(null); setErr('');
        try {
            const r = await rest(`/activities?select=id,faculty,committee,title_en,title_ar,summary_en,summary_ar,body_en,body_ar,starts_at,ends_at,all_day,place,is_online,meeting_url,seats,join_mode,join_url,contact_name,contact_email,status,review_note,sort_order,owner_id,cover_path,cover_alt,created_at&faculty=eq.${f}&deleted_at=is.null&order=committee.asc,sort_order.asc&limit=200`);
            const j = await r.json() as Activity[];
            setRows(Array.isArray(j) ? j : []);
        } catch (e) { setErr(newTabError(e)); }
    }, []);

    React.useEffect(() => { if (auth) load(fac); }, [auth?.user.id, fac, load]);

    const act = async (key: string, fn: () => Promise<unknown>, okText: string) => {
        setBusy(key); setMsg(null);
        try { await fn(); setMsg({ kind: 'ok', text: okText }); await load(fac); if (reqFor) await openReqs(reqFor); }
        catch (e) { setMsg({ kind: 'err', text: newTabError(e) }); }
        finally { setBusy(''); }
    };

    const openReqs = async (id: number) => {
        setReqFor(id); setReqs(null);
        try { setReqs(await joinList(id)); } catch (e) { setMsg({ kind: 'err', text: newTabError(e) }); setReqs([]); }
    };

    const edit = (a: Activity) => {
        setForm({
            id: String(a.id), committee: a.committee, title_en: a.title_en, title_ar: a.title_ar || '',
            summary_en: a.summary_en || '', summary_ar: a.summary_ar || '', body_en: a.body_en || '', body_ar: a.body_ar || '',
            starts_at: toLocal(a.starts_at), ends_at: toLocal(a.ends_at), place: a.place || '',
            seats: a.seats === null ? '' : String(a.seats), join_mode: a.join_mode, join_url: a.join_url || '',
            all_day: a.all_day, is_online: a.is_online, meeting_url: a.meeting_url || '',
            contact_name: a.contact_name || '', contact_email: a.contact_email || '',
            is_shared: a.is_shared, cover_path: a.cover_path || '', cover_alt: a.cover_alt || '',
        });
        setOpenForm(true); setMsg(null);
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        const payload: Record<string, unknown> = {
            id: form.id ? Number(form.id) : null,
            faculty: fac, committee: form.committee,
            title_en: form.title_en.trim(), title_ar: form.title_ar.trim() || null,
            summary_en: form.summary_en.trim() || null, summary_ar: form.summary_ar.trim() || null,
            body_en: form.body_en.trim() || null, body_ar: form.body_ar.trim() || null,
            starts_at: form.starts_at || null, ends_at: form.ends_at || null,
            place: form.place.trim() || null, seats: form.seats ? Number(form.seats) : null,
            join_mode: form.join_mode, join_url: form.join_url.trim() || null,
            all_day: form.all_day, is_online: form.is_online, meeting_url: form.meeting_url.trim() || null,
            contact_name: form.contact_name.trim() || null, contact_email: form.contact_email.trim() || null,
            is_shared: form.is_shared, cover_path: form.cover_path || null, cover_alt: form.cover_alt.trim() || null,
        };
        act('save', async () => {
            const r = await activitySave(payload);
            setForm({ ...blank, committee: form.committee });
            setOpenForm(false);
            /* ٣١ ديسمبر: الرسالة بتظهر فوق التاب، والفورم تحت — بنرجّع الصفحة لفوق
               عشان المشرف يشوف التأكيد. (كانت بعد return فمكانتش بتتنفّذ أصلًا.) */
            window.scrollTo({ top: 0, behavior: 'smooth' });
            return r;
        }, L('Activity saved as a draft.', 'النشاط اتحفظ كمسودة.'));
    };

    /* ٣١ ديسمبر: صورة النشاط — نفس قواعد صور الأخبار بالحرف (JPG/PNG/WebP · ٣ ميجا)،
       وبتتحفظ في نفس المخزن تحت activities/. اللي بيتحفظ في الصف هو المفتاح. */
    const pickCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const f = e.target.files && e.target.files[0];
        e.target.value = '';
        if (!f) return;
        const bad = validateActivityImage(f);
        if (bad) { setMsg({ kind: 'err', text: bad }); return; }
        setBusy('img'); setMsg(null);
        try {
            const key = await uploadActivityImage(f, fac);
            setForm((cur) => ({ ...cur, cover_path: key }));
        } catch (ex) { setMsg({ kind: 'err', text: newTabError(ex) }); }
        finally { setBusy(''); }
    };

    const move = (a: Activity, dir: -1 | 1) => {
        const list = (rows || []).filter((x) => x.committee === a.committee && x.status === a.status).map((x) => x.id);
        const i = list.indexOf(a.id); const j = i + dir;
        if (i < 0 || j < 0 || j >= list.length) return;
        [list[i], list[j]] = [list[j], list[i]];
        return act(`mv${a.id}`, () => activityReorder(fac, a.committee, list), L('Order saved.', 'الترتيب اتحفظ.'));
    };

    const decide = (a: Activity, status: ActivityStatus) => {
        const needsNote = status === 'rejected';
        if (needsNote && !note.trim()) { setMsg({ kind: 'err', text: L('Write the reason for rejecting first.', 'اكتب سبب الرفض الأول.') }); return; }
        return act(`st${a.id}`, () => activityStatus(a.id, status, needsNote ? note : undefined), L('Status updated.', 'الحالة اتحدثت.'));
    };

    /* ٣١ ديسمبر: إشعار «نشاط مستني مراجعتك» بيفتح التاب على النشاط نفسه (?act=ID)،
       فبننزّل على الصف ونعلّمه لحظة. النداء بيجي كمان من حدث جرس الإدارة لو
       اللوحة مفتوحة أصلاً. */
    React.useEffect(() => {
        const focusAct = (id: string) => {
            const el = document.getElementById(`act-${id}`);
            if (!el) return;
            el.scrollIntoView({ block: 'center' });
            el.style.outline = '2px solid var(--azu-accent, #0f766e)';
            el.style.outlineOffset = '2px';
            el.style.borderRadius = '12px';
            window.setTimeout(() => { el.style.outline = ''; el.style.outlineOffset = ''; }, 4000);
        };
        const fromUrl = new URLSearchParams(window.location.search).get('act');
        if (fromUrl) window.setTimeout(() => focusAct(fromUrl), 300);
        const onGoto = (e: Event) => {
            const d = (e as CustomEvent).detail as { tab?: string; act?: number } | undefined;
            if (!d || !d.act) return;
            /* ٣١ ديسمبر: لو اللوحة مفتوحة أصلاً، التاب بيتغيّر بالحدث والصفوف بتترسم
               بعده — فبنحاول كذا مرة بدل محاولة واحدة قبل ما الصف يكون موجود. */
            let tries = 0;
            const tick = () => {
                if (document.getElementById(`act-${d.act}`)) { focusAct(String(d.act)); return; }
                if (++tries < 12) window.setTimeout(tick, 300);
            };
            window.setTimeout(tick, 300);
        };
        window.addEventListener('azu-admin-goto', onGoto);
        return () => window.removeEventListener('azu-admin-goto', onGoto);
    }, [rows]);

    return <div className="azu-comm-admin">
        <h3 className="azu-admin-h">{L('Student activities', 'الأنشطة الطلابية')}</h3>
        <p className="azu-admin-note">{L(
            'You write an activity, send it for review, and it shows to students after it is published. Seats and the join mode decide whether students can ask to join.',
            'بتكتب النشاط، وتبعته للمراجعة، وبيظهر للطلبة بعد النشر. المقاعد وطريقة الانضمام هما اللي بيحددوا إذا كان الطالب يقدر يطلب الانضمام.',
        )}</p>
        {post && <p className="azu-admin-note" style={{ fontWeight: 600 }}>
            {post.scope === 'committee'
                ? L(`Your position: secretary of the ${post.committee ? committeeLabel(post.committee) : ''}. You see and manage that committee only.`,
                    `منصبك: ${postName(post)}. بتشوف وتدير ${post.committee ? committeeLabel(post.committee) : 'لجنتك'} دي بس.`)
                : L(`Your position: ${postName(post)}. You manage every committee in the faculty.`,
                    `منصبك: ${postName(post)}. بتدير كل لجان الكلية.`)}
        </p>}

        {isSuper && <label className="azu-field">{L('Faculty', 'الكلية')}
            <select className="azu-input" value={fac} onChange={(e) => setFac(e.target.value)}>
                {FACULTIES.map((f) => <option key={f.id} value={f.id}>{facultyLabel(f.id)}</option>)}
            </select>
        </label>}
        {!isSuper && <p className="azu-admin-note"><b>{facultyLabel(fac)}</b></p>}

        {msg && (msg.kind === 'ok' ? <p className="azu-admin-note" role="status">{msg.text}</p> : <p className="azu-admin-err" role="alert">{msg.text}</p>)}
        {err && <div className="azu-comm-card is-error" role="alert">
            <h3 className="azu-comm-h">{L('This panel is for the faculty supervisor', 'اللوحة دي لمشرف الكلية')}</h3>
            <p className="azu-comm-p">{err}</p>
        </div>}

        {!err && <>
            {allowCreate && <button type="button" className="azu-cbtn primary" onClick={() => { setForm({ ...blank, committee: myCommittees[0]?.id || blank.committee }); setOpenForm(!openForm); }}>
                {openForm ? L('Close the form', 'اقفل الفورم') : L('Add an activity', 'أضف نشاط')}
            </button>}

            {openForm && <form className="azu-comm-form" onSubmit={submit}>
                <h4 className="azu-comm-formh">{form.id ? L('Edit activity', 'تعديل نشاط') : L('New activity', 'نشاط جديد')}</h4>
                <div className="azu-comm-formgrid">
                    <label className="azu-field">{L('Committee', 'اللجنة')}
                        <select className="azu-input" value={form.committee} onChange={(e) => setForm({ ...form, committee: e.target.value })}>
                            {myCommittees.map((c) => <option key={c.id} value={c.id}>{L(c.en, c.ar)}</option>)}
                        </select>
                    </label>
                    <label className="azu-field">{L('Title (English)', 'العنوان (إنجليزي)')}<input className="azu-input" dir="ltr" value={form.title_en} onChange={(e) => setForm({ ...form, title_en: e.target.value })} required maxLength={140} /></label>
                    <label className="azu-field">{L('Title (Arabic)', 'العنوان (عربي)')}<input className="azu-input" value={form.title_ar} onChange={(e) => setForm({ ...form, title_ar: e.target.value })} maxLength={140} /></label>
                    <label className="azu-field">{L('Starts', 'يبدأ')}<input className="azu-input" dir="ltr" type="datetime-local" value={form.starts_at} onChange={(e) => setForm({ ...form, starts_at: e.target.value })} /></label>
                    <label className="azu-field">{L('Ends (optional)', 'ينتهي (اختياري)')}<input className="azu-input" dir="ltr" type="datetime-local" value={form.ends_at} onChange={(e) => setForm({ ...form, ends_at: e.target.value })} /></label>
                    <label className="azu-field">{L('Place', 'المكان')}<input className="azu-input" value={form.place} onChange={(e) => setForm({ ...form, place: e.target.value })} maxLength={120} /></label>
                    <label className="azu-field">{L('Seats (empty = open)', 'المقاعد (فاضي = مفتوح)')}<input className="azu-input" dir="ltr" inputMode="numeric" value={form.seats} onChange={(e) => setForm({ ...form, seats: e.target.value.replace(/[^0-9]/g, '') })} maxLength={4} /></label>
                    <label className="azu-field">{L('Joining', 'طريقة الانضمام')}
                        <select className="azu-input" value={form.join_mode} onChange={(e) => setForm({ ...form, join_mode: e.target.value as JoinMode })}>
                            <option value="none">{L('No joining', 'بدون انضمام')}</option>
                            <option value="request">{L('Students ask to join', 'الطلبة تطلب الانضمام')}</option>
                            <option value="link">{L('A group link', 'لينك جروب')}</option>
                        </select>
                    </label>
                    {form.join_mode === 'link' && <label className="azu-field">{L('Group link', 'لينك الجروب')}<input className="azu-input" dir="ltr" value={form.join_url} onChange={(e) => setForm({ ...form, join_url: e.target.value })} maxLength={300} /></label>}
                    <label className="azu-field">{L('Contact name', 'اسم المسؤول')}<input className="azu-input" value={form.contact_name} onChange={(e) => setForm({ ...form, contact_name: e.target.value })} maxLength={80} /></label>
                    <label className="azu-field">{L('Contact email', 'إيميل المسؤول')}<input className="azu-input" dir="ltr" value={form.contact_email} onChange={(e) => setForm({ ...form, contact_email: e.target.value })} maxLength={120} /></label>
                </div>
                <label className="azu-field" style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                    <input type="checkbox" checked={form.is_shared} onChange={(e) => setForm({ ...form, is_shared: e.target.checked })} />
                    <span>{L('A shared activity: it shows to students of every faculty (joint events only).',
                        'نشاط مشترك: بيظهر لطلبة كل الكليات (للفعاليات المشتركة بس).')}</span>
                </label>
                <label className="azu-field">{L('Summary (English, at least 20 characters)', 'الملخص (إنجليزي، ٢٠ حرف على الأقل)')}
                    <textarea className="azu-input" dir="ltr" rows={2} value={form.summary_en} onChange={(e) => setForm({ ...form, summary_en: e.target.value })} maxLength={400} />
                </label>
                <label className="azu-field">{L('Summary (Arabic)', 'الملخص (عربي)')}
                    <textarea className="azu-input" rows={2} value={form.summary_ar} onChange={(e) => setForm({ ...form, summary_ar: e.target.value })} maxLength={400} />
                </label>
                <label className="azu-field">{L('Full description (English)', 'الوصف الكامل (إنجليزي)')}
                    <textarea className="azu-input" dir="ltr" rows={4} value={form.body_en} onChange={(e) => setForm({ ...form, body_en: e.target.value })} maxLength={4000} />
                </label>
                <label className="azu-field">{L('Full description (Arabic)', 'الوصف الكامل (عربي)')}
                    <textarea className="azu-input" rows={4} value={form.body_ar} onChange={(e) => setForm({ ...form, body_ar: e.target.value })} maxLength={4000} />
                </label>
                <p className="azu-comm-fine">{L(
                    'This is what the activity page shows under the summary. The summary is the one-line version on the card.',
                    'ده اللي صفحة النشاط بتعرضه تحت الملخص. الملخص هو السطر اللي على الكارت.',
                )}</p>
                <label className="azu-field">{L('Activity image (optional)', 'صورة النشاط (اختياري)')}
                    <input className="azu-input" type="file" accept="image/jpeg,image/png,image/webp" disabled={busy === 'img'} onChange={pickCover} />
                </label>
                <p className="azu-comm-fine">{L(
                    'JPG, PNG or WebP, up to 3 MB. It shows on the activity card and at the top of its page.',
                    'JPG أو PNG أو WebP، لحد ٣ ميجابايت. بتظهر على كارت النشاط وفي أول صفحته.',
                )}</p>
                {form.cover_path && <>
                    <label className="azu-field">{L('Image description (required with the image)', 'وصف الصورة (إجباري مع الصورة)')}
                        <input className="azu-input" value={form.cover_alt} onChange={(e) => setForm({ ...form, cover_alt: e.target.value })} maxLength={200} />
                    </label>
                    <p className="azu-comm-fine">{L(
                        'One short sentence that describes the image for someone who cannot see it.',
                        'سطر قصير بيوصف الصورة لحد مش شايفها.',
                    )}</p>
                </>}
                {form.cover_path && <div className="azu-comm-rowhead" style={{ alignItems: 'center', gap: 10 }}>
                    <img className="azu-news-img" style={{ maxWidth: 240, borderRadius: 10 }} src={activityImageUrl(form.cover_path)} alt={form.cover_alt} />
                    <button type="button" className="azu-cbtn sm" disabled={busy === 'img'} onClick={() => setForm({ ...form, cover_path: '', cover_alt: '' })}>
                        {L('Remove the image', 'شيل الصورة')}
                    </button>
                </div>}
                {(busy === 'save' || !form.title_en.trim() || (!!form.cover_path && !form.cover_alt.trim())) && <p className="azu-admin-err" role="alert" style={{ marginBottom: 6 }}>
                    {L('Still needed: ', 'لسه ناقص: ')}{[
                        !form.title_en.trim() && L('the English title', 'العنوان بالإنجليزي'),
                        !!form.cover_path && !form.cover_alt.trim() && L('the image description', 'وصف الصورة'),
                    ].filter(Boolean).join(L(' · ', ' · '))}
                </p>}
                <button type="submit" className="azu-cbtn primary" disabled={busy === 'save' || !form.title_en.trim() || (!!form.cover_path && !form.cover_alt.trim())}>
                    {busy === 'save' ? L('Saving…', 'بيحفظ…') : L('Save as draft', 'احفظ كمسودة')}
                </button>
                <p className="azu-comm-fine">{L('A published activity needs a start time, a place and a summary of 20 characters or more.',
                    'النشاط المنشور محتاج وقت بداية ومكان وملخص ٢٠ حرف أو أكتر.')}</p>
            </form>}

            {/* حقل «سبب الرفض» مالوش لازمة لحد مالوش حق الرفض: أمين اللجنة اللي
                صلاحيته نشر وتعديل بس كان بيشوفه. */}
            {allowReview && <label className="azu-field">{L('Reason for rejecting (used when you reject)', 'سبب الرفض (بيتسخدم وقت الرفض)')}
                <input className="azu-input" value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} />
            </label>}

            {rows === null && <p className="azu-admin-note" role="status">{L('Loading…', 'بيحمّل…')}</p>}
            {shown !== null && shown.length === 0 && <div className="azu-comm-card is-quiet">
                <h3 className="azu-comm-h">{post && post.scope === 'committee' ? L('No activities in your committee yet', 'لسه مفيش أنشطة في لجنتك') : L('No activities in this faculty yet', 'لسه مفيش أنشطة في الكلية دي')}</h3>
                <p className="azu-comm-p">{L('Add the first one above. Students see nothing until it is published.',
                    'ضيف أول نشاط فوق. الطلبة مش بيشوفوا حاجة لحد النشر.')}</p>
            </div>}

            {rows !== null && COMMITTEES.map((c) => {
                const list = (shown || []).filter((r) => r.committee === c.id);
                if (!list.length) return null;
                return <div key={c.id} className="azu-comm-block">
                    <h4 className="azu-comm-formh">{L(c.en, c.ar)}</h4>
                    {list.map((a, i) => <div key={a.id} id={`act-${a.id}`} className="azu-comm-row">
                        <div className="azu-comm-rowhead">
                            {a.cover_path && <img className="azu-news-img" style={{ width: 64, height: 40, objectFit: 'cover', borderRadius: 8 }} src={activityImageUrl(a.cover_path)} alt={a.cover_alt || ''} loading="lazy" />}
                            <span className="azu-comm-label sm">{L(a.title_en, a.title_ar || a.title_en)}</span>
                            <span className={`azu-comm-pill is-${a.status === 'published' ? 'open' : a.status === 'rejected' ? 'full' : 'paused'}`}>{activityStatusText(a.status)}</span>
                            {a.is_shared && <span className="azu-comm-pill is-paused">{L('Shared', 'مشترك')}</span>}
                            {a.starts_at && <span className="azu-comm-count azu-date">{when(a.starts_at)}</span>}
                        </div>
                        {a.review_note && <p className="azu-comm-fine">{L('Review note', 'ملاحظة المراجعة')}: {a.review_note}</p>}
                        <div className="azu-comm-rowacts">
                            <button type="button" className="azu-cbtn sm" onClick={() => edit(a)}>{L('Edit', 'تعديل')}</button>
                            {(a.status === 'draft' || a.status === 'rejected') && <button type="button" className="azu-cbtn sm" disabled={busy === `st${a.id}`} onClick={() => a.status === 'rejected'
                                /* المرفوض لازم يرجع مسودة الأول: الـtrigger مسموح له draft/archived بس. */
                                ? act(`st${a.id}`, async () => { await activityStatus(a.id, 'draft'); return activityStatus(a.id, 'pending'); }, L('Status updated.', 'الحالة اتحدثت.'))
                                : decide(a, 'pending')}>{L('Send for review', 'ابعت للمراجعة')}</button>}
                            {/* ٣١ ديسمبر: صاحب النشاط المرفوض بيرجّعه مسودة بنفسه ويعدّل ويبعت تاني — من غير صلاحية نشر. */}
                            {a.status === 'rejected' && <button type="button" className="azu-cbtn sm" disabled={busy === `st${a.id}`} onClick={() => decide(a, 'draft')}>{L('Back to draft', 'إرجاع للمسودة')}</button>}
                            {allowPublish && (a.status === 'pending' || a.status === 'draft') && <button type="button" className="azu-cbtn sm primary" disabled={busy === `st${a.id}`} onClick={() => decide(a, 'published')}>{L('Publish', 'انشر')}</button>}
                            {allowReview && a.status === 'pending' && <button type="button" className="azu-cbtn sm danger" disabled={busy === `st${a.id}`} onClick={() => decide(a, 'rejected')}>{L('Reject', 'ارفض')}</button>}
                            {/* بند ٣: الأرشفة متاحة للحالات اللي ليها معنى، ومنها «مستني موافقة». */}
                            {allowPublish && (a.status === 'published' || a.status === 'pending') && <button type="button" className="azu-cbtn sm" disabled={busy === `st${a.id}`} onClick={() => decide(a, 'archived')}>{L('Archive', 'أرشف')}</button>}
                            {a.join_mode === 'request' && <button type="button" className="azu-cbtn sm" onClick={() => openReqs(a.id)}>{L('Join requests', 'طلبات الانضمام')}</button>}
                            {i > 0 && <button type="button" className="azu-cbtn sm ghost" aria-label={L('Move up', 'حرّك لفوق')} disabled={busy === `mv${a.id}`} onClick={() => move(a, -1)}>↑</button>}
                            {i < list.length - 1 && <button type="button" className="azu-cbtn sm ghost" aria-label={L('Move down', 'حرّك لتحت')} disabled={busy === `mv${a.id}`} onClick={() => move(a, 1)}>↓</button>}
                        </div>
                        {reqFor === a.id && <div className="azu-comm-inline" style={{ display: 'block' }}>
                            <h4 className="azu-comm-formh">{L('Join requests', 'طلبات الانضمام')}</h4>
                            {reqs === null && <p className="azu-admin-note">{L('Loading…', 'بيحمّل…')}</p>}
                            {reqs && reqs.length === 0 && <p className="azu-admin-note">{L('No requests yet.', 'لسه مفيش طلبات.')}</p>}
                            {reqs && reqs.map((r) => <div key={r.id} className="azu-comm-row">
                                <div className="azu-comm-rowhead">
                                    <span className="azu-comm-label sm">{r.full_name || r.email || r.profile_id}</span>
                                    <span className={`azu-comm-pill is-${r.status === 'approved' ? 'open' : r.status === 'pending' ? 'paused' : 'full'}`}>{joinStatusText(r.status)}</span>
                                    {r.year && <span className="azu-comm-count" dir="ltr">{L('Year', 'سنة')} {r.year}</span>}
                                </div>
                                {r.note && <p className="azu-comm-fine">{r.note}</p>}
                                {r.status === 'pending' && <div className="azu-comm-rowacts">
                                    <button type="button" className="azu-cbtn sm primary" disabled={busy === `jd${r.id}`} onClick={() => act(`jd${r.id}`, () => joinDecide(r.id, 'approved'), L('Approved.', 'اتقبل.'))}>{L('Approve', 'اقبل')}</button>
                                    <button type="button" className="azu-cbtn sm" disabled={busy === `jd${r.id}`} onClick={() => act(`jd${r.id}`, () => joinDecide(r.id, 'waitlisted'), L('Moved to the waiting list.', 'اتحول لقايمة الانتظار.'))}>{L('Waiting list', 'قايمة انتظار')}</button>
                                    <button type="button" className="azu-cbtn sm danger" disabled={busy === `jd${r.id}`} onClick={() => act(`jd${r.id}`, () => joinDecide(r.id, 'rejected'), L('Rejected.', 'اترفض.'))}>{L('Reject', 'ارفض')}</button>
                                </div>}
                            </div>)}
                        </div>}
                    </div>)}
                </div>;
            })}
        </>}
    </div>;
}

interface AlumniAdminRow {
    id: number; full_name: string; faculty: string; department: string | null; grad_year: number | null;
    job_title: string | null; employer: string | null; email: string; status: ActivityStatus;
    review_note: string | null; created_at: string;
}

const emptyAdd = { full_name: '', full_name_ar: '', full_name_en: '', department: '', grad_year: '', job_title: '', employer: '', city: '', email: '' };

/* الأعمدة اللي الاستيراد بيفهمها. الترتيب هو نفس ترتيب الشيت، والعمود اللي
   مش موجود بيفضل فاضي — عشان ملف جاي من Excel يشتغل من غير تعديل. */
const CSV_COLS = ['full_name', 'faculty', 'department', 'grad_year', 'job_title', 'employer', 'city', 'email'];
const CSV_ALIAS: Record<string, string> = {
    name: 'full_name', full_name: 'full_name', 'الاسم': 'full_name',
    faculty: 'faculty', 'الكلية': 'faculty',
    department: 'department', 'القسم': 'department',
    grad_year: 'grad_year', graduation_year: 'grad_year', year: 'grad_year', 'سنة التخرج': 'grad_year',
    job_title: 'job_title', job: 'job_title', title: 'job_title', 'المسمى': 'job_title', 'المسمى الوظيفي': 'job_title',
    employer: 'employer', company: 'employer', 'جهة العمل': 'employer', 'الشركة': 'employer',
    city: 'city', 'المدينة': 'city',
    email: 'email', 'الإيميل': 'email', 'الايميل': 'email',
};
const FAC_ALIAS: Record<string, string> = (() => {
    const m: Record<string, string> = {};
    for (const f of FACULTIES) { m[f.id.toLowerCase()] = f.id; m[f.en.toLowerCase()] = f.id; m[f.ar] = f.id; }
    return m;
})();
const facultyOf = (v: string) => FAC_ALIAS[(v || '').trim().toLowerCase()] || FAC_ALIAS[(v || '').trim()] || '';

function parseCsv(text: string): Record<string, string>[] {
    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l !== '');
    if (!lines.length) return [];
    const cellsOf = (l: string) => l.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
    const head = cellsOf(lines[0]).map((h) => CSV_ALIAS[h.toLowerCase().replace(/\s+/g, '_')] || '');
    const hasHead = head.filter(Boolean).length >= 2;
    const map = hasHead ? head : CSV_COLS;
    return lines.slice(hasHead ? 1 : 0).map((l) => {
        const cells = cellsOf(l);
        const o: Record<string, string> = {};
        map.forEach((col, i) => { if (col) o[col] = cells[i] || ''; });
        return o;
    });
}

export function AdminAlumni() {
    useLang();
    const auth = useAuth();
    const isSuper = auth?.user.role === 'admin';
    const [fac, setFac] = React.useState<string>(auth?.user.faculty || 'boys-cairo');
    const [rows, setRows] = React.useState<AlumniAdminRow[] | null>(null);
    const [err, setErr] = React.useState('');
    const [msg, setMsg] = React.useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
    const [busy, setBusy] = React.useState('');
    const [note, setNote] = React.useState('');
    const [inboxFor, setInboxFor] = React.useState<number | null>(null);
    const [inbox, setInbox] = React.useState<ContactRow[] | null>(null);
    const [showAdd, setShowAdd] = React.useState(false);
    const [addForm, setAddForm] = React.useState({ ...emptyAdd });
    const [consent, setConsent] = React.useState(false);
    const [csvText, setCsvText] = React.useState('');
    const [csvBusy, setCsvBusy] = React.useState('');
    const [csvReport, setCsvReport] = React.useState<{ ok: number; bad: string[] } | null>(null);

    const load = React.useCallback(async (f: string) => {
        setRows(null); setErr('');
        try {
            const r = await rest(`/alumni_profiles?select=id,full_name,faculty,department,grad_year,job_title,employer,email,status,review_note,created_at&faculty=eq.${f}&deleted_at=is.null&order=created_at.desc&limit=200`);
            const j = await r.json() as AlumniAdminRow[];
            setRows(Array.isArray(j) ? j : []);
        } catch (e) { setErr(newTabError(e)); }
    }, []);

    React.useEffect(() => { if (auth) load(fac); }, [auth?.user.id, fac, load]);

    const act = async (key: string, fn: () => Promise<unknown>, okText: string) => {
        setBusy(key); setMsg(null);
        try { await fn(); setMsg({ kind: 'ok', text: okText }); await load(fac); if (inboxFor) await openInbox(inboxFor); }
        catch (e) { setMsg({ kind: 'err', text: newTabError(e) }); }
        finally { setBusy(''); }
    };

    const openInbox = async (id: number) => {
        setInboxFor(id); setInbox(null);
        try { setInbox(await contactList(id)); } catch (e) { setMsg({ kind: 'err', text: newTabError(e) }); setInbox([]); }
    };

    const decide = (row: AlumniAdminRow, status: ActivityStatus) => {
        if (status === 'rejected' && !note.trim()) { setMsg({ kind: 'err', text: L('Write the reason for rejecting first.', 'اكتب سبب الرفض الأول.') }); return; }
        return act(`r${row.id}`, () => alumniReview(row.id, status, status === 'rejected' ? note : undefined), L('Profile updated.', 'الملف اتحدث.'));
    };

    const needConsent = () => { setMsg({ kind: 'err', text: L('Confirm that the graduate agreed to be listed first.', 'أكّد إن الخريج موافق على ظهور اسمه الأول.') }); };

    const submitAdd = (e: React.FormEvent) => {
        e.preventDefault();
        if (!consent) { needConsent(); return; }
        act('add', async () => {
            const ar = addForm.full_name_ar.trim(); const en = addForm.full_name_en.trim();
            const res = await alumniAdminAdd({
                full_name: addForm.full_name.trim(), faculty: fac, department: addForm.department || null,
                grad_year: addForm.grad_year ? Number(addForm.grad_year) : null,
                job_title: addForm.job_title || null, employer: addForm.employer || null,
                city: addForm.city || null, email: addForm.email.trim(), consent: true,
                /* BUG-009: الاسم بلغتين بيتكتب جوه نفس الـRPC — كان PATCH مباشر على
                   alumni_profiles وده مرفوض بـRLS (مفيش سياسة UPDATE للجدول). */
                full_name_ar: ar, full_name_en: en,
            });
            setAddForm({ ...emptyAdd });
        }, L('Added as a draft. Publish it from the list below.', 'اتضاف كمسودة. انشره من القائمة تحت.'));
    };

    const importCsv = async () => {
        const list = parseCsv(csvText);
        if (!list.length) { setMsg({ kind: 'err', text: L('Paste the CSV lines first.', 'الصق سطور CSV الأول.') }); return; }
        if (!consent) { needConsent(); return; }
        setCsvBusy('csv'); setCsvReport(null); setMsg(null);
        let ok = 0; const bad: string[] = [];
        for (const r of list) {
            const label = r.full_name || r.email || L('(no name)', '(بدون اسم)');
            if (!r.full_name || !r.email) { bad.push(`${label}: ${L('name and email are required', 'الاسم والإيميل مطلوبين')}`); continue; }
            try {
                await alumniAdminAdd({
                    full_name: r.full_name, faculty: facultyOf(r.faculty || '') || fac,
                    department: r.department || null, grad_year: r.grad_year ? Number(r.grad_year) : null,
                    job_title: r.job_title || null, employer: r.employer || null, city: r.city || null,
                    email: r.email, consent: true,
                });
                ok += 1;
            } catch (e) { bad.push(`${label}: ${newTabError(e)}`); }
        }
        setCsvBusy(''); setCsvReport({ ok, bad }); await load(fac);
    };

    const groups: { key: string; en: string; ar: string; list: AlumniAdminRow[] }[] = [
        { key: 'pending', en: 'Waiting for review', ar: 'مستنيين المراجعة', list: (rows || []).filter((r) => r.status === 'pending' || r.status === 'draft') },
        { key: 'published', en: 'Published', ar: 'منشورين', list: (rows || []).filter((r) => r.status === 'published') },
        { key: 'rejected', en: 'Rejected or archived', ar: 'مرفوضين أو مؤرشفين', list: (rows || []).filter((r) => r.status === 'rejected' || r.status === 'archived') },
    ];

    return <div className="azu-comm-admin">
        <h3 className="azu-admin-h">{L('Graduates', 'الخريجين')}</h3>
        <p className="azu-admin-note">{L(
            'A graduate registers with their own email and confirms it. The profile shows to students only after you publish it, and only the fields they allowed.',
            'الخريج بيسجّل بإيميله وأكّده. الملف بيظهر للطلبة بعد ما تنشره، وبيظهر بس الحقول اللي سمح بيها.',
        )}</p>

        {isSuper && <label className="azu-field">{L('Faculty', 'الكلية')}
            <select className="azu-input" value={fac} onChange={(e) => setFac(e.target.value)}>
                {FACULTIES.map((f) => <option key={f.id} value={f.id}>{facultyLabel(f.id)}</option>)}
            </select>
        </label>}
        {!isSuper && <p className="azu-admin-note"><b>{facultyLabel(fac)}</b></p>}

        {msg && (msg.kind === 'ok' ? <p className="azu-admin-note" role="status">{msg.text}</p> : <p className="azu-admin-err" role="alert">{msg.text}</p>)}
        {err && <div className="azu-comm-card is-error" role="alert">
            <h3 className="azu-comm-h">{L('This panel is for the faculty supervisor', 'اللوحة دي لمشرف الكلية')}</h3>
            <p className="azu-comm-p">{err}</p>
        </div>}

        {!err && <>
            <label className="azu-field">{L('Reason for rejecting (used when you reject)', 'سبب الرفض (بيتسخدم وقت الرفض)')}
                <input className="azu-input" value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} />
            </label>

            {rows === null && <p className="azu-admin-note" role="status">{L('Loading…', 'بيحمّل…')}</p>}

            <div className="azu-comm-block">
                <h4 className="azu-comm-formh">{L('Add graduates yourself', 'ضيف خريجين بنفسك')}</h4>
                <p className="azu-admin-note">{L(
                    'For graduates who have no account on the site yet. What you add lands as a draft and shows in the list below; publish it there when you are ready.',
                    'للخريجين اللي لسه معملوش حساب على الموقع. اللي بتضيفه بيتحفظ كمسودة وبيبان في القائمة تحت، وتنشره من هناك لما تكون جاهز.',
                )}</p>
                <label className="azu-field" style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                    <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
                    <span>{L('I confirm each graduate agreed to have their name and field listed.', 'أؤكد إن كل خريج موافق إن اسمه ومجاله يظهروا.')}</span>
                </label>
                <button type="button" className="azu-cbtn sm" onClick={() => setShowAdd(!showAdd)}>
                    {showAdd ? L('Close', 'اقفل') : L('Add one graduate', 'ضيف خريج واحد')}
                </button>
                {showAdd && <form className="azu-comm-form" onSubmit={submitAdd}>
                    <div className="azu-comm-formgrid">
                        <label className="azu-field">{L('Full name', 'الاسم بالكامل')}<input className="azu-input" value={addForm.full_name} onChange={(e) => setAddForm({ ...addForm, full_name: e.target.value })} required maxLength={120} /></label>
                        <label className="azu-field">{L('Name in Arabic', 'الاسم بالعربي')}<input className="azu-input" value={addForm.full_name_ar} onChange={(e) => setAddForm({ ...addForm, full_name_ar: e.target.value })} required maxLength={120} /></label>
                        <label className="azu-field">{L('Name in English', 'الاسم بالإنجليزي')}<input className="azu-input" dir="ltr" value={addForm.full_name_en} onChange={(e) => setAddForm({ ...addForm, full_name_en: e.target.value })} required maxLength={120} /></label>
                        <label className="azu-field">{L('Department', 'القسم')}<input className="azu-input" value={addForm.department} onChange={(e) => setAddForm({ ...addForm, department: e.target.value })} maxLength={60} /></label>
                        <label className="azu-field">{L('Graduation year', 'سنة التخرج')}<input className="azu-input" dir="ltr" inputMode="numeric" value={addForm.grad_year} onChange={(e) => setAddForm({ ...addForm, grad_year: e.target.value.replace(/[^0-9]/g, '') })} maxLength={4} /></label>
                        <label className="azu-field">{L('Job title', 'المسمى الوظيفي')}<input className="azu-input" value={addForm.job_title} onChange={(e) => setAddForm({ ...addForm, job_title: e.target.value })} maxLength={80} /></label>
                        <label className="azu-field">{L('Employer', 'جهة العمل')}<input className="azu-input" value={addForm.employer} onChange={(e) => setAddForm({ ...addForm, employer: e.target.value })} maxLength={80} /></label>
                        <label className="azu-field">{L('City', 'المدينة')}<input className="azu-input" value={addForm.city} onChange={(e) => setAddForm({ ...addForm, city: e.target.value })} maxLength={60} /></label>
                        <label className="azu-field">{L('Email', 'الإيميل')}<input className="azu-input" dir="ltr" inputMode="email" value={addForm.email} onChange={(e) => setAddForm({ ...addForm, email: e.target.value })} required maxLength={120} /></label>
                    </div>
                    <button type="submit" className="azu-cbtn primary" disabled={busy === 'add' || !addForm.full_name.trim() || !addForm.full_name_ar.trim() || !addForm.full_name_en.trim() || !addForm.email.trim() || !consent}>
                        {busy === 'add' ? L('Saving…', 'بيحفظ…') : L('Add as a draft', 'ضيفه كمسودة')}
                    </button>
                </form>}

                <h4 className="azu-comm-formh" style={{ marginTop: 16 }}>{L('Import from a CSV file', 'استيراد من ملف CSV')}</h4>
                <p className="azu-admin-note">{L(
                    'Columns: full_name, faculty, department, grad_year, job_title, employer, city, email. A header row is fine; faculty takes boys-cairo, girls-cairo, boys-assiut, girls-assiut or the faculty name.',
                    'الأعمدة: full_name · faculty · department · grad_year · job_title · employer · city · email. سطر العناوين مقبول، والكلية تقبل boys-cairo أو girls-cairo أو boys-assiut أو girls-assiut أو اسم الكلية.',
                )}</p>
                <label className="azu-field">{L('Choose a file', 'اختار ملف')}
                    <input type="file" accept=".csv,text/csv" className="azu-input" onChange={async (e) => {
                        const f = e.target.files && e.target.files[0];
                        if (!f) return;
                        setCsvText(await f.text());
                    }} />
                </label>
                <label className="azu-field">{L('Or paste the lines', 'أو الصق السطور')}
                    <textarea className="azu-input" rows={4} dir="ltr" value={csvText} onChange={(e) => setCsvText(e.target.value)} placeholder="full_name,faculty,grad_year,email" />
                </label>
                <button type="button" className="azu-cbtn primary sm" disabled={csvBusy === 'csv' || !csvText.trim() || !consent} onClick={importCsv}>
                    {csvBusy === 'csv' ? L('Importing…', 'بيستورد…') : L('Import the rows', 'استورد السطور')}
                </button>
                {csvReport && <p className="azu-admin-note" role="status">
                    {L(`${csvReport.ok} added as drafts.`, `${csvReport.ok} اتضافوا كمسودات.`)}
                    {csvReport.bad.length > 0 && <> {L(`${csvReport.bad.length} failed:`, `${csvReport.bad.length} فشلوا:`)} {csvReport.bad.join(' · ')}</>}
                </p>}
            </div>

            {rows !== null && groups.map((g) => <div key={g.key} className="azu-comm-block">
                <h4 className="azu-comm-formh">{L(g.en, g.ar)} ({g.list.length})</h4>
                {g.list.length === 0 && <p className="azu-admin-note">{L('Nothing here.', 'مفيش حاجة هنا.')}</p>}
                {g.list.map((r) => <div key={r.id} className="azu-comm-row">
                    <div className="azu-comm-rowhead">
                        <span className="azu-comm-label sm">{r.full_name}</span>
                        <span className={`azu-comm-pill is-${r.status === 'published' ? 'open' : r.status === 'rejected' ? 'full' : 'paused'}`}>{activityStatusText(r.status)}</span>
                        {r.grad_year && <span className="azu-comm-count" dir="ltr">{r.grad_year}</span>}
                    </div>
                    <ul className="azu-ticks">
                        <li>{r.job_title || L('No job title', 'بدون مسمى')}{r.employer ? ` — ${r.employer}` : ''}</li>
                        <li dir="ltr">{r.email}</li>
                        {r.review_note && <li>{L('Note', 'ملاحظة')}: {r.review_note}</li>}
                    </ul>
                    <div className="azu-comm-rowacts">
                        {(r.status === 'pending' || r.status === 'draft') && <button type="button" className="azu-cbtn sm primary" disabled={busy === `r${r.id}`} onClick={() => decide(r, 'published')}>{L('Publish', 'انشر')}</button>}
                        {(r.status === 'pending' || r.status === 'draft') && <button type="button" className="azu-cbtn sm danger" disabled={busy === `r${r.id}`} onClick={() => decide(r, 'rejected')}>{L('Reject', 'ارفض')}</button>}
                        {(r.status === 'published' || r.status === 'pending') && <button type="button" className="azu-cbtn sm" disabled={busy === `r${r.id}`} onClick={() => decide(r, 'archived')}>{L('Archive', 'أرشف')}</button>}
                        <button type="button" className="azu-cbtn sm" onClick={() => openInbox(r.id)}>{L('Contact requests', 'طلبات التواصل')}</button>
                    </div>
                    {inboxFor === r.id && <div className="azu-comm-inline" style={{ display: 'block' }}>
                        <h4 className="azu-comm-formh">{L('Contact requests', 'طلبات التواصل')}</h4>
                        {inbox === null && <p className="azu-admin-note">{L('Loading…', 'بيحمّل…')}</p>}
                        {inbox && inbox.length === 0 && <p className="azu-admin-note">{L('No requests yet.', 'لسه مفيش طلبات.')}</p>}
                        {inbox && inbox.map((c) => <div key={c.id} className="azu-comm-row">
                            <div className="azu-comm-rowhead">
                                <span className="azu-comm-label sm">{c.full_name || c.email || c.from_profile_id}</span>
                                <span className={`azu-comm-pill is-${c.status === 'approved' ? 'open' : c.status === 'pending' ? 'paused' : 'full'}`}>{contactStatusText(c.status)}</span>
                                <span className="azu-comm-count azu-date">{fmtDate(c.created_at)}</span>
                            </div>
                            <p className="azu-comm-fine">{PURPOSE_LABELS.find((p) => p.id === c.purpose) ? L(PURPOSE_LABELS.find((p) => p.id === c.purpose)!.en, PURPOSE_LABELS.find((p) => p.id === c.purpose)!.ar) : c.purpose}: {c.message}</p>
                            {c.status === 'pending' && <div className="azu-comm-rowacts">
                                <button type="button" className="azu-cbtn sm primary" disabled={busy === `c${c.id}`} onClick={() => act(`c${c.id}`, () => contactDecide(c.id, 'approved'), L('Approved.', 'اتقبل.'))}>{L('Approve', 'اقبل')}</button>
                                <button type="button" className="azu-cbtn sm danger" disabled={busy === `c${c.id}`} onClick={() => act(`c${c.id}`, () => contactDecide(c.id, 'declined'), L('Declined.', 'اترفض.'))}>{L('Decline', 'ارفض')}</button>
                            </div>}
                        </div>)}
                    </div>}
                </div>)}
            </div>)}
        </>}
    </div>;
}
