/* Community tab data layer: the RPC calls in one place, and the Arabic/English
   text for every error the database can return. Every rule lives in the
   database; this file only calls it and translates the answer. */
import { rpc } from './api';
import { pickLang } from './labels';

export type GroupKind = 'students' | 'admins';
export type GroupStatus = 'open' | 'full' | 'paused' | 'archived';

export interface CommunityGroup {
    id: number; faculty: string; kind: GroupKind; seq: number; label: string;
    invite_url: string; capacity: number; member_count: number; count_source: string;
    status: GroupStatus; note: string | null; opened_at: string; updated_at: string; report_count?: number;
}
export interface GroupAdmin { role: 'primary' | 'backup'; profile_id: string; full_name: string | null; email: string | null }
export interface LinkChange { group_id: number; old_url: string; new_url: string | null; reason: string | null; changed_at: string }
export interface CommunityPanel { faculty: string; groups: CommunityGroup[]; admins: GroupAdmin[]; link_history: LinkChange[] }
export interface MyLink {
    ok: boolean; has_group: boolean; faculty: string | null; id?: number;
    label?: string; seq?: number; invite_url?: string; member_count?: number; capacity?: number; open_count?: number;
}

/* Codes the database raises, with the two texts the site shows. */
const ERRORS: [string, string, string][] = [
    ['already_reported_today', 'You already reported this group today. The supervisor has it.', 'انت بلّغت عن الجروب ده النهاردة. المشرف عنده البلاغ.'],
    ['signin_required', 'Sign in first.', 'سجّل الدخول الأول.'],
    ['girls_groups_off', "Girls' faculty groups are off right now.", 'جروبات الطالبات مش مفتوحة حاليًا.'],
    ['admins_group_exists', 'This faculty already has an admins group.', 'فيه جروب أدمنز بالفعل للكلية دي.'],
    ['same_url', "That is the same link already saved.", 'اللينك ده هو نفسه الموجود.'],
    ['bad_count', 'The count must be between zero and the capacity.', 'العدد لازم يكون بين صفر والسعة.'],
    ['archived_is_final', 'An archived group cannot be reopened.', 'الجروب المؤرشف مش بيرجع شغّال.'],
    ['bad_status', 'That status is not valid.', 'الحالة دي مش مقبولة.'],
    ['bad_kind', 'Choose students group or admins group.', 'اختار جروب طلبة أو جروب أدمنز.'],
    ['not_found', 'This group no longer exists.', 'الجروب ده مش موجود.'],
    ['forbidden', 'This is not yours to change.', 'مش من حقك تعدّل ده.'],
    ['23514', 'The link must be a WhatsApp invite link.', 'اللينك لازم يكون لينك دعوة واتساب.'],
    ['23505', 'This group number already exists.', 'رقم الجروب ده موجود بالفعل.'],
];

export function communityError(e: unknown): string {
    const raw = String((e as { message?: string })?.message ?? e ?? '');
    for (const [code, en, ar] of ERRORS) if (raw.includes(code)) return pickLang(en, ar);
    if (/community_groups_url_chk|invite_url/.test(raw)) return pickLang('The link must be a WhatsApp invite link.', 'اللينك لازم يكون لينك دعوة واتساب.');
    if (/community_groups_capacity_chk|capacity/.test(raw)) return pickLang('Capacity must be between 10 and 1024.', 'السعة لازم تكون بين ١٠ و١٠٢٤.');
    if (/community_groups_members_chk|member_count/.test(raw)) return pickLang('The member count is larger than the capacity.', 'عدد الأعضاء أكبر من السعة.');
    return pickLang('Something went wrong. Try again.', 'حصل خطأ. جرّب تاني.');
}

export const myLink = () => rpc<MyLink>('community_my_link');

/* A report about one group's link. Three different accounts in 24 hours close the
   group; the next open group then shows to students on its own. */
export const reportLink = (id: number, note?: string) =>
    rpc<{ ok: boolean; reports: number; closed: boolean; already_closed: boolean }>(
        'community_report_link', { p_id: id, p_note: note?.trim() ? note.trim() : null });
export const loadPanel = (faculty: string) => rpc<CommunityPanel>('community_panel', { p_faculty: faculty });

export const createGroup = (p: { faculty: string; kind: GroupKind; url: string; capacity: number; note?: string }) =>
    rpc<{ ok: boolean; id: number; seq: number; label: string }>('community_create_group', {
        p_faculty: p.faculty, p_kind: p.kind, p_invite_url: p.url.trim(),
        p_capacity: p.capacity, p_note: p.note?.trim() ? p.note.trim() : null,
    });

export const setCount = (id: number, count: number) =>
    rpc<{ ok: boolean; status: GroupStatus }>('community_set_count', { p_id: id, p_count: count });

export const setGroupStatus = (id: number, status: GroupStatus) =>
    rpc<{ ok: boolean; status: GroupStatus; member_count?: number; count_lowered?: boolean; reports_cleared?: number }>(
        'community_group_status', { p_id: id, p_status: status });

export const rotateLink = (id: number, url: string, reason: string) =>
    rpc<{ ok: boolean }>('community_rotate_link', { p_id: id, p_new_url: url.trim(), p_reason: reason.trim() || null });

export const reorderGroups = (faculty: string, kind: GroupKind, ids: number[]) =>
    rpc<{ ok: boolean; count: number }>('community_reorder', { p_faculty: faculty, p_kind: kind, p_ids: ids });

export const FACULTY_IDS = ['boys-cairo', 'girls-cairo', 'boys-assiut', 'girls-assiut'] as const;
export const isGirlsFaculty = (id: string) => id.startsWith('girls-');

export function groupStatusText(s: GroupStatus): string {
    return pickLang(
        ({ open: 'Open', full: 'Full', paused: 'Paused', archived: 'Archived' } as Record<GroupStatus, string>)[s],
        ({ open: 'مفتوح', full: 'ممتلئ', paused: 'موقوف', archived: 'مؤرشف' } as Record<GroupStatus, string>)[s],
    );
}
