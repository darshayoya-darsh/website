import React from 'react';
import { t as tr, dateLoc } from './i18n';
import { Icon } from './Icon';
import { deleteKnowledge, listKnowledge, saveKnowledge, type KnowledgeRow } from './admin';
import { DOC_ACCEPT, DOC_MAX_BYTES, readDocFile } from './docText';
import { humanErr } from './errs';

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
        catch (ex) { setRows([]); setErr(humanErr(ex, tr('adm.t.could_not_load_the_documents'))); }
    }, []);
    React.useEffect(() => { void load(); }, [load]);

    const reset = () => {
        setTitle(''); setSource(''); setFileName(''); setText('');
        if (fileRef.current) fileRef.current.value = '';
    };

    const onFile = async (file: File | undefined | null) => {
        if (!file) return;
        setErr(''); setOk(''); setText(''); setFileName(file.name);
        if (file.size > DOC_MAX_BYTES) { setErr(tr('adm.t.this_file_is_larger_than_25_mb_use_a_smaller_file')); return; }
        setReading(true);
        try {
            const out = await readDocFile(file);
            const clean = out.text.replace(/\s+/g, ' ').trim();
            if (clean.length < 200) {
                setErr('No readable text in this file. A scanned PDF or a file of images has nothing to read; export it as text first.');
                return;
            }
            setText(clean);
            if (!title.trim()) setTitle(file.name.replace(/\.[a-z0-9]+$/i, '').replace(/[_-]+/g, ' ').trim().slice(0, 120));
        } catch (ex: any) {
            setErr(ex?.message || tr('adm.t.this_file_could_not_be_read'));
        } finally { setReading(false); }
    };

    const save = async () => {
        if (!text) { setErr(tr('adm.t.choose_a_file_first')); return; }
        if (!title.trim()) { setErr(tr('adm.t.give_the_document_a_name_first')); return; }
        setBusy(true); setErr(''); setOk('');
        try {
            await saveKnowledge({ slug: slugOf(title), title: title.trim(), body: text, source_url: source.trim() || null });
            setOk(tr('adm.t.saved_the_assistant_answers_from_this_document_now'));
            reset();
            await load();
        } catch (ex) { setErr(humanErr(ex, tr('adm.t.the_document_was_not_saved'))); }
        finally { setBusy(false); }
    };

    const remove = async (row: KnowledgeRow) => {
        if (!window.confirm(`Delete "${row.title}"? The assistant will stop answering from it.`)) return;
        setBusy(true); setErr(''); setOk('');
        try {
            await deleteKnowledge(row.id);
            setOk(tr('adm.t.deleted'));
            await load();
        } catch (ex) { setErr(humanErr(ex, tr('adm.t.the_document_was_not_deleted'))); }
        finally { setBusy(false); }
    };

    return <div>
        <h3 className="azu-admin-h">{tr('adm.t.assistant_documents')}</h3>
        <p className="azu-admin-note" dir="auto">{tr('adm.t.upload_a_pdf_docx_or_txt_file_and_the_assistant_answers_from')}</p>

        <div className="azu-fieldset">
            <label className="azu-field">{tr('adm.t.document_name')}
                <input className="azu-input" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} placeholder={tr('adm.t.organic_chemistry_second_term')} />
            </label>
            <label className="azu-field">{tr('adm.t.source_link_optional')}
                <input className="azu-input" dir="ltr" value={source} maxLength={300} onChange={(e) => setSource(e.target.value)} placeholder="https://" />
            </label>
            <div className="azu-adocs-actions">
                <label className="azu-btn azu-btn-outline azu-adocs-file">
                    <Icon name="upload" size={16} /> {fileName || tr('adm.t.choose_file_hint')}
                    <input ref={fileRef} type="file" accept={DOC_ACCEPT} hidden onChange={(e) => void onFile(e.target.files?.[0])} disabled={busy || reading} />
                </label>
                <button type="button" className="azu-btn azu-btn-primary" onClick={save} disabled={busy || reading || !text}>
                    {busy ? tr('adm.t.saving') : tr('adm.t.save_document')}
                </button>
            </div>
            {reading && <p className="azu-admin-note">{tr('adm.t.reading_the_file')}</p>}
            {!!text && <p className="azu-admin-note">{text.length.toLocaleString('en-US')} {tr('adm.t.characters_read')}</p>}
            {err && <p className="azu-admin-err" role="alert" dir="ltr">{err}</p>}
            {ok && <p className="azu-admin-ok" role="status" dir="ltr">{ok}</p>}
        </div>

        <h3 className="azu-admin-h">{tr('adm.t.documents_the_assistant_uses')} ({rows ? rows.length : '…'})</h3>
        {rows && rows.length === 0 && <p className="azu-admin-note">{tr('adm.t.nothing_uploaded_yet')}</p>}
        {!!rows?.length && <ul className="azu-adocs">
            {rows.map((r) => <li key={r.id} className="azu-adocs-row">
                <div className="azu-adocs-main">
                    <b>{r.title}</b>
                    <span dir="auto">{r.body.replace(/\s+/g, ' ').slice(0, 110)}…</span>
                    <small dir="ltr">{new Date(r.updated_at).toLocaleDateString(dateLoc())} · {r.body.length.toLocaleString('en-US')} {tr('adm.t.characters')}{r.source_url ? ' · ' + tr('adm.t.has_source_link') : ''}</small>
                </div>
                <button type="button" className="azu-btn azu-btn-outline" onClick={() => void remove(r)} disabled={busy}>{tr('adm.t.delete')}</button>
            </li>)}
        </ul>}
    </div>;
}
