/* توصيات الطالب — بقواعد ثابتة على محتوى المنصة نفسه. مفيش أي خدمة مدفوعة أو AI.
   المدخلات: القسم، الفرقة، والاهتمامات/الهدف اللي الطالب كتبهم بنفسه في ملفه العلمي.
   المخرجات: عناصر حقيقية موجودة في المنصة (برامج، مجالات بحثية، تجارب معملية، خطوات) مع سبب واضح لكل ترشيح. */

import { SOFTWARE, DEPARTMENTS } from './data';
import { RESEARCH_DISCIPLINES } from './research';
import { SECTIONS } from './labData';
import { interestTag } from './interests';
import { pickLang } from './labels';

export interface Rec { id: string; title: string; why: string; to: string; score: number }
export interface RecGroup { key: string; ar: string; icon: string; items: Rec[] }

const DEPT_DISC: Record<string, string[]> = {
    chemistry: ['chemistry'],
    biology: ['biology', 'botany', 'zoology'],
    'physics-math': ['physics', 'math-cs', 'astronomy'],
    geology: ['geology'],
};

/* مفردات مطابقة بسيطة: الكلمة اللي الطالب بيكتبها بتقابل تخصص معين. مش محتوى منشور، مجرد مطابقة نص. */
const KEYWORDS: Record<string, string[]> = {
    chemistry: ['chemistry', 'analytical', 'organic', 'inorganic', 'biochem', 'polymer', 'كيمياء', 'كيميائ', 'تحليل', 'عضوية', 'طيف', 'بوليمر', 'صناع', 'chemistry'],
    physics: ['physics', 'optic', 'spectro', 'electronic', 'nuclear', 'energy', 'mechanic', 'فيزياء', 'طاقة', 'ميكانيكا', 'بصريات', 'موجات', 'إلكترونيات', 'نووي', 'physics'],
    'math-cs': ['math', 'statistic', 'programming', 'data', 'algorithm', 'comput', 'رياض', 'برمج', 'حاسب', 'بيانات', 'خوارزم', 'python', 'بايثون', 'إحصاء', 'math'],
    biology: ['biolog', 'genetic', 'microb', 'physiolog', 'environment', 'cell', 'أحياء', 'بيولوج', 'خلية', 'وراث', 'جين', 'ميكروب', 'فسيولوج', 'حيوي', 'biology'],
    botany: ['botany', 'plant', 'نبات', 'botany'],
    zoology: ['zoology', 'animal', 'حيوان', 'zoology'],
    astronomy: ['astronom', 'space', 'meteorolog', 'فلك', 'أرصاد', 'طقس', 'فضاء', 'astronomy'],
    geology: ['geolog', 'petroleum', 'geophys', 'جيولوج', 'صخور', 'معادن', 'بترول', 'geology'],
    ai: ['artificial', 'machine learning', 'ذكاء', 'تعلم آلي', 'machine learning', 'ai'],
};

const norm = (s: string) => s.toLowerCase().replace(/[إأآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');

function hit(text: string, words: string[]): string | null {
    const t = norm(text);
    for (const w of words) if (t.includes(norm(w))) return w;
    return null;
}

export function recommend(opts: { dept: string | null; year: number | null; interests: string[]; goal: string | null; courses?: string[]; remaining?: string[]; hasResearch?: boolean }): { groups: RecGroup[]; hasInputs: boolean } {
    const disc = (opts.dept && DEPT_DISC[opts.dept]) || [];
    const deptAr = DEPARTMENTS.find((d) => d.id === opts.dept)?.ar || '';
    const interests = (opts.interests || []).filter(Boolean);
    const goal = opts.goal || '';
    const hasInputs = interests.length > 0 || !!goal;

    const score = (title: string, text: string, tags: string[]): { n: number; why: string[] } => {
        let n = 0; const why: string[] = [];
        const deptHit = tags.find((t) => disc.includes(t));
        if (deptHit) { n += 3; why.push(pickLang(`Your department: ${deptAr}`, `قسمك: ${deptAr}`)); }
        for (const it of interests) {
            const tagOfInterest = interestTag(it) || Object.keys(KEYWORDS).find((k) => KEYWORDS[k].some((w) => norm(it).includes(norm(w))));
            if (tagOfInterest && tags.includes(tagOfInterest)) { n += 2; why.push(pickLang(`Your interest: ${it}`, `اهتمامك: ${it}`)); continue; }
            if (hit(it, [text])) { n += 1; why.push(pickLang(`Your interest: ${it}`, `اهتمامك: ${it}`)); }
        }
        if (goal && hit(goal, [text])) { n += 1; why.push(pickLang('Close to your goal', 'قريب من هدفك')); }
        const wordMatch = (c: string) => c.split(/\s+/).some((w) => w.length >= 5 && hit(title, [w]));
        const remainHit = (opts.remaining || []).find(wordMatch);
        if (remainHit) { n += 3; why.push(pickLang(`From the courses you still have: ${remainHit}`, `من المقررات اللي لسه عندك: ${remainHit}`)); }
        else {
            const courseHit = (opts.courses || []).find(wordMatch);
            if (courseHit) { n += 1; why.push(pickLang(`From your year's courses: ${courseHit}`, `من مقررات سنتك: ${courseHit}`)); }
        }
        return { n, why };
    };

    const software: Rec[] = SOFTWARE.map((s) => {
        const r = score(s.name, `${s.name} ${s.about} ${(s.specs || []).join(' ')}`, [s.disc]);
        return { id: `sw-${s.id}`, title: s.name, why: r.why.join(' · ') || pickLang('From the Scientific Software Hub', 'من مركز البرامج العلمية'), to: `/tools/software/${s.id}`, score: r.n };
    }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score).slice(0, 4);

    const research: Rec[] = RESEARCH_DISCIPLINES.map((d) => {
        const r = score(d.ar, `${d.ar} ${d.blurb}`, [d.id]);
        const bonus = opts.hasResearch && r.n > 0 ? 1 : 0;
        return { id: `rs-${d.id}`, title: d.ar, why: r.why.join(' · ') || pickLang('From the research tools', 'من أدوات البحث'), to: '/research/resources', score: r.n + bonus };
    }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score).slice(0, 3);

    const lab: Rec[] = SECTIONS.map((s) => {
        const r = score(s.ar, s.ar, [s.id]);
        return { id: `lab-${s.id}`, title: s.ar, why: r.why.join(' · ') || pickLang('Experiments available in the lab', 'تجارب متاحة في المعمل'), to: '/tools/lab', score: r.n };
    }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score).slice(0, 3);

    const steps: Rec[] = [
        { id: 'st-roadmap', title: pickLang('Your year roadmap', 'خريطة سنتك'), why: pickLang('Your year and track courses from the official bylaws', 'مقررات سنتك وشعبتك من اللوائح الرسمية'), to: '/tools/roadmap', score: 1 },
    ];
    if ((opts.year || 1) >= 3) steps.push({ id: 'st-sch', title: pickLang('Scholarships', 'المنح'), why: pickLang('The final years are the time to apply for scholarships', 'السنين الأخيرة هي وقت التقديم على المنح'), to: '/scholarships', score: 1 });
    if (interests.length || goal) steps.push({ id: 'st-port', title: pickLang('Complete your portfolio', 'كمّل ملفك العلمي'), why: pickLang('Everything you add improves the recommendations and the CV', 'كل حاجة بتضيفها بتحسّن التوصيات والسيرة الذاتية'), to: '/tools/portfolio', score: 1 });

    const groups: RecGroup[] = [
        { key: 'software', ar: pickLang('Software that helps you', 'برامج تساعدك'), icon: 'code', items: software },
        { key: 'research', ar: pickLang('Research areas close to you', 'مجالات بحثية قريبة منك'), icon: 'microscope', items: research },
        { key: 'lab', ar: pickLang('Lab experiments that suit you', 'تجارب معملية تناسبك'), icon: 'flask', items: lab },
        { key: 'steps', ar: pickLang('Next steps', 'الخطوة الجاية'), icon: 'arrow', items: steps },
    ].filter((g) => g.items.length > 0);

    return { groups, hasInputs };
}
