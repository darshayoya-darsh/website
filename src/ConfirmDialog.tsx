import React from 'react';
import { pickLang } from './labels';

/* One confirmation dialog for every admin action that cannot be undone.
   `items` shows exactly what the action will touch (names, emails, changed
   values) so nobody confirms a bulk action or a publish on a bare count. */

export function ConfirmDialog({ title, text, confirmLabel, busy, items, moreLabel, onConfirm, onCancel }: {
    title: string;
    text: string;
    confirmLabel: string;
    busy?: boolean;
    items?: string[];
    moreLabel?: (hidden: number) => string;
    onConfirm: () => void;
    onCancel: () => void;
}) {
    const LIMIT = 40;
    const shown = items ? items.slice(0, LIMIT) : [];
    const hidden = items ? items.length - shown.length : 0;
    return <div className="azu-modal-back" role="presentation" onClick={onCancel}>
        <div className="azu-modal" role="alertdialog" aria-modal="true" aria-label={title} dir="auto" onClick={(e) => e.stopPropagation()}>
            <h3 className="azu-admin-h">{title}</h3>
            <p className="azu-admin-note">{text}</p>
            {shown.length > 0 && <ul className="azu-modal-list">
                {shown.map((s, i) => <li key={i}>{s}</li>)}
                {hidden > 0 && <li className="azu-modal-more">{moreLabel ? moreLabel(hidden) : pickLang(`and ${hidden} more`, `و${hidden} كمان`)}</li>}
            </ul>}
            <div className="azu-modal-actions">
                <button type="button" className="azu-btn azu-btn-danger" onClick={onConfirm} disabled={busy}>{busy ? pickLang('One moment…', 'لحظة…') : confirmLabel}</button>
                <button type="button" className="azu-btn azu-btn-outline" onClick={onCancel} disabled={busy}>{pickLang('Cancel', 'إلغاء')}</button>
            </div>
        </div>
    </div>;
}
