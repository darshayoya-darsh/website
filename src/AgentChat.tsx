import React from 'react';
import { CopyButton } from '@app/router';
import { useAuth } from './auth';
import { agentProvider, AgentMessage, AgentSource } from './agent';
import { t } from './i18n';

/* An embedded full-height viewer renders the page in a full-height frame where
   position:fixed follows the page, not the screen (web build sets no flag and
   keeps the floating button). In the File build src/main.tsx sets this flag,
   so the entry point is the topbar button instead, and the chat itself is a
   native <dialog> opened with showModal(), which stays on screen. */
const isFileEnv = () => typeof window !== 'undefined' && (window as any).__AZU_FILE_ENV__ === true;

/* Plain-text reply -> short lines, bullets and clean links. React elements
   only (no innerHTML). Raw URLs show as a short label, emails as mailto. */
const TOKEN = /(https?:\/\/[^\s)،]+|[\w.+-]+@[\w-]+(?:\.[\w-]+)+)/g;
const SITE_BASE = 'https://darshayoya-darsh.github.io/website/#';
const SITE_LABELS: Record<string, string> = {
    '/tools/dictionary': 'Science dictionary', '/tools/calculator': 'Academic calculator', '/tools/schedule': 'Timetables',
    '/tools/lab': 'Virtual lab', '/tools/software': 'Software library', '/academic': 'Academic',
};
export const AGENT_CLOSE_EVENT = 'azu-agent-close';
function linkLabel(u: string): string {
    if (u.startsWith(SITE_BASE)) return SITE_LABELS[u.slice(SITE_BASE.length)] || 'a page on the site';
    if (/wa\.me\//.test(u)) return 'WhatsApp';
    if (/facebook\.com/.test(u)) return 'Facebook';
    if (/instagram\.com/.test(u)) return 'Instagram';
    try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return u; }
}
function Inline({ text }: { text: string }) {
    const parts = text.split(TOKEN);
    return <>{parts.map((t, i) => {
        if (i % 2 === 0) return <React.Fragment key={i}>{t}</React.Fragment>;
        const trail = /[.,:؛؟!]+$/.exec(t)?.[0] || '';
        const core = trail ? t.slice(0, -trail.length) : t;
        const isMail = !/^https?:/.test(core);
        if (core.startsWith(SITE_BASE)) return <React.Fragment key={i}>
            <a className="azu-agent-link" href={core} onClick={() => window.dispatchEvent(new Event(AGENT_CLOSE_EVENT))}>{linkLabel(core)}</a>{trail}
        </React.Fragment>;
        return <React.Fragment key={i}>
            <a className="azu-agent-link" dir="ltr" href={isMail ? `mailto:${core}` : core} target={isMail ? undefined : '_blank'} rel="noreferrer">{isMail ? core : linkLabel(core)}</a>{trail}
        </React.Fragment>;
    })}</>;
}
function ReplyText({ text }: { text: string }) {
    const blocks: React.ReactNode[] = [];
    let items: string[] = [];
    const flush = () => { if (items.length) { const k = blocks.length; const it = items; blocks.push(<ul key={k} className="azu-agent-list">{it.map((x, j) => <li key={j}><Inline text={x} /></li>)}</ul>); items = []; } };
    text.replace(/\r/g, '').replace(/\*\*/g, '').replace(/^#+\s*/gm, '').split('\n').forEach((raw, n) => {
        const line = raw.trim();
        const m = /^(?:[-•*]|\d+[.)])\s+(.*)$/.exec(line);
        if (m) { items.push(m[1]); return; }
        flush();
        if (line) blocks.push(<p key={`p${n}`} className="azu-agent-p"><Inline text={line} /></p>);
    });
    flush();
    return <>{blocks}</>;
}

export const AGENT_OPEN_EVENT = 'azu-agent-open';

const STORE_KEY = 'azu-agent-chat-v1';
const loadSaved = (): AgentMessage[] => {
    try {
        const raw = localStorage.getItem(STORE_KEY);
        if (!raw) return [];
        const j = JSON.parse(raw);
        if (!Array.isArray(j)) return [];
        return j.filter((m: any) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.text === 'string' && typeof m.id === 'string').slice(-20);
    } catch { return []; }
};

/* Site tools the student can open from inside the chat. */
const TOOL_LINKS: { label: string; to: string }[] = [
    { label: 'Science dictionary', to: '/tools/dictionary' },
    { label: 'Academic calculator', to: '/tools/calculator' },
    { label: 'Timetables', to: '/tools/schedule' },
    { label: 'Virtual lab', to: '/tools/lab' },
    { label: 'Software library', to: '/tools/software' },
];

const SUGGESTIONS = [
    'Find a lecture',
    'Make me a study plan',
    'What are my year courses in the bylaw?',
    'Explain a scientific term',
    'What tools does the platform have?',
    'How do I get the files for a course?',
];

function AgentIcon({ name, size = 20 }: { name: string; size?: number }) {
    const p = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true };
    switch (name) {
        case 'spark': return <svg {...p}><path d="M12 2l2.2 6.2L21 10l-6.8 1.8L12 18l-2.2-6.2L3 10l6.8-1.8L12 2z" /></svg>;
        case 'close': return <svg {...p}><path d="M18 6L6 18M6 6l12 12" /></svg>;
        case 'send': return <svg {...p}><path d="M22 2L11 13" /><path d="M22 2l-7 20-4-9-9-4 20-7z" /></svg>;
        case 'up': return <svg {...p}><path d="M7 10v12" /><path d="M15 5.88L14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88z" /></svg>;
        case 'down': return <svg {...p}><path d="M17 14V2" /><path d="M9 18.12L10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88z" /></svg>;
        case 'flag': return <svg {...p}><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" /><path d="M4 22v-7" /></svg>;
        case 'clip': return <svg {...p}><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48" /></svg>;
        case 'link': return <svg {...p}><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" /><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" /></svg>;
        default: return null;
    }
}

let msgSeq = 0;
const nextId = (p: string) => `${p}${Date.now()}-${msgSeq++}`;

export function AgentChat() {
    const [open, setOpen] = React.useState(false);
    const [fabHide, setFabHide] = React.useState(false);
    /* On phones the floating button slides away while scrolling down and returns on scroll up or after a short pause, so it never sits on top of controls. */
    React.useEffect(() => {
        if (!window.matchMedia('(max-width: 760px)').matches) return;
        let last = window.scrollY, t = 0;
        const on = () => {
            const y = window.scrollY;
            if (y > last + 6 && y > 120) setFabHide(true); else if (y < last - 6) setFabHide(false);
            last = y; window.clearTimeout(t); t = window.setTimeout(() => setFabHide(false), 1200);
        };
        window.addEventListener('scroll', on, { passive: true });
        return () => { window.removeEventListener('scroll', on); window.clearTimeout(t); };
    }, []);
    const [messages, setMessages] = React.useState<AgentMessage[]>(loadSaved);
    const [draft, setDraft] = React.useState('');
    const [busy, setBusy] = React.useState(false);
    const auth = useAuth();
    const [rated, setRated] = React.useState<Record<string, 'up' | 'down'>>({});
    const [reported, setReported] = React.useState<Record<string, boolean>>({});
    const bodyRef = React.useRef<HTMLDivElement>(null);
    const dialogRef = React.useRef<HTMLDialogElement>(null);

    React.useEffect(() => {
        const onOpen = () => setOpen(true);
        const onClose = () => setOpen(false);
        window.addEventListener(AGENT_OPEN_EVENT, onOpen);
        window.addEventListener(AGENT_CLOSE_EVENT, onClose);
        return () => { window.removeEventListener(AGENT_OPEN_EVENT, onOpen); window.removeEventListener(AGENT_CLOSE_EVENT, onClose); };
    }, []);

    React.useEffect(() => {
        const dlg = dialogRef.current;
        if (!dlg) return;
        if (open && !dlg.open) dlg.showModal();
        if (!open && dlg.open) dlg.close();
    }, [open]);

    React.useEffect(() => {
        try {
            if (messages.length) localStorage.setItem(STORE_KEY, JSON.stringify(messages.slice(-20)));
            else localStorage.removeItem(STORE_KEY);
        } catch { /* storage full or blocked: chat still works */ }
    }, [messages]);

    const newChat = () => { if (busy) return; setMessages([]); setRated({}); setReported({}); setDraft(''); };
    const openTool = (to: string) => { setOpen(false); window.location.hash = '#' + to; };

    React.useEffect(() => {
        const el = bodyRef.current;
        if (el) el.scrollTo({ top: el.scrollHeight });
    }, [messages, busy, open]);

    const rate = (m: AgentMessage, r: 'up' | 'down') => {
        const was = rated[m.id];
        setRated((x: Record<string, 'up' | 'down'>) => { const n = { ...x }; if (n[m.id] === r) delete n[m.id]; else n[m.id] = r; return n; });
        if (was !== r) {
            const i = messages.findIndex((x: AgentMessage) => x.id === m.id);
            const q = i > 0 ? messages[i - 1].text : '';
            agentProvider.feedback?.({ rating: r, question: q, answer: m.text });
        }
    };

    const report = (m: AgentMessage) => {
        if (reported[m.id]) return;
        setReported((r: Record<string, boolean>) => ({ ...r, [m.id]: true }));
        const i = messages.findIndex((x: AgentMessage) => x.id === m.id);
        agentProvider.feedback?.({ rating: 'down', question: i > 0 ? messages[i - 1].text : '', answer: m.text, comment: 'Report: inaccurate information' });
    };

    const send = async (text: string) => {
        const q = text.trim();
        if (!q || busy) return;
        const userMsg: AgentMessage = { id: nextId('u'), role: 'user', text: q };
        setMessages((m: AgentMessage[]) => [...m, userMsg]);
        setDraft('');
        setBusy(true);
        const aid = nextId('a');
        let started = false;
        try {
            const profile = auth ? { faculty: auth.user.faculty, department: auth.user.department, year: auth.user.year, track: auth.user.track } : undefined;
            const reply = await agentProvider.send([...messages, userMsg], undefined, {
                profile,
                onDelta: (t: string) => {
                    if (!started) { started = true; setBusy(false); setMessages((m: AgentMessage[]) => [...m, { id: aid, role: 'assistant', text: t }]); }
                    else setMessages((m: AgentMessage[]) => m.map(x => x.id === aid ? { ...x, text: t } : x));
                },
            });
            if (started) setMessages((m: AgentMessage[]) => m.map(x => x.id === aid ? { ...x, text: reply.text, sources: reply.sources } : x));
            else setMessages((m: AgentMessage[]) => [...m, { id: aid, role: 'assistant', text: reply.text, sources: reply.sources }]);
        } catch {
            setMessages((m: AgentMessage[]) => [...m, { id: nextId('a'), role: 'assistant', text: 'The assistant is not available right now. Please try again later.' }]);
        } finally {
            setBusy(false);
        }
    };

    return <>
        {!isFileEnv() && <button type="button" className={'azu-agent-fab' + (fabHide && !open ? ' is-away' : '')} aria-label="AZU Science smart assistant" aria-expanded={open} onClick={() => setOpen((o: boolean) => !o)}>
            <AgentIcon name={open ? 'close' : 'spark'} size={open ? 22 : 26} />
        </button>}
        <dialog ref={dialogRef} className="azu-agent" aria-label="AZU Science smart assistant"
            onClose={() => setOpen(false)}
            onClick={e => { if (e.target === dialogRef.current) setOpen(false); }}>
            <div className="azu-agent-shell">
                <div className="azu-agent-head">
                    <span className="azu-agent-badge"><AgentIcon name="spark" size={16} /></span>
                    <div className="azu-agent-titles">
                        <div className="azu-agent-title" dir="auto">AZU Science assistant</div>
                        <div className="azu-agent-sub">AI ASSISTANT</div>
                    </div>
                    {messages.length > 0 && <button type="button" className="azu-agent-new" onClick={newChat} disabled={busy}>New conversation</button>}
                    <button type="button" className="azu-agent-x" aria-label="Close" onClick={() => setOpen(false)}><AgentIcon name="close" size={16} /></button>
                </div>
                <div className="azu-agent-body" ref={bodyRef}>
                    {messages.length === 0 && <div className="azu-agent-chips" dir="auto">
                        {SUGGESTIONS.map(s => <button key={s} type="button" className="azu-agent-chip" onClick={() => send(s)}>{s}</button>)}
                        <div className="azu-agent-toolrow">
                            <span>Open a tool on the site</span>
                            {TOOL_LINKS.map(t => <button key={t.to} type="button" className="azu-agent-chip azu-agent-toolchip" onClick={() => openTool(t.to)}>{t.label}</button>)}
                        </div>
                        <p className="azu-agent-privacy">The conversation is saved on your device only so you can pick it up again, and it is cleared with the "New conversation" button. If you rate or report a reply, the question and reply are sent without your name or account.</p>
                    </div>}
                    {messages.map((m: AgentMessage) => <div key={m.id} className={`azu-agent-msg ${m.role}`}>
                        <div className="azu-agent-bubble" dir="auto">{m.role === 'assistant' ? <ReplyText text={m.text} /> : m.text}</div>
                        {m.role === 'assistant' && <>
                            {m.sources && m.sources.length > 0 && <div className="azu-agent-sources" dir="auto">
                                {m.sources.map((s: AgentSource) => s.url
                                    ? <a key={s.title} className="azu-agent-src" href={s.url} target="_blank" rel="noreferrer"><AgentIcon name="link" size={12} /> {s.title}</a>
                                    : <span key={s.title} className="azu-agent-src"><AgentIcon name="link" size={12} /> {s.title}</span>)}
                            </div>}
                            <div className="azu-agent-actions" dir="ltr">
                                <CopyButton text={m.text} label="Copy" compact />
                                <button type="button" title="Helpful answer" aria-label="Helpful answer" className={rated[m.id] === 'up' ? 'on' : ''}
                                    onClick={() => rate(m, 'up')}>
                                    <AgentIcon name="up" size={14} />
                                </button>
                                <button type="button" title="Not a helpful answer" aria-label="Not a helpful answer" className={rated[m.id] === 'down' ? 'on' : ''}
                                    onClick={() => rate(m, 'down')}>
                                    <AgentIcon name="down" size={14} />
                                </button>
                                <button type="button" title="Report an inaccurate answer" aria-label="Report an inaccurate answer" className={reported[m.id] ? 'on' : ''}
                                    onClick={() => report(m)}>
                                    <AgentIcon name="flag" size={14} />
                                </button>
                            </div>
                        </>}
                    </div>)}
                    {busy && <div className="azu-agent-msg assistant"><div className="azu-agent-bubble azu-agent-typing" role="status"><span /><span /><span /><em className="azu-agent-thinking">The assistant is thinking...</em></div></div>}
                </div>
                <div className="azu-agent-input">
                    <button type="button" className="azu-agent-clip" title="Attach a file - soon" aria-label="Attach a file - soon" disabled>
                        <AgentIcon name="clip" size={17} />
                    </button>
                    <input dir="auto" placeholder={t('agent.ask_ph')} value={draft} aria-label={t('agent.ask_aria')}
                        onChange={e => setDraft(e.target.value)}
                        onKeyDown={e => { if (e.key === 'Enter') send(draft); }} />
                    <button type="button" className="azu-agent-send" aria-label="Send" disabled={!draft.trim() || busy} onClick={() => send(draft)}>
                        <AgentIcon name="send" size={16} />
                    </button>
                </div>
            </div>
        </dialog>
    </>;
}
