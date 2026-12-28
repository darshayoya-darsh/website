import React from 'react';
import { Link } from '@app/router';
import { Crumb, Reveal } from './ui';
import { Icon } from './Icon';
import { getAuth, WORKER_BASE } from './auth';
import { t, numLoc, readLang } from './i18n';

import { plainMath } from './plainMath';
import { pickLang } from './labels';
import './strings_st';
/* Study Helper: a lecture PDF -> summary, exam-style questions and flashcards.
   The file never leaves the student's device. pdfjs reads the text in the browser
   and only that text is sent to the Worker, which owns the model key.
   The whole feature is test-lane only for now: nothing is registered on live. */

export const STUDY_LANE = import.meta.env.BASE_URL.includes('/test/');
/* Live now: the live Worker has the model key and the same per-account caps. */

const STUDY_ENDPOINT = `${WORKER_BASE}/study`;

const MAX_PAGES = 60;          // pages read from one file
const MAX_CHARS = 60000;       // text sent in total (about 8 sections)
const CHUNK = 7000;            // chars per section
const MAX_CHUNKS = 8;

type Pack = {
    overview: string;
    keyPoints: string[];
    questions: { q: string; a: string }[];
    problems: { q: string; a: string }[];
    flashcards: { front: string; back: string }[];
};
type Stage = 'idle' | 'reading' | 'ready' | 'working' | 'done' | 'error';

async function loadPdfjs() {
    const lib: any = await import('pdfjs-lib');
    const pdfjs = lib.default && lib.default.getDocument ? lib.default : lib;
    if (!pdfjs.GlobalWorkerOptions.workerSrc) {
        pdfjs.GlobalWorkerOptions.workerSrc = `${import.meta.env.BASE_URL}pdf.worker.min.mjs`;
    }
    return pdfjs;
}

/* Reads the text of every page, one by one, so the page can show real progress. */
async function readPdf(file: File, onPage: (i: number, total: number) => void) {
    const pdfjs = await loadPdfjs();
    const buf = await file.arrayBuffer();
    const doc = await pdfjs.getDocument({ data: new Uint8Array(buf), isEvalSupported: false }).promise;
    const total = doc.numPages;
    const pages = Math.min(total, MAX_PAGES);
    let text = '';
    for (let i = 1; i <= pages; i++) {
        onPage(i, pages);
        const page = await doc.getPage(i);
        const content = await page.getTextContent();
        const line = (content.items as any[]).map((it) => (typeof it.str === 'string' ? it.str : '')).join(' ').replace(/\s+/g, ' ').trim();
        if (line) text += line + '\n';
        if (text.length >= MAX_CHARS) break;
    }
    return { text: text.slice(0, MAX_CHARS), pages, total };
}

/* Splits on paragraph or sentence ends so a section never cuts a word in half. */
function splitSections(text: string) {
    const parts: string[] = [];
    let rest = text.trim();
    while (rest.length > CHUNK) {
        let cut = rest.lastIndexOf('\n', CHUNK);
        if (cut < CHUNK * 0.5) cut = rest.lastIndexOf('. ', CHUNK);
        if (cut < CHUNK * 0.5) cut = rest.lastIndexOf(' ', CHUNK);
        if (cut < CHUNK * 0.5) cut = CHUNK;
        parts.push(rest.slice(0, cut + 1).trim());
        rest = rest.slice(cut + 1).trim();
        if (parts.length >= MAX_CHUNKS) { rest = ''; break; }
    }
    if (rest) parts.push(rest);
    return parts.filter((p) => p.length > 60);
}

/* الحزمة (الملخص والنقاط والأسئلة والكروت) كانت بترجع إنجليزي مهما كانت لغة المادة،
   لأن الوصف اللي بيوجّه النموذج جوه الـWorker مالوش لغة. الـWorker بيبعت نص المادة
   زي ما هو، فبنحط سطر تعليمات بلغة الواجهة قبل النص عشان الحزمة تطلع بلغة الطالب.
   (الأسئلة والأجوبة مش محتاجة ده: بترجع بلغة السؤال.) */
const LANG_LEAD = {
    ar: 'تعليمات للكاتب: اكتب الملخص والنقاط والأسئلة والكروت باللغة العربية، بنفس لغة المادة اللي تحت.\n\n',
    en: 'Writer instructions: write the summary, the points, the questions and the cards in English, in the language of the material below.\n\n',
};
const withLang = (text: string) => LANG_LEAD[readLang() === 'ar' ? 'ar' : 'en'] + text;

class StudyError extends Error {
    signIn = false;
}

async function askStudy(body: unknown, signal?: AbortSignal) {
    let res: Response;
    try {
        res = await fetch(STUDY_ENDPOINT, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
            body: JSON.stringify(body),
            signal,
        });
    } catch (e) {
        if ((e as Error)?.name === 'AbortError') throw e;
        const err = new StudyError(t('st.err_net'));
        throw err;
    }
    let data: any = null;
    try { data = await res.json(); } catch { data = null; }
    if (!res.ok) {
        if (res.status === 401) {
            const err = new StudyError(t('st.err_signin'));
            err.signIn = true;
            throw err;
        }
        if (res.status === 429) throw new StudyError(t('st.err_cap'));
        /* الكود اللي الـWorker بيرجّعه هو اللي بيحدد الرسالة: «الخدمة مضغوطة» غير
           «الملف أكبر من الحد» غير «الملف مفيهوش نص». نص الـWorker عمره ما بيوصل للطالب. */
        if (typeof data?.error === 'string' && data.error.trim()) console.error('[study]', res.status, data.error.trim());
        const code = typeof data?.error === 'string' ? data.error : '';
        if (code === 'too_long') throw new StudyError(t('st.err_toolong'));
        if (code === 'no_text') throw new StudyError(t('st.err_notext'));
        if (code === 'no_question') throw new StudyError(t('st.err_noquestion'));
        if (code === 'busy' || res.status === 503) throw new StudyError(t('st.err_off'));
        if (res.status === 400) throw new StudyError(t('st.err_badreq'));
        throw new StudyError(t('st.err_pack'));
    }
    if (!data || typeof data !== 'object') throw new StudyError(t('st.err_read'));
    return data;
}

/* المراجعة المتباعدة: كل كارت ليه جدول بسيط في المتصفح — «صعبة» ترجّعه بكرة،
   «حسنة» بعد يومين، «سهلة» بعد أربعة، والمسافة بتزيد مع كل مرة سهلة. */
type CardSched = { due: number; gap: number };
const schedKey = (front: string) => `azu_sr_${front.trim().slice(0, 60)}`;
function readSched(front: string): CardSched | null {
    try { const v = JSON.parse(localStorage.getItem(schedKey(front)) || 'null'); return v && v.due ? v : null; } catch { return null; }
}
function writeSched(front: string, gapDays: number): CardSched {
    const v = { due: Date.now() + gapDays * 86400000, gap: gapDays };
    try { localStorage.setItem(schedKey(front), JSON.stringify(v)); } catch { /* ignore */ }
    return v;
}

function Flashcard({ front, back }: { front: string; back: string }) {
    const [open, setOpen] = React.useState(false);
    const [sched, setSched] = React.useState<CardSched | null>(() => readSched(front));
    const grade = (days: number) => { setSched(writeSched(front, days)); setOpen(false); };
    return <div className="azu-st-cardwrap">
        <button type="button" className={`azu-st-card${open ? ' is-open' : ''}`} onClick={() => setOpen((v) => !v)} aria-expanded={open}>
            <span className="azu-st-card-tag">{open ? t('st.answer') : t('st.question')}</span>
            <span className="azu-st-card-text" dir="auto">{open ? back : front}</span>
            <span className="azu-st-card-hint">{open ? t('st.tap_hide') : t('st.tap_reveal')}</span>
        </button>
        {open && <div className="azu-sr-row">
            <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => grade(1)}>{pickLang('Hard — tomorrow', 'صعبة — بكرة')}</button>
            <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => grade(2)}>{pickLang('Good — in 2 days', 'حسنة — بعد يومين')}</button>
            <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => grade(4)}>{pickLang('Easy — in 4 days', 'سهلة — بعد ٤ أيام')}</button>
        </div>}
        {sched && <p className="azu-admin-note" style={{ marginTop: 4 }}>{pickLang(`Next review: ${new Date(sched.due).toLocaleDateString()}`, `المراجعة الجاية: ${new Date(sched.due).toLocaleDateString()}`)}</p>}
    </div>;
}

/* Free question: the student asks about their own file and the Worker answers from
   that text only. Same caps as the pack (60/hour, 200/day) because it is the same
   endpoint and the same counter. */
function AskBox({ text }: { text: string }) {
    const [q, setQ] = React.useState('');
    const [busy, setBusy] = React.useState(false);
    const [err, setErr] = React.useState('');
    const [list, setList] = React.useState<{ q: string; a: string }[]>([]);
    const send = async (e: React.FormEvent) => {
        e.preventDefault();
        const question = q.trim();
        if (!question || busy) return;
        if (!getAuth()) { setErr(t('st.err_signin')); return; }
        setBusy(true); setErr('');
        try {
            const r = await askStudy({ mode: 'ask', text, question });
            const answer = typeof r.answer === 'string' ? r.answer.trim() : '';
            if (!answer) throw new StudyError(t('st.ask_none'));
            setList((l) => [{ q: question, a: answer }, ...l].slice(0, 6));
            setQ('');
        } catch (e2: any) {
            if ((e2 as Error)?.name === 'AbortError') return;
            setErr(e2 instanceof StudyError ? e2.message : t('st.err_net'));
        } finally { setBusy(false); }
    };
    return <div className="azu-st-sec">
        <h2 className="azu-st-h">{t('st.ask_title')}</h2>
        <p className="azu-st-hint">{t('st.ask_lead')}</p>
        <form className="azu-st-ask" onSubmit={send}>
            <input className="azu-input azu-st-ask-in" value={q} onChange={(e) => setQ(e.target.value)}
                placeholder={t('st.ask_ph')} dir="auto" maxLength={400} disabled={busy}
                aria-label={t('st.ask_title')} />
            <button type="submit" className="azu-btn azu-btn-primary" disabled={busy || !q.trim()}>
                {busy ? t('st.ask_busy') : t('st.ask_btn')}
            </button>
        </form>
        {err && <div className="azu-st-err" role="alert">{err}</div>}
        {!!list.length && <div className="azu-st-qa">
            {list.map((it, i) => <div className="azu-st-qa-item" key={i}>
                <div className="azu-st-qa-q" dir="auto">{it.q}</div>
                <p dir="auto">{plainMath(it.a)}</p>
            </div>)}
        </div>}
    </div>;
}

export function StudyHelperPage() {
    const auth = getAuth();
    const [stage, setStage] = React.useState<Stage>('idle');
    const [stageText, setStageText] = React.useState('');
    const [fileName, setFileName] = React.useState('');
    const [meta, setMeta] = React.useState<{ pages: number; total: number; words: number; short: boolean } | null>(null);
    const [text, setText] = React.useState('');
    const [pack, setPack] = React.useState<Pack | null>(null);
    const [err, setErr] = React.useState('');
    const [signIn, setSignIn] = React.useState(false);
    const inputRef = React.useRef<HTMLInputElement | null>(null);
    const runRef = React.useRef(0);

    const reset = () => {
        runRef.current++;
        setStage('idle'); setStageText(''); setFileName(''); setMeta(null); setText(''); setPack(null); setErr(''); setSignIn(false);
        if (inputRef.current) inputRef.current.value = '';
    };

    const onFile = async (file: File | undefined | null) => {
        if (!file) return;
        reset();
        setFileName(file.name);
        const run = runRef.current;
        setErr('');
        try {
            if (file.size > 25 * 1024 * 1024) {
                setStage('error'); setErr(t('st.err_big')); return;
            }
            let out = { text: '', pages: 0, total: 0 };
            if (/\.txt$/i.test(file.name) || file.type === 'text/plain') {
                setStage('reading'); setStageText(t('st.reading_file'));
                const raw = await file.text();
                out = { text: raw.replace(/\r/g, '').slice(0, MAX_CHARS), pages: 0, total: 0 };
            } else if (/\.pdf$/i.test(file.name) || file.type === 'application/pdf') {
                setStage('reading'); setStageText(t('st.opening_file'));
                out = await readPdf(file, (i, total) => {
                    if (runRef.current === run) setStageText(t('st.reading_page', { i, n: total }));
                });
            } else {
                setStage('error'); setErr(t('st.err_type')); return;
            }
            if (runRef.current !== run) return;
            const clean = out.text.replace(/\s+/g, ' ').trim();
            const words = clean ? clean.split(' ').length : 0;
            setText(clean);
            setMeta({ pages: out.pages, total: out.total, words, short: clean.length < 200 });
            setStage('ready');
            setStageText('');
        } catch (e: any) {
            if (runRef.current !== run) return;
            setStage('error');
            setErr(
                /password/i.test(String(e?.name || '')) || /password/i.test(String(e?.message || ''))
                    ? t('st.err_password')
                    : t('st.err_broken'),
            );
        }
    };

    const run = async () => {
        if (!text) return;
        if (!auth) { setStage('error'); setSignIn(true); setErr(t('st.err_signin')); return; }
        const run0 = ++runRef.current;
        setStage('working'); setErr(''); setSignIn(false); setPack(null);
        try {
            const sections = splitSections(text);
            let material = text;
            if (sections.length > 1) {
                const notes: string[] = [];
                for (let i = 0; i < sections.length; i++) {
                    if (runRef.current !== run0) return;
                    setStageText(t('st.summarising', { i: i + 1, n: sections.length }));
                    const r = await askStudy({ mode: 'notes', text: withLang(sections[i]) });
                    if (typeof r.notes === 'string' && r.notes.trim()) notes.push(r.notes.trim());
                }
                if (runRef.current !== run0) return;
                if (!notes.length) throw new StudyError(t('st.err_summary'));
                material = notes.join('\n\n');
            }
            setStageText(t('st.building'));
            const p = await askStudy({ mode: 'pack', text: withLang(material) });
            if (runRef.current !== run0) return;
            const out: Pack = {
                overview: typeof p.overview === 'string' ? p.overview : '',
                keyPoints: Array.isArray(p.keyPoints) ? p.keyPoints.filter((x: unknown) => typeof x === 'string') : [],
                questions: Array.isArray(p.questions) ? p.questions.filter((x: any) => x && typeof x.q === 'string' && typeof x.a === 'string') : [],
                problems: Array.isArray(p.problems) ? p.problems.filter((x: any) => x && typeof x.q === 'string' && typeof x.a === 'string') : [],
                flashcards: Array.isArray(p.flashcards) ? p.flashcards.filter((x: any) => x && typeof x.front === 'string' && typeof x.back === 'string') : [],
            };
            if (!out.overview && !out.keyPoints.length && !out.questions.length) {
                throw new StudyError(t('st.err_empty'));
            }
            setPack(out);
            setStage('done'); setStageText('');
        } catch (e: any) {
            if (runRef.current !== run0) return;
            if (e?.name === 'AbortError') return;
            setStage('error');
            setSignIn(!!e?.signIn);
            setErr(e instanceof StudyError ? e.message : t('st.err_pack'));
        }
    };

    const busy = stage === 'reading' || stage === 'working';

    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: t('crumb.home'), to: '/' }, { label: t('nav.tools'), to: '/tools' }, { label: t('st.crumb') }]} />
        <div className="azu-kicker">{t('st.kicker')}</div>
        <h1 className="azu-title">{t('st.title')}</h1>
        <p className="azu-lead">{t('st.lead')}</p>

        <div className="azu-st-panel">
            <div className="azu-st-drop">
                <Icon name="upload" size={22} />
                <div className="azu-st-drop-text">
                    <b>{fileName || t('st.pick')}</b>
                    <span>{t('st.drop_note')}</span>
                </div>
                <label className="azu-btn azu-btn-outline azu-st-pick">
                    {fileName ? t('st.choose_another') : t('st.choose_file')}
                    <input ref={inputRef} type="file" accept=".pdf,.txt,application/pdf,text/plain" hidden
                        onChange={(e) => onFile(e.target.files?.[0])} disabled={busy} />
                </label>
            </div>

            {meta && <div className="azu-st-meta">
                <span>{meta.pages ? (meta.pages === 1 ? t('st.page_read', { n: meta.pages }) : t('st.pages_read', { n: meta.pages })) : t('st.text_file')}</span>
                <span>{t('st.words', { n: meta.words.toLocaleString(numLoc()) })}</span>
                {meta.total > meta.pages && <span className="azu-st-warn">{t('st.first_pages', { n: meta.pages })}</span>}
            </div>}

            {meta?.short && <div className="azu-st-warn-box">
                {t('st.no_text')}
            </div>}

            {busy && <div className="azu-st-prog" role="status" aria-live="polite">
                <span className="azu-st-spin" aria-hidden="true" />
                <span>{stageText || t('st.working')}</span>
            </div>}

            {err && <div className="azu-st-err" role="alert">
                {err}
                {signIn && <> <Link to="/auth">{t('sr.signin')}</Link>.</>}
            </div>}

            <div className="azu-st-actions">
                {stage !== 'done' && <button type="button" className="azu-btn azu-btn-primary" onClick={run}
                    disabled={!text || busy || !!meta?.short}>
                    {t('st.create')}
                </button>}
                {(fileName || pack) && <button type="button" className="azu-btn azu-btn-outline" onClick={reset} disabled={busy}>{t('st.start_over')}</button>}
            </div>
        </div>

        {pack && <Reveal className="azu-st-out">
            {pack.overview && <div className="azu-st-sec">
                <h2 className="azu-st-h">{t('st.overview')}</h2>
                <p dir="auto">{pack.overview}</p>
            </div>}
            {!!pack.keyPoints.length && <div className="azu-st-sec">
                <h2 className="azu-st-h">{t('st.key_points')}</h2>
                <ul className="azu-st-points">{pack.keyPoints.map((p, i) => <li key={i} dir="auto">{p}</li>)}</ul>
            </div>}
            {!!pack.questions.length && <div className="azu-st-sec">
                <h2 className="azu-st-h">{t('st.questions')}</h2>
                <p className="azu-st-hint">{t('st.q_hint')}</p>
                {pack.questions.map((q, i) => <details className="azu-st-q" key={i}>
                    <summary dir="auto"><span className="azu-st-qn">{i + 1}</span>{q.q}</summary>
                    <p dir="auto">{q.a}</p>
                </details>)}
            </div>}
            {!!pack.problems.length && <div className="azu-st-sec">
                <h2 className="azu-st-h">{t('st.problems')}</h2>
                <p className="azu-st-hint">{t('st.prob_hint')}</p>
                {pack.problems.map((q, i) => <details className="azu-st-q" key={i}>
                    <summary dir="auto"><span className="azu-st-qn">{i + 1}</span>{q.q}</summary>
                    <p dir="auto">{q.a}</p>
                </details>)}
            </div>}
            {!!pack.flashcards.length && <div className="azu-st-sec">
                <h2 className="azu-st-h">{t('st.flashcards')}</h2>
                <div className="azu-st-cards">{pack.flashcards.map((c, i) => <Flashcard key={i} front={c.front} back={c.back} />)}</div>
            </div>}
            <p className="azu-note">{t('st.note')}</p>
        </Reveal>}

        {/* Plain container, not Reveal: the box mounts after the pack is built, and a
            reveal that never fires would leave it invisible below the fold. */}
        {!!text && !meta?.short && <div className="azu-st-out">
            <AskBox text={text} />
        </div>}
    </section>;
}
