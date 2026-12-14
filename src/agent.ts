/* AZU Science AI Agent — provider layer.
   The chat UI talks only to the AgentProvider interface, so the backend and
   the model provider can be swapped later without touching the UI. */

import { getAuth, LANE, WORKER_BASE } from './auth';

export type AgentSource = { title: string; url?: string };
export type AgentMessage = { id: string; role: 'user' | 'assistant'; text: string; sources?: AgentSource[] };
export type AgentReply = { text: string; sources?: AgentSource[] };

export interface AgentProvider {
    name: string;
    send(history: AgentMessage[], signal?: AbortSignal, opts?: SendOpts): Promise<AgentReply>;
    feedback?(f: { rating: 'up' | 'down'; question: string; answer: string; comment?: string }): void;
}
export type SendOpts = { profile?: Record<string, unknown>; onDelta?: (t: string) => void };

/* The chat UI needs to tell apart three very different failures: the test copy
   has the assistant switched off, the session expired, or the service is down. */
export class AgentError extends Error {
    code: 'off' | 'auth' | 'down';
    constructor(code: 'off' | 'auth' | 'down', message?: string) { super(message || code); this.code = code; }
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
        if (LANE === 'test') return; // the test lane never talks to a worker
        fetch(this.endpoint.replace(/\/?$/, '/feedback'), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(f) }).catch(() => {});
    }
    async send(history: AgentMessage[], signal?: AbortSignal, opts?: SendOpts): Promise<AgentReply> {
        /* Hard stop on the test lane: until its own worker points at the test project, any request
           here would reach the live database through the live worker. */
        if (LANE === 'test') throw new AgentError('off', 'المساعد متوقف على نسخة الاختبار');
        // text/plain keeps this a CORS simple request (no preflight), which some
        // mobile browsers/proxies mishandle; the Worker parses the body as JSON
        // regardless of content type. One automatic retry rides out transient
        // mobile network drops.
        const body = JSON.stringify({ messages: history.map(({ role, text }) => ({ role, text })), profile: opts?.profile, stream: !!opts?.onDelta });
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
