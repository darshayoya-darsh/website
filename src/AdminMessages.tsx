import { pickLang } from './labels';

const L = (en: string, ar: string) => pickLang(en, ar);
import React from 'react';
import { msgList, msgSetRead, msgDelete, type MsgRow } from './msg';
import { dateLoc } from './i18n';
import { ConfirmDelete } from './ConfirmDelete';

/* Messages from the Contact and Report forms. Super admin only (RLS enforces it too). */

const KIND_LABEL: Record<string, string> = { contact: 'Contact', report: 'Problem report', suggestion: 'Suggestion' };
const KIND_LABEL_AR: Record<string, string> = { contact: 'تواصل', report: 'بلاغ مشكلة', suggestion: 'اقتراح' };

function fmtDate(iso: string): string {
    try { return new Date(iso).toLocaleString(dateLoc(), { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }); }
    catch { return iso; }
}
const firstLine = (s: string) => (s.split('\n').find((l) => l.trim()) || '').trim().slice(0, 90);

export function MessagesAdmin() {
    const [rows, setRows] = React.useState<MsgRow[] | null>(null);
    const [err, setErr] = React.useState('');
    const [busy, setBusy] = React.useState(false);
    const [openId, setOpenId] = React.useState<number | null>(null);
    const [confirmDel, setConfirmDel] = React.useState<number | null>(null);

    const load = React.useCallback(() => msgList().then(setRows).catch(() => setErr(L('Could not load the messages. Try again.','مش قادرين نحمل الرسائل. جرّب تاني.'))), []);
    React.useEffect(() => { load(); }, [load]);

    const act = async (fn: () => Promise<void>) => {
        setBusy(true); setErr('');
        try { await fn(); setConfirmDel(null); await load(); }
        catch { setErr(L('Could not carry out the action. Try again.','مش قادرين ننفذ الإجراء. جرّب تاني.')); }
        finally { setBusy(false); }
    };
    const open = (r: MsgRow) => {
        if (openId === r.id) { setOpenId(null); return; }
        setOpenId(r.id);
        if (!r.read_at) msgSetRead(r.id, true).then(load).catch(() => { /* leave unread */ });
    };
    const unread = (rows || []).filter((r) => !r.read_at).length;

    return <div className="azu-admin-panel">
        <h3 className="azu-admin-h">{L('Messages', 'الرسائل')}{rows ? ` (${rows.length}${unread ? `, ${unread} ${L('unread', 'غير مقروءة')}` : ''})` : ''}</h3>
        <p className="azu-admin-note">{L('Messages sent from the Contact and Report pages. For the super admin only. Replies go out manually to the email shown in the details.', 'رسائل جاية من صفحتي «تواصل معنا» و«الإبلاغ». للسوبر أدمن بس. الردود بتتبعت يدوي على الإيميل اللي في التفاصيل.')}</p>
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        {!rows && !err && <p className="azu-admin-note">{L('One moment…', 'لحظة…')}</p>}
        {rows && rows.length === 0 && <p className="azu-admin-note">{L('No messages yet.', 'مفيش رسائل لسه.')}</p>}
        {(rows || []).map((r) => <div key={r.id} className="azu-admin-row">
            <div className="azu-admin-row-main">
                <span className="azu-admin-row-title" dir="auto">{!r.read_at && <strong>{L('New · ', 'جديد · ')}</strong>}{firstLine(r.body) || L('(empty)', '(فاضية)')}</span>
                <span className="azu-admin-row-meta" dir="auto">{fmtDate(r.created_at)} · {pickLang(KIND_LABEL[r.kind] || r.kind, KIND_LABEL_AR[r.kind] || r.kind)} · {r.name}</span>
                {openId === r.id && <div dir="auto" style={{ display: 'grid', gap: 8 }}>
                    <span className="azu-admin-row-meta" style={{ whiteSpace: 'pre-wrap' }}>{r.body}</span>
                    {r.subject && <span className="azu-admin-row-meta">Subject: {r.subject}</span>}
                    <span className="azu-admin-row-meta">Name: {r.name}{r.email ? <> · Email: <span dir="ltr">{r.email}</span></> : null}{r.phone ? <> · Phone: <span dir="ltr">{r.phone}</span></> : null}</span>
                    {r.page && <span className="azu-admin-row-meta" dir="ltr">Page: {r.page}</span>}
                </div>}
            </div>
            <div className="azu-admin-row-actions">
                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => open(r)}>{openId === r.id ? L('Hide', 'اقفل') : L('Open', 'افتح')}</button>
                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => act(() => msgSetRead(r.id, !r.read_at))}>{r.read_at ? L('Mark unread', 'علّمه غير مقروء') : L('Mark read', 'علّمه مقروء')}</button>
                {confirmDel === r.id ? <>
                    <ConfirmDelete name={firstLine(r.body) || L('(empty)', '(فاضية)')} busy={busy} onConfirm={() => act(() => msgDelete(r.id))} onCancel={() => setConfirmDel(null)} /> </>
                    : <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => setConfirmDel(r.id)}>{L('Delete', 'مسح')}</button>}
            </div>
        </div>)}
    </div>;
}
