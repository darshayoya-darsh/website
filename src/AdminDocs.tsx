import { pickLang } from './labels';

const L = (en: string, ar: string) => pickLang(en, ar);
import React from 'react';
import { Icon } from './Icon';
import { deleteKnowledge, listKnowledge, saveKnowledge, type KnowledgeRow } from './admin';
import { DOC_ACCEPT, DOC_MAX_BYTES, readDocFile } from './docText';
import { humanErr } from './errs';
import { dateLoc, numLoc } from './i18n';

/* Assistant documents: the supervisor uploads a PDF, DOCX or TXT and the text of
   that file becomes material the assistant answers from. The file itself is not
   stored, only its text, so a scan with no text layer is rejected with a clear
   message instead of silently adding an empty document. */

const slugOf = (title: string) => {
    const base = title.toLowerCase().replace(/[^a-z0-9\u0600-\u06FF]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'doc';
    return `${base}-${Date.now().toString(36)}`;
};

export function AdminDocs() {
    const [rows, setRows] = React.useState<KnowledgeRow[] | null>(null);
    const [title, setTitle] = React.useState('');
    const [source, setSource] = React.useState('');
    const [fileName, setFileName] = React.useState('');
    const [text, setText] = React.useState('');
    const [busy, setBusy] = React.useState(false);
    const [reading, setReading] = React.useState(false);
    const [err, setErr] = React.useState('');
    const [ok, setOk] = React.useState('');
    const fileRef = React.useRef<HTMLInputElement | null>(null);

    const load = React.useCallback(async () => {
        try { setRows(await listKnowledge()); }
        catch (ex) { setRows([]); setErr(humanErr(ex, pickLang('Could not load the documents.', 'مش قادرين نحمل المستندات.'))); }
    }, []);
    React.useEffect(() => { void load(); }, [load]);

    const reset = () => {
        setTitle(''); setSource(''); setFileName(''); setText('');
        if (fileRef.current) fileRef.current.value = '';
    };

    const onFile = async (file: File | undefined | null) => {
        if (!file) return;
        setErr(''); setOk(''); setText(''); setFileName(file.name);
        if (file.size > DOC_MAX_BYTES) { setErr(L('This file is larger than 25 MB. Use a smaller file.','الملف أكبر من ٢٥ ميجا. استخدم ملف أصغر.')); return; }
        setReading(true);
        try {
            const out = await readDocFile(file);
            const clean = out.text.replace(/\s+/g, ' ').trim();
            if (clean.length < 200) {
                /* الرسالة بتفرّق بين ملف مالوش نص أصلًا (ممسوح/صور) وملف نصه قصير:
                   الاتنين بيترفضوا، بس السبب مختلف والرسالة لازم تقول السبب الصح. */
                setErr(clean.length === 0
                    ? L('No readable text in this file. A scanned PDF or a file of images has nothing to read; export it as text first.','مفيش نص مقروء في الملف ده. الـPDF الممسوح أو ملف الصور مالوش نص؛ حوّله لنص الأول.')
                    : L(`The text in this file is too short (${clean.length} characters). The assistant needs at least 200 characters to answer from it.`,`النص اللي في الملف قصير أوي (${clean.length} حرف). المساعد محتاج ٢٠٠ حرف على الأقل عشان يجاوب منه.`));
                return;
            }
            setText(clean);
            if (!title.trim()) setTitle(file.name.replace(/\.[a-z0-9]+$/i, '').replace(/[_-]+/g, ' ').trim().slice(0, 120));
        } catch (ex: any) {
            setErr(ex?.message || pickLang('This file could not be read.', 'الملف ده مقدرناش نقراه.'));
        } finally { setReading(false); }
    };

    const save = async () => {
        if (!text) { setErr(L('Choose a file first.', 'اختار ملف الأول.')); return; }
        if (!title.trim()) { setErr(L('Give the document a name first.','سمّي المستند الأول.')); return; }
        setBusy(true); setErr(''); setOk('');
        try {
            await saveKnowledge({ slug: slugOf(title), title: title.trim(), body: text, source_url: source.trim() || null });
            setOk(L('Saved. The assistant answers from this document now.','اتحفظ. المساعد بقى يجاوب من المستند ده.'));
            reset();
            await load();
        } catch (ex) { setErr(humanErr(ex, pickLang('The document was not saved.', 'المستند ماتحفظش.'))); }
        finally { setBusy(false); }
    };

    const remove = async (row: KnowledgeRow) => {
        if (!window.confirm(`Delete "${row.title}"? The assistant will stop answering from it.`)) return;
        setBusy(true); setErr(''); setOk('');
        try {
            await deleteKnowledge(row.id);
            setOk(L('Deleted.','اتمسح.'));
            await load();
        } catch (ex) { setErr(humanErr(ex, pickLang('The document was not deleted.', 'المستند ماتمسحش.'))); }
        finally { setBusy(false); }
    };

    return <div>
        <h3 className="azu-admin-h">{L('Assistant documents', 'مستندات المساعد')}</h3>
        <p className="azu-admin-note" dir="auto">{L('Upload a PDF, DOCX or TXT file and the assistant answers from its text. Only the text is kept, not the file. Every student sees the effect as soon as it is saved.', 'ارفع ملف PDF أو DOCX أو TXT والمساعد هيجاوب من نصه. النص بس اللي بيتحفظ، مش الملف. كل طالب بيشوف التأثير أول ما يتحفظ.')}</p>

        <div className="azu-fieldset">
            <label className="azu-field">{L('Document name (required)', 'اسم المستند (إجباري)')}
                <input className="azu-input" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} placeholder={L('Organic chemistry, second term', 'كيمياء عضوية، الترم التاني')} />
            </label>
            {!!title.trim() && !!rows?.some((r) => r.title.trim().toLowerCase() === title.trim().toLowerCase()) && <p className="azu-admin-note" role="status">{L('Another document already has this name — make sure this is not a duplicate.', 'في مستند تاني بنفس الاسم — أكّد إن ده مش مكرر.')}</p>}
            <label className="azu-field">{L('Source link (optional)', 'لينك المصدر (اختياري)')}
                <input className="azu-input" dir="ltr" value={source} maxLength={300} onChange={(e) => setSource(e.target.value)} placeholder="https://" />
            </label>
            <div className="azu-adocs-actions">
                <label className="azu-btn azu-btn-outline azu-adocs-file">
                    <Icon name="upload" size={16} /> {fileName || L('Choose a file (PDF, DOCX, TXT)', 'اختار ملف (PDF أو DOCX أو TXT)')}
                    <input ref={fileRef} type="file" accept={DOC_ACCEPT} hidden onChange={(e) => void onFile(e.target.files?.[0])} disabled={busy || reading} />
                </label>
                {(busy || reading || !text || !title.trim()) && <p className="azu-admin-err" role="alert" style={{ marginBottom: 6 }}>
                    {L('Still needed: ', 'لسه ناقص: ')}{[
                        !text && L('a file with readable text', 'ملف فيه نص مقروء'),
                        !title.trim() && L('the document name', 'اسم المستند'),
                    ].filter(Boolean).join(' · ')}
                </p>}
                <button type="button" className="azu-btn azu-btn-primary" onClick={save} disabled={busy || reading || !text || !title.trim()}>
                    {busy ? L('Saving…', 'بيتحفظ…') : L('Save document', 'حفظ المستند')}
                </button>
            </div>
            {reading && <p className="azu-admin-note">{L('Reading the file…', 'بيقرأ الملف…')}</p>}
            {!!text && <p className="azu-admin-note">{text.length.toLocaleString(numLoc())} {L('characters read from this file.', 'حرف اتقروا من الملف ده.')}</p>}
            {err && <p className="azu-admin-err" role="alert" dir="ltr">{err}</p>}
            {ok && <p className="azu-admin-ok" role="status" dir="ltr">{ok}</p>}
        </div>

        <h3 className="azu-admin-h">{L('Documents the assistant uses', 'المستندات اللي المساعد بيستخدمها')} ({rows ? rows.length : '…'})</h3>
        {rows && rows.length === 0 && <p className="azu-admin-note">{L('Nothing uploaded yet.', 'مفيش حاجة مرفوعة لسه.')}</p>}
        {!!rows?.length && <ul className="azu-adocs">
            {rows.map((r) => <li key={r.id} className="azu-adocs-row">
                <div className="azu-adocs-main">
                    <b>{r.title}</b>
                    <span dir="auto">{r.body.replace(/\s+/g, ' ').slice(0, 110)}…</span>
                    <small dir="ltr">{new Date(r.updated_at).toLocaleDateString(dateLoc())} · {r.body.length.toLocaleString(numLoc())} characters{r.source_url ? ' · has a source link' : ''}</small>
                </div>
                <button type="button" className="azu-btn azu-btn-outline" onClick={() => void remove(r)} disabled={busy}>{L('Delete', 'مسح')}</button>
            </li>)}
        </ul>}
    </div>;
}
