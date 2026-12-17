/* تجميع دليل المنصة من الملفات اللي جنب كل أداة، والبحث فيه.
   الترتيب: نص منشور في جدول help في قاعدة البيانات (بيتولّد من نفس الملفات دي وقت النشر)،
   ولو الجدول مش متاح بنرجع للنص المدمج مع الصفحة. */

import type { HelpEntry, HelpText } from './types';
import { SKY_HELP } from '../sky/help';
import { TOOL_HELP } from './tools';
import { PAGE_HELP } from './pages';

export type { HelpEntry, HelpText } from './types';

export const ALL_HELP: HelpEntry[] = [...PAGE_HELP, ...TOOL_HELP, ...SKY_HELP];

/** المسار من غير كويري أو هاش. */
export function routeOf(hash: string): string {
    const h = (hash || '').replace(/^#/, '').split('?')[0];
    return h || '/';
}

/** أقرب مدخل للصفحة: مطابقة كاملة، وإلا أطول بداية مطابقة. */
export function helpForRoute(hash: string, list: HelpEntry[] = ALL_HELP): HelpEntry | null {
    const r = routeOf(hash);
    const exact = list.find((x) => x.route === r);
    if (exact) return exact;
    const pref = list.filter((x) => x.route !== '/' && r.startsWith(x.route)).sort((a, b) => b.route.length - a.route.length);
    return pref[0] || null;
}

/** مدخلات إضافية من نص السؤال، عشان سؤال عن صفحة تانية يلاقي إجابته. */
export function helpForQuestion(question: string, exclude: string | undefined, list: HelpEntry[] = ALL_HELP): HelpEntry[] {
    const q = (question || '').toLowerCase();
    if (!q.trim()) return [];
    return list.filter((x) => x.route !== exclude).map((x) => {
        let s = 0;
        for (const k of x.keys) if (q.includes(k.toLowerCase())) s += k.length;
        return { x, s };
    }).filter((v) => v.s > 0).sort((a, b) => b.s - a.s).slice(0, 2).map((v) => v.x);
}

function block(t: HelpText, route: string, label: string): string {
    return [
        `[${label}: ${route}]`,
        `الصفحة: ${t.title}`,
        `الغرض: ${t.what}`,
        `الخطوات: ${t.steps.join(' | ')}`,
        `أخطاء شائعة: ${t.mistakes.join(' | ')}`,
        `لو حصلت مشكلة: ${t.fix}`,
        `Page: ${t.title} — ${t.what}`,
        `Steps: ${t.steps.join(' | ')}`,
        `Common mistakes: ${t.mistakes.join(' | ')}`,
        `If something fails: ${t.fix}`,
    ].join('\n');
}

const RULE = [
    'قاعدة إلزامية: جاوب من دليل المنصة اللي فوق ده وبس. لو السؤال مش موجود في الدليل، قول صريح: «المعلومة دي مش موجودة في دليل المنصة» ووجّه الطالب لصفحة «أبلغ عن مشكلة» عشان يبلّغ الفريق. متخترعش خطوات أو أرقام أو أسماء صفحات.',
    'Mandatory rule: answer only from the platform help above. If the question is not covered, say plainly that it is not in the platform help and point the student to "Report a problem". Never invent steps, numbers or page names.',
].join('\n');

/** السياق اللي بيتبعت مع سؤال الطالب. */
export function helpContext(hash: string, question: string, list: HelpEntry[] = ALL_HELP): string {
    const main = helpForRoute(hash, list);
    const extra = helpForQuestion(question, main?.route, list);
    const blocks: string[] = [];
    if (main) blocks.push(block(main.ar, routeOf(hash), 'الصفحة الحالية للطالب'));
    for (const x of extra) blocks.push(block(x.ar, x.route, 'صفحة أخرى قد يكون السؤال عنها'));
    return `${blocks.join('\n\n')}\n\n${RULE}`;
}
