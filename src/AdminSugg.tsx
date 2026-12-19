import { pickLang } from './labels';

const L = (en: string, ar: string) => pickLang(en, ar);
const CAT_AR_AR: Record<string, string> = { suggestion: 'اقتراح', complaint: 'شكوى', technical: 'مشكلة تقنية', inquiry: 'استفسار', praise: 'شكر', sample: 'اقتراح عينة' };
const ST_AR_AR: Record<string, string> = { received: 'مستلم', reviewing: 'قيد المراجعة', working: 'قيد التنفيذ', done: 'خلص', closed: 'مقفول' };
import React from 'react';
import { suggListAdmin, suggSetStatus, suggSaveNotes, suggSetArchived, suggDelete, suggImageUrl, SUGG_CAT_AR, SUGG_STATUS_AR, type SuggRow, type SuggStatus, type SuggCategory } from './sugg';
import { humanErr } from './errs';
import { dateLoc } from './i18n';

/* لوحة Suggestion box — سوبر أدمن فقط (RLS يفرض ذلك أيضًا). */

const STATUS_FLOW: SuggStatus[] = ['received', 'reviewing', 'working', 'done', 'closed'];

function fmtDate(iso: string): string {
    try { return new Date(iso).toLocaleString(dateLoc(), { day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit' }); }
    catch { return iso; }
}

/* سطر «صور المقاسات: 4× sugg/... | 10× sugg/...» → قايمة مقاسات ومفاتيح. */
function sampleShots(desc: string): { label: string; key: string }[] {
    const line = (desc || '').split(/\r?\n/).find((l) => l.includes('صور المقاسات'));
    if (!line) return [];
    const out: { label: string; key: string }[] = [];
    const re = /(\d+)\s*×\s*(sugg\/[^\s|]+)/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(line))) out.push({ label: `${m[1]}×`, key: m[2] });
    return out;
}

export function SuggAdmin() {
    const [rows, setRows] = React.useState<SuggRow[] | null>(null);
    const [err, setErr] = React.useState('');
    const [ok, setOk] = React.useState('');
    const [flt, setFlt] = React.useState<'all' | SuggStatus>('all');
    const [cat, setCat] = React.useState<'all' | SuggCategory>('all');
    const [q, setQ] = React.useState('');
    const [showArchived, setShowArchived] = React.useState(false);
    const [busy, setBusy] = React.useState(false);
    const [openId, setOpenId] = React.useState<number | null>(null);
    const [notes, setNotes] = React.useState('');
    const [imgUrl, setImgUrl] = React.useState('');
    const [thumbs, setThumbs] = React.useState<{ label: string; url: string }[]>([]);
    const [confirmDel, setConfirmDel] = React.useState<number | null>(null);

    const [refreshing, setRefreshing] = React.useState(false);
    const [lastAt, setLastAt] = React.useState<number | null>(null);
    const busyRef = React.useRef(false);
    React.useEffect(() => { busyRef.current = busy; }, [busy]);

    const load = React.useCallback(() => suggListAdmin().then((r) => { setRows(r); setLastAt(Date.now()); }).catch(() => setErr(L('Could not load the suggestions. Try again.','مش قادرين نحمل المقترحات. جرّب تاني.'))), []);
    /* تحديث هادي كل دقيقة: بيغيّر الصفوف بس، فالفلاتر والبحث والصف المفتوح والملاحظات بتفضل زي ما هي. */
    const refresh = React.useCallback(async () => {
        if (busyRef.current) return;
        setRefreshing(true);
        try { const r = await suggListAdmin(); setRows(r); setLastAt(Date.now()); }
        catch { /* الشبكة وقعت: نسيب القايمة الحالية زي ما هي */ }
        finally { setRefreshing(false); }
    }, []);
    React.useEffect(() => { load(); }, [load]);
    React.useEffect(() => {
        const id = setInterval(() => { void refresh(); }, 60_000);
        const onVis = () => { if (document.visibilityState === 'visible') void refresh(); };
        document.addEventListener('visibilitychange', onVis);
        return () => { clearInterval(id); document.removeEventListener('visibilitychange', onVis); };
    }, [refresh]);
    React.useEffect(() => () => { if (imgUrl) URL.revokeObjectURL(imgUrl); }, [imgUrl]);
    React.useEffect(() => () => { thumbs.forEach((t) => URL.revokeObjectURL(t.url)); }, [thumbs]);

    const act = async (fn: () => Promise<void>, done: string) => {
        setBusy(true); setErr(''); setOk('');
        try { await fn(); setOk(done); setConfirmDel(null); await load(); }
        catch (e) { setErr(humanErr(e, L('Could not carry out the action. Try again.','مش قادرين ننفذ الإجراء. جرّب تاني.'))); }
        finally { setBusy(false); }
    };

    const open = async (r: SuggRow) => {
        if (openId === r.id) { setOpenId(null); if (imgUrl) { URL.revokeObjectURL(imgUrl); setImgUrl(''); } setThumbs([]); return; }
        setOpenId(r.id); setNotes(r.admin_notes || '');
        if (imgUrl) { URL.revokeObjectURL(imgUrl); setImgUrl(''); }
        setThumbs([]);
        if (r.attachment_key) { try { setImgUrl(await suggImageUrl(r.attachment_key)); } catch { /* attachment unavailable */ } }
        /* صور المقاسات الأربع كصور مصغّرة بدل مسارات خام */
        const shots = sampleShots(r.description);
        const loaded: { label: string; url: string }[] = [];
        for (const sh of shots) { try { loaded.push({ label: sh.label, url: await suggImageUrl(sh.key) }); } catch { /* skip */ } }
        setThumbs(loaded);
    };

    const count = (s: SuggStatus) => (rows || []).filter((r) => r.status === s && !r.archived).length;
    const needle = q.trim().toLowerCase();
    const shown = (rows || []).filter((r) =>
        (showArchived ? r.archived : !r.archived) &&
        (flt === 'all' || r.status === flt) &&
        (cat === 'all' || r.category === cat) &&
        (!needle || r.ref.toLowerCase().includes(needle) || r.title.toLowerCase().includes(needle)));
    const total = (rows || []).filter((r) => !r.archived).length;

    return <div className="azu-admin-panel">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h3 className="azu-admin-h" style={{ margin: 0 }}>{L('Suggestion box', 'صندوق المقترحات')}{rows ? ` (${total})` : ''}</h3>
            <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={refreshing} onClick={() => { void refresh(); }}>{refreshing ? L('Refreshing…', 'بيحدّث…') : L('Refresh', 'تحديث')}</button>
            {lastAt && <span className="azu-admin-note" style={{ margin: 0 }}>{L('Updated ', 'آخر تحديث ')}{new Date(lastAt).toLocaleTimeString(dateLoc(), { hour: 'numeric', minute: '2-digit' })}</span>}
        </div>
        <p className="azu-admin-note">{L('For the super admin only. Replies to suggesters are sent manually to the email shown in the details.', 'للسوبر أدمن بس. الردود على أصحاب المقترحات بتتبعت يدوي على الإيميل اللي في التفاصيل.')}</p>
        {rows && <p className="azu-admin-note">{L('Statistics:', 'إحصائيات:')} {L('received', 'مستلم')} {count('received')} · {L('review', 'مراجعة')} {count('reviewing')} · {L('in progress', 'تنفيذ')} {count('working')} · {L('done', 'خلص')} {count('done')} · {L('Closed', 'مقفول')} {count('closed')} · {L('archived', 'مؤرشف')} {(rows || []).filter((r) => r.archived).length}</p>}
        {ok && <p className="azu-admin-ok" role="status">{ok}</p>}
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        <div className="azu-admin-row-actions azu-acc-chips" role="tablist">
            {([['all', `${L('All', 'الكل')} (${total})`], ...STATUS_FLOW.map((s) => [s, `${L(SUGG_STATUS_AR[s], ST_AR_AR[s])} (${count(s)})`] as const)] as const).map(([k, l]) =>
                <button key={k} type="button" role="tab" aria-selected={flt === k} className={`azu-btn azu-btn-sm ${flt === k ? 'azu-btn-primary' : 'azu-btn-outline'}`} onClick={() => setFlt(k as 'all' | SuggStatus)}>{l}</button>)}
        </div>
        <div className="azu-admin-grid">
            <input className="azu-input" type="search" dir="auto" placeholder={L('Search by reference number or title…', 'ابحث برقم المرجع أو العنوان…')} value={q} onChange={(e) => setQ(e.target.value)} />
            <select className="azu-input" value={cat} onChange={(e) => setCat(e.target.value as 'all' | SuggCategory)}>
                <option value="all">{L('All types', 'كل الأنواع')}</option>
                {(Object.keys(SUGG_CAT_AR) as SuggCategory[]).map((c) => <option key={c} value={c}>{L(SUGG_CAT_AR[c], CAT_AR_AR[c])}</option>)}
            </select>
        </div>
        <label className="azu-admin-note" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} /> {L('Show archived', 'اعرض المؤرشف')}
        </label>
        {!rows && !err && <p className="azu-admin-note">{L('One moment…', 'لحظة…')}</p>}
        {rows && shown.length === 0 && <p className="azu-admin-note">{L('No matching suggestions.', 'مفيش مقترحات مطابقة.')}</p>}
        {shown.map((r) => <div key={r.id} className="azu-admin-row">
            <div className="azu-admin-row-main">
                <span className="azu-admin-row-title">{r.title}</span>
                <span className="azu-admin-row-meta" dir="ltr">{r.ref}</span>
                <span className="azu-admin-row-meta">{L(SUGG_CAT_AR[r.category] || r.category, CAT_AR_AR[r.category] || r.category)} · {r.target_section} · {L(SUGG_STATUS_AR[r.status] || r.status, ST_AR_AR[r.status] || r.status)} · {fmtDate(r.created_at)}</span>
                {openId === r.id && <div dir="auto" style={{ display: 'grid', gap: 8 }}>
                    <div dir="auto" style={{ display: 'grid', gap: 4 }}>
                        {r.description.split(/\r?\n/).filter((ln) => ln.trim() && !ln.includes('صور المقاسات')).map((ln, i) => <span key={i} className="azu-admin-row-meta" style={{ whiteSpace: 'pre-wrap', unicodeBidi: 'plaintext', display: 'block', textAlign: 'start' }}>{ln}</span>)}
                    </div>
                    <span className="azu-admin-row-meta">{L('Name: ', 'الاسم: ')}{r.contact_name} · {L('Email: ', 'الإيميل: ')}<span dir="ltr">{r.contact_email}</span></span>
                    {r.attachment_key && (() => {
                        const m = r.attachment_key.match(/-n([A-Za-z0-9_-]+)\./);
                        /* الوسم بقى slug مقروء (a-z0-9-)، بنعرضه زي ما هو */
                        const nm = m ? m[1] : '';
                        return <span className="azu-admin-row-meta">{L('Attachment name: ', 'اسم المرفق: ')}{nm || L('(no name was given)', '(مفيش اسم)')}</span>;
                    })()}
                    {openId === r.id && thumbs.length > 0 && <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                        {thumbs.map((t) => <a key={t.label} href={t.url} target="_blank" rel="noopener noreferrer" style={{ display: 'grid', gap: 4, justifyItems: 'center', textDecoration: 'none' }}>
                            <img src={t.url} alt={t.label} style={{ width: 96, height: 72, objectFit: 'cover', borderRadius: 8, border: '1px solid rgba(0,0,0,.12)' }} />
                            <span className="azu-admin-row-meta" dir="ltr">{t.label}</span>
                        </a>)}
                    </div>}
                    {r.attachment_key && (imgUrl
                        ? <a href={imgUrl} target="_blank" rel="noopener noreferrer"><img src={imgUrl} alt={L('Suggestion attachment', 'مرفق المقترح')} style={{ maxWidth: '100%', borderRadius: 8 }} /></a>
                        : <span className="azu-admin-row-meta">{L('Opening the attachment…', 'بيفتح المرفق…')}</span>)}
                    <label className="azu-field">{L('Internal admin notes', 'ملاحظات داخلية للمشرفين')}<textarea className="azu-input" rows={3} maxLength={2000} value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
                    <div className="azu-admin-row-actions">
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => act(() => suggSaveNotes(r.id, notes.trim()), L('The notes were saved.', 'الملاحظات اتحفظت.'))}>{L('Save notes', 'حفظ الملاحظات')}</button>
                    </div>
                </div>}
            </div>
            <div className="azu-admin-row-actions">
                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => open(r)}>{openId === r.id ? L('Hide', 'إخفاء') : L('Details', 'تفاصيل')}</button>
                {r.status === 'received' && <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busy} onClick={() => act(() => suggSetStatus(r.id, 'reviewing'), L('is now under review.', 'بقى قيد المراجعة.'))}>{L('Start review', 'ابدأ المراجعة')}</button>}
                {r.status === 'reviewing' && <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busy} onClick={() => act(() => suggSetStatus(r.id, 'working'), L('is now in progress.', 'بقى قيد التنفيذ.'))}>{L('Start work', 'ابدأ التنفيذ')}</button>}
                {r.status === 'working' && <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busy} onClick={() => act(() => suggSetStatus(r.id, 'done'), L('Done.', 'خلص.'))}>{L('Mark done', 'علّمه خلص')}</button>}
                {(r.status === 'received' || r.status === 'reviewing') && <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => act(() => suggSetStatus(r.id, 'closed'), L('The request was closed.', 'الطلب اتقفل.'))}>{L('Close', 'قفل')}</button>}
                {!r.archived && <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => act(() => suggSetArchived(r.id, true), L('Archived.', 'اتأرشف.'))}>{L('Archive', 'أرشفة')}</button>}
                {r.archived && <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => act(() => suggSetArchived(r.id, false), L('Unarchived.', 'خرج من الأرشيف.'))}>{L('Unarchive', 'إلغاء الأرشفة')}</button>}
                {confirmDel === r.id
                    ? <><button type="button" className="azu-btn azu-btn-danger azu-btn-sm" disabled={busy} onClick={() => act(() => suggDelete(r.id), L('The suggestion was permanently deleted.', 'المقترح اتمسح نهائيًا.'))}>{L('Confirm deletion', 'تأكيد المسح')}</button>
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setConfirmDel(null)}>{L('Cancel', 'إلغاء')}</button></>
                    : <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => setConfirmDel(r.id)}>{L('Delete', 'مسح')}</button>}
            </div>
        </div>)}
    </div>;
}
