/* «أضف للعرض» — شريحة من أداة تانية بتروح لعرض محفوظ في الحساب.
   بيستخدم نفس المخزن والجداول ونفس سقف الصور (٢٠)، فمفيش مسار تاني للحفظ
   ولا حد تاني بيتعدّى.

   الاستخدام: <AddToDeck getImage={() => pngDataUrl()} defaultTitle="رسم دالة" />
   أو <AddToDeck table={{ header: true, rows }} defaultTitle="نتائج التجربة" /> */
import React from 'react';
import { Link } from '@app/router';
import { Icon } from './Icon';
import { useAuth } from './auth';
import { readLang } from './i18n';
import { saveDeck, listDecks, openDeck, DeckStoreError, type SavedDeck } from './deckStore';
import type { DeckSettings, DeckSlide, DeckTable } from './deckModel';
import { ensureDeckFonts } from './deckModel';

function newId(): string {
    const c = globalThis.crypto as Crypto | undefined;
    if (c && typeof c.randomUUID === 'function') return c.randomUUID();
    return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

function today(lang: 'ar' | 'en'): string {
    try {
        return new Date().toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
    } catch { return ''; }
}

/* نفس افتراضيات منشئ العرض، عشان العرض الجديد يطلع بنفس الشكل. */
function freshSettings(title: string, lang: 'ar' | 'en'): DeckSettings {
    return {
        title, subtitle: '', author: '', date: today(lang),
        university: '', faculty: '', department: '', supervisor: '', refs: '',
        lang, template: 'cream', font: 'office',
        progressive: false, numbers: true, closing: false, logo: true, logoMode: 'all', logoSz: 'md',
    };
}

export type AddToDeckProps = {
    /* صورة تُطلب وقت الإضافة نفسها، مش وقت الرسم — الرسم ممكن يتغيّر بعد كده. */
    getImage?: () => string | null;
    table?: DeckTable;
    defaultTitle: string;
};

export function AddToDeck({ getImage, table, defaultTitle }: AddToDeckProps) {
    const ar = readLang() === 'ar';
    const session = useAuth();
    const [open, setOpen] = React.useState(false);
    const [decks, setDecks] = React.useState<SavedDeck[] | null>(null);
    const [pick, setPick] = React.useState<string>('new');
    const [title, setTitle] = React.useState(defaultTitle);
    const [busy, setBusy] = React.useState(false);
    const [msg, setMsg] = React.useState<{ ok: boolean; text: string } | null>(null);

    React.useEffect(() => {
        if (!open || !session || decks !== null) return;
        listDecks().then(setDecks).catch(() => setDecks([]));
    }, [open, session, decks]);

    const add = async () => {
        if (busy) return;
        const image = getImage ? getImage() : undefined;
        if (getImage && !image) {
            setMsg({ ok: false, text: ar ? 'الرسم لسه مش جاهز. جرّب تاني بعد لحظة.' : 'The drawing is not ready yet. Try again in a moment.' });
            return;
        }
        setBusy(true); setMsg(null);
        try {
            /* الصورة هي محتوى الشريحة (مفيش نقط)، فبتاخد مساحة كبيرة ومتوسّطة،
               مش مقاس الصورة الصغيرة الافتراضي. */
            const slide: DeckSlide = {
                id: newId(), title: title.trim() || defaultTitle, bullets: '',
                image: image ?? undefined, table,
                imgPos: image ? { w: 640, x: 180 } : undefined,
            };
            if (pick === 'new') {
                const settings = freshSettings(title.trim() || defaultTitle, ar ? 'ar' : 'en');
                await saveDeck(settings, [slide]);
                setMsg({ ok: true, text: ar ? `اتعمل عرض جديد: ${settings.title}. هتلاقيه في «عروضي المحفوظة» جوه منشئ العرض.` : `New deck created: ${settings.title}. It is in "My saved decks" in the presentation builder.` });
            } else {
                const d = await openDeck(pick);
                await saveDeck(d.settings, [...d.slides, slide], pick);
                setMsg({ ok: true, text: ar ? `الشريحة اتضافت في آخر عرض «${d.settings.title || '—'}».` : `Slide added to the end of "${d.settings.title || '—'}".` });
            }
            setDecks(null);
            setOpen(false);
        } catch (e) {
            const code = e instanceof DeckStoreError ? e.code : 'fail';
            setMsg({
                ok: false,
                text: code === 'cap'
                    ? (ar ? 'مساحة صورك على حسابك اتملّت. امسح عرض قديم من «عروضي المحفوظة» في منشئ العرض، وبعدها تقدر تضيف.' : 'Your image space is full. Delete an old deck from "My saved decks" in the presentation builder, then add again.')
                    : code === 'no-session'
                        ? (ar ? 'محتاج تسجيل دخول الأول.' : 'Sign in first.')
                        : (ar ? 'مش قادرين نضيف الشريحة دلوقتي. جرّب تاني.' : 'Could not add the slide now. Try again.'),
            });
        }
        setBusy(false);
    };

    return <div className="azu-add">
        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => { setOpen((v) => !v); setMsg(null); }}>
            <Icon name="add" size={14} /> {ar ? 'أضف للعرض' : 'Add to a deck'}
        </button>
        {open && <div className="azu-add-panel" dir="auto">
            {!session
                ? <p className="azu-add-note">
                    {ar ? 'الحفظ في الحساب محتاج تسجيل دخول. ' : 'Saving to your account needs a sign-in. '}
                    <Link to="/signin">{ar ? 'سجّل دخولك' : 'Sign in'}</Link>
                </p>
                : <>
                    <label className="azu-add-field">
                        <span>{ar ? 'عنوان الشريحة' : 'Slide title'}</span>
                        <input type="text" value={title} maxLength={90} dir="auto" onChange={(e) => setTitle(e.target.value)} />
                    </label>
                    <div className="azu-add-list">
                        <button type="button" className={pick === 'new' ? 'azu-add-pick on' : 'azu-add-pick'} onClick={() => setPick('new')}>
                            {ar ? 'عرض جديد' : 'A new deck'}
                        </button>
                        {(decks || []).map((d) => <button key={d.id} type="button" className={pick === d.id ? 'azu-add-pick on' : 'azu-add-pick'} onClick={() => setPick(d.id)}>
                            {d.title || (ar ? 'عرض من غير عنوان' : 'Untitled deck')}
                        </button>)}
                    </div>
                    {decks !== null && !decks.length && <p className="azu-add-note">{ar ? 'مفيش عروض محفوظة لسه — «عرض جديد» بيعمل واحد.' : 'No saved decks yet — "A new deck" makes one.'}</p>}
                    <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busy} onClick={() => void add()}>
                        {busy ? (ar ? 'بيضيف…' : 'Adding…') : (ar ? 'أضف' : 'Add')}
                    </button>
                </>}
        </div>}
        {/* الرسالة برة اللوحة: اللوحة بتقفل بعد الإضافة، والرسالة لازم تفضل ظاهرة. */}
        {msg && <p className={msg.ok ? 'azu-add-ok' : 'azu-add-err'} role="status">{msg.text}</p>}
    </div>;
}
