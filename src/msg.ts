import { ensureFreshToken, SUPA_URL, SUPA_KEY } from './auth';

/* In-platform inbox for the Contact and Report forms.
   Students insert their own rows; only the super admin can read them (RLS). */

export type MsgKind = 'contact' | 'report' | 'suggestion';
export interface MsgRow {
    id: number; created_at: string; kind: MsgKind; name: string; email: string | null; phone: string | null;
    subject: string | null; body: string; page: string | null; user_id: string | null; read_at: string | null;
}

async function rest(path: string, init?: RequestInit): Promise<Response> {
    const token = await ensureFreshToken();
    const r = await fetch(`${SUPA_URL}/rest/v1${path}`, {
        ...init,
        headers: { apikey: SUPA_KEY, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...((init && init.headers) || {}) },
    });
    if (!r.ok) throw new Error('request failed');
    return r;
}

export async function msgSend(f: { kind: MsgKind; name: string; email?: string; phone?: string; subject?: string; body: string; page?: string; user_id: string; hp?: string }): Promise<void> {
    await rest('/inbox_messages', {
        method: 'POST', headers: { Prefer: 'return=minimal' },
        body: JSON.stringify({ kind: f.kind, name: f.name, email: f.email || null, phone: f.phone || null, subject: f.subject || null, body: f.body, page: f.page || null, user_id: f.user_id, hp: f.hp || null }),
    });
}

export async function msgList(): Promise<MsgRow[]> {
    const r = await rest('/inbox_messages?select=id,created_at,kind,name,email,phone,subject,body,page,user_id,read_at&order=created_at.desc&limit=500');
    return r.json();
}
export async function msgSetRead(id: number, read: boolean): Promise<void> {
    await rest(`/inbox_messages?id=eq.${id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ read_at: read ? new Date().toISOString() : null }) });
}
export async function msgDelete(id: number): Promise<void> {
    await rest(`/inbox_messages?id=eq.${id}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
}
