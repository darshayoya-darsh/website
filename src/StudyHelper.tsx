import React from 'react';
import { Link } from '@app/router';
import { Crumb, Reveal } from './ui';
import { Icon } from './Icon';
import { getAuth } from './auth';

/* Study Helper: a lecture PDF -> summary, exam-style questions and flashcards.
   The file never leaves the student's device. pdfjs reads the text in the browser
   and only that text is sent to the Worker, which owns the model key.
   The whole feature is test-lane only for now: nothing is registered on live. */

export const STUDY_LANE = import.meta.env.BASE_URL.includes('/test/');
/* Live now: the live Worker has the model key and the same per-account caps. */
export const STUDY_ENABLED = true;
const STUDY_ENDPOINT = STUDY_LANE
    ? 'https://azu-science-agent-test.darshayoya.workers.dev/study'
    : 'https://azu-science-agent.darshayoya.workers.dev/study';

const MAX_PAGES = 60;          // pages read from one file
const MAX_CHARS = 60000;       // text sent in total (about 8 sections)
const CHUNK = 7000;            // chars per section
const MAX_CHUNKS = 8;

type Pack = {
    overview: string;
    keyPoints: string[];
    questions: { q: string; a: string }[];
    flashcards: { front: string; back: string }[];
};
type Stage = 'idle' | 'reading' | 'ready' | 'working' | 'done' | 'error';

async function loadPdfjs() {
    const lib: any = await import('pdfjs-lib');
    const pdfjs = lib.default && lib.default.getDocument ? lib.default : lib;
    if (!pdfjs.GlobalWorkerOptions.workerSrc) {
        pdfjs.GlobalWorkerOptions.workerSrc = `${import.meta.env.BASE_URL}pdf.worker.min.js`;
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
        const err = new StudyError('Could not reach the server. Check your connection and try again.');
        throw err;
    }
    let data: any = null;
    try { data = await res.json(); } catch { data = null; }
    if (!res.ok) {
        if (res.status === 401) {
            const err = new StudyError('Sign in to use the Study Helper.');
            err.signIn = true;
            throw err;
        }
        const msg = typeof data?.error === 'string' && data.error.trim()
            ? data.error.trim()
            : 'Something went wrong while building the pack. Please try again.';
        throw new StudyError(msg);
    }
    if (!data || typeof data !== 'object') throw new StudyError('The server sent an unreadable answer. Please try again.');
    return data;
}

function Flashcard({ front, back }: { front: string; back: string }) {
    const [open, setOpen] = React.useState(false);
    return <button type="button" className={`azu-st-card${open ? ' is-open' : ''}`} onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        <span className="azu-st-card-tag">{open ? 'ANSWER' : 'QUESTION'}</span>
        <span className="azu-st-card-text" dir="auto">{open ? back : front}</span>
        <span className="azu-st-card-hint">{open ? 'Tap to hide the answer' : 'Tap to reveal the answer'}</span>
    </button>;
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
                setStage('error'); setErr('This file is larger than 25 MB. Please use a smaller file.'); return;
            }
            let out = { text: '', pages: 0, total: 0 };
            if (/\.txt$/i.test(file.name) || file.type === 'text/plain') {
                setStage('reading'); setStageText('Reading the file...');
                const raw = await file.text();
                out = { text: raw.replace(/\r/g, '').slice(0, MAX_CHARS), pages: 0, total: 0 };
            } else if (/\.pdf$/i.test(file.name) || file.type === 'application/pdf') {
                setStage('reading'); setStageText('Opening the file...');
                out = await readPdf(file, (i, total) => {
                    if (runRef.current === run) setStageText(`Reading page ${i} of ${total}...`);
                });
            } else {
                setStage('error'); setErr('Only PDF and TXT files are supported for now.'); return;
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
                    ? 'This PDF is password-protected. Remove the password and try again.'
                    : 'This file could not be read. It may be damaged or not a real PDF.',
            );
        }
    };

    const run = async () => {
        if (!text) return;
        if (!auth) { setStage('error'); setSignIn(true); setErr('Sign in to use the Study Helper.'); return; }
        const run0 = ++runRef.current;
        setStage('working'); setErr(''); setSignIn(false); setPack(null);
        try {
            const sections = splitSections(text);
            let material = text;
            if (sections.length > 1) {
                const notes: string[] = [];
                for (let i = 0; i < sections.length; i++) {
                    if (runRef.current !== run0) return;
                    setStageText(`Summarising section ${i + 1} of ${sections.length}...`);
                    const r = await askStudy({ mode: 'notes', text: sections[i] });
                    if (typeof r.notes === 'string' && r.notes.trim()) notes.push(r.notes.trim());
                }
                if (runRef.current !== run0) return;
                if (!notes.length) throw new StudyError('The material could not be summarised. Please try again.');
                material = notes.join('\n\n');
            }
            setStageText('Building the summary, questions and flashcards...');
            const p = await askStudy({ mode: 'pack', text: material });
            if (runRef.current !== run0) return;
            const out: Pack = {
                overview: typeof p.overview === 'string' ? p.overview : '',
                keyPoints: Array.isArray(p.keyPoints) ? p.keyPoints.filter((x: unknown) => typeof x === 'string') : [],
                questions: Array.isArray(p.questions) ? p.questions.filter((x: any) => x && typeof x.q === 'string' && typeof x.a === 'string') : [],
                flashcards: Array.isArray(p.flashcards) ? p.flashcards.filter((x: any) => x && typeof x.front === 'string' && typeof x.back === 'string') : [],
            };
            if (!out.overview && !out.keyPoints.length && !out.questions.length) {
                throw new StudyError('The study pack came back empty. Please try again, or try a shorter file.');
            }
            setPack(out);
            setStage('done'); setStageText('');
        } catch (e: any) {
            if (runRef.current !== run0) return;
            if (e?.name === 'AbortError') return;
            setStage('error');
            setSignIn(!!e?.signIn);
            setErr(e instanceof StudyError ? e.message : 'Something went wrong while building the pack. Please try again.');
        }
    };

    const busy = stage === 'reading' || stage === 'working';

    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: 'Home', to: '/' }, { label: 'Tools', to: '/tools' }, { label: 'Study Helper' }]} />
        <div className="azu-kicker">STUDY HELPER</div>
        <h1 className="azu-title">Study Helper</h1>
        <p className="azu-lead">Upload a lecture file and get a summary, exam-style questions and flashcards built from its own text.</p>

        <div className="azu-st-panel">
            <div className="azu-st-drop">
                <Icon name="upload" size={22} />
                <div className="azu-st-drop-text">
                    <b>{fileName || 'Choose a lecture file'}</b>
                    <span>PDF or TXT, up to 25 MB. The file stays on your device: only the text is sent to build the pack.</span>
                </div>
                <label className="azu-btn azu-btn-outline azu-st-pick">
                    {fileName ? 'Choose another' : 'Choose file'}
                    <input ref={inputRef} type="file" accept=".pdf,.txt,application/pdf,text/plain" hidden
                        onChange={(e) => onFile(e.target.files?.[0])} disabled={busy} />
                </label>
            </div>

            {meta && <div className="azu-st-meta">
                <span>{meta.pages ? `${meta.pages} page${meta.pages === 1 ? '' : 's'} read` : 'Text file'}</span>
                <span>{meta.words.toLocaleString('en-US')} words</span>
                {meta.total > meta.pages && <span className="azu-st-warn">Only the first {meta.pages} pages are used</span>}
            </div>}

            {meta?.short && <div className="azu-st-warn-box">
                No readable text in this file. It looks like a scanned or image-only document, so there is nothing to summarise.
                Try a PDF exported from Word or PowerPoint, or a text file.
            </div>}

            {busy && <div className="azu-st-prog" role="status" aria-live="polite">
                <span className="azu-st-spin" aria-hidden="true" />
                <span>{stageText || 'Working...'}</span>
            </div>}

            {err && <div className="azu-st-err" role="alert">
                {err}
                {signIn && <> <Link to="/auth">Sign in</Link>.</>}
            </div>}

            <div className="azu-st-actions">
                {stage !== 'done' && <button type="button" className="azu-btn azu-btn-primary" onClick={run}
                    disabled={!text || busy || !!meta?.short}>
                    Create study pack
                </button>}
                {(fileName || pack) && <button type="button" className="azu-btn azu-btn-outline" onClick={reset} disabled={busy}>Start over</button>}
            </div>
        </div>

        {pack && <Reveal className="azu-st-out">
            {pack.overview && <div className="azu-st-sec">
                <h2 className="azu-st-h">Overview</h2>
                <p dir="auto">{pack.overview}</p>
            </div>}
            {!!pack.keyPoints.length && <div className="azu-st-sec">
                <h2 className="azu-st-h">Key points</h2>
                <ul className="azu-st-points">{pack.keyPoints.map((p, i) => <li key={i} dir="auto">{p}</li>)}</ul>
            </div>}
            {!!pack.questions.length && <div className="azu-st-sec">
                <h2 className="azu-st-h">Questions</h2>
                <p className="azu-st-hint">Answer it yourself first, then open the answer.</p>
                {pack.questions.map((q, i) => <details className="azu-st-q" key={i}>
                    <summary dir="auto"><span className="azu-st-qn">{i + 1}</span>{q.q}</summary>
                    <p dir="auto">{q.a}</p>
                </details>)}
            </div>}
            {!!pack.flashcards.length && <div className="azu-st-sec">
                <h2 className="azu-st-h">Flashcards</h2>
                <div className="azu-st-cards">{pack.flashcards.map((c, i) => <Flashcard key={i} front={c.front} back={c.back} />)}</div>
            </div>}
            <p className="azu-note">Built only from the text of your file. Check anything you will rely on against the original material.</p>
        </Reveal>}
    </section>;
}
