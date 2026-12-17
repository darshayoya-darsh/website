/* AZU Science AI Agent — provider layer.
   The chat UI talks only to the AgentProvider interface, so the backend and
   the model provider can be swapped later without touching the UI. */

import { getAuth, LANE, WORKER_BASE } from './auth';
import { helpContext } from './help/corpus';

export type AgentSource = { title: string; url?: string };
export type AgentMessage = { id: string; role: 'user' | 'assistant'; text: string; sources?: AgentSource[] };
export type AgentReply = { text: string; sources?: AgentSource[] };

export interface AgentProvider {
    name: string;
    send(history: AgentMessage[], signal?: AbortSignal, opts?: SendOpts): Promise<AgentReply>;
    feedback?(f: { rating: 'up' | 'down'; question: string; answer: string; comment?: string }): void;
}
/* route: مسار الصفحة اللي الطالب واقف عليها، عشان الإجابة تبقى عن الصفحة دي */
export type SendOpts = { profile?: Record<string, unknown>; onDelta?: (t: string) => void; route?: string };

/* The chat UI needs to tell apart two very different failures: the session expired,
   or the service is down. The trial lane has its own Worker and answers like the live one. */
export class AgentError extends Error {
    code: 'auth' | 'down';
    constructor(code: 'auth' | 'down', message?: string) { super(message || code); this.code = code; }
}

/* No backend is connected yet: every question gets one honest, minimal answer. */
class SoonProvider implements AgentProvider {
    name = 'soon';
    async send(): Promise<AgentReply> {
        return { text: 'The AZU Science assistant is coming soon.' };
    }
}

/* HTTP provider for the future backend. The endpoint owns the model key, RAG
   and tools; the frontend sends the conversation and renders what comes back.
   Expected response shape: { text: string, sources?: { title, url? }[] }. */
class HttpProvider implements AgentProvider {
    name = 'http';
    constructor(private endpoint: string) {}
    feedback(f: { rating: 'up' | 'down'; question: string; answer: string; comment?: string }) {
        fetch(this.endpoint.replace(/\/?$/, '/feedback'), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(f) }).catch(() => {});
    }
    async send(history: AgentMessage[], signal?: AbortSignal, opts?: SendOpts): Promise<AgentReply> {
        /* The trial lane has its own Worker (azu-science-agent-test) pointed at the trial project and
           its own bucket, so it answers from the trial data. The old hard stop here was written
           before that Worker existed and only kept the trial assistant switched off. */
        // text/plain keeps this a CORS simple request (no preflight), which some
        // mobile browsers/proxies mishandle; the Worker parses the body as JSON
        // regardless of content type. One automatic retry rides out transient
        // mobile network drops.
        /* المساعد لازم يجاوب عن الصفحة اللي الطالب واقف عليها: بنحط دليل الصفحة
           (وكمان أي صفحة قريبة من كلمات السؤال) جوه رسالة الطالب نفسها، لأن الـWorker
           مش بيتنشر، والواجهة هي اللي بتبعت السياق. النص اللي الطالب شايفه في الشات
           هو اللي كتبه بس — السياق بيتبعت للسيرفر ومش بيتعرض. */
        const msgs = history.map(({ role, text }) => ({ role, text }));
        const last = msgs.length - 1;
        if (last >= 0 && msgs[last].role === 'user' && opts?.route) {
            const ctx = helpContext(opts.route, msgs[last].text);
            msgs[last] = { role: 'user', text: `${ctx}\n\n[سؤال الطالب]\n${msgs[last].text}` };
        }
        const body = JSON.stringify({ messages: msgs, profile: opts?.profile, stream: !!opts?.onDelta });
        let lastError: unknown;
        for (let attempt = 0; attempt < 2; attempt++) {
            try {
                // The Worker answers signed-in students only, so the session
                // token rides along; without it every call is refused.
                const token = getAuth()?.access_token;
                const res = await fetch(this.endpoint, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'text/plain;charset=UTF-8',
                        ...(token ? { Authorization: `Bearer ${token}` } : {}),
                    },
                    body,
                    signal,
                });
                if (!res.ok) throw new AgentError(res.status === 401 ? 'auth' : 'down', `agent endpoint returned ${res.status}`);
                if ((res.headers.get('content-type') || '').includes('text/event-stream') && res.body) {
                    const reader = res.body.getReader(); const dec = new TextDecoder();
                    let buf = '', acc = '', final: AgentReply | null = null;
                    for (;;) {
                        const { done, value } = await reader.read();
                        if (done) break;
                        buf += dec.decode(value, { stream: true });
                        let i;
                        while ((i = buf.indexOf('\n\n')) >= 0) {
                            const line = buf.slice(0, i).trim(); buf = buf.slice(i + 2);
                            if (!line.startsWith('data:')) continue;
                            try {
                                const j = JSON.parse(line.slice(5));
                                if (j.done) final = { text: j.text, sources: j.sources };
                                else if (typeof j.d === 'string') { acc += j.d; opts?.onDelta?.(acc); }
                            } catch { /* skip */ }
                        }
                    }
                    return final ?? { text: acc.trim() || 'Could not get an answer right now. Try again.' };
                }
                return await res.json();
            } catch (err) {
                lastError = err;
                if (attempt === 0) await new Promise(r => setTimeout(r, 1200));
            }
        }
        throw lastError ?? new Error('agent unreachable');
    }
}

const AGENT_ENDPOINT = WORKER_BASE;

export const agentProvider: AgentProvider = AGENT_ENDPOINT ? new HttpProvider(AGENT_ENDPOINT) : new SoonProvider();
