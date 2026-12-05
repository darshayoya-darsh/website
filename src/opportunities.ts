import React from 'react';
import { SUPA_URL, SUPA_KEY } from './auth';

/* Opportunities (table `opportunities`). Public read of published rows only; every write is
   super admin only (RLS in db/2026-11-30-opportunities.sql). The status shown to students is
   computed from the dates here, never stored, so an expired item can not stay "open". */

export type OppSection = 'scholarships_training' | 'jobs' | 'conferences_competitions' | 'career';
export const OPP_SECTIONS: { id: OppSection; ar: string; en: string }[] = [
    { id: 'scholarships_training', ar: 'المنح والتدريب', en: 'Scholarships & Training' },
    { id: 'jobs', ar: 'الوظائف', en: 'Jobs' },
    { id: 'conferences_competitions', ar: 'المؤتمرات والمسابقات', en: 'Conferences & Competitions' },
    { id: 'career', ar: 'التطوير المهني', en: 'Career Development' },
];

export interface OppRow {
    id: number; section: OppSection; title: string; org: string; kind: string | null; description: string;
    specialties: string[]; audience: string | null; conditions: string | null;
    opens_at: string | null; closes_at: string | null; apply_url: string | null; source_url: string;
    last_verified: string; status: 'published' | 'hidden'; created_at?: string; updated_at?: string;
}
export type OppInput = Omit<OppRow, 'id' | 'created_at' | 'updated_at'>;
export const OPP_COLS = 'id,created_at,updated_at,section,title,org,kind,description,specialties,audience,conditions,opens_at,closes_at,apply_url,source_url,last_verified,status';

export type OppState = 'open' | 'closing' | 'closed' | 'upcoming' | 'review';
export const OPP_STATE_AR: Record<OppState, string> = {
    open: 'Open', closing: 'Closing soon', closed: 'Closed', upcoming: 'Coming soon', review: 'Check the source',
};
export const CLOSING_SOON_DAYS = 7;

/* Today as YYYY-MM-DD in Cairo time, so a deadline never flips at the wrong hour. */
export function todayCairo(now: Date = new Date()): string {
    const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
    return p;
}
const dayNum = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return Math.floor(Date.UTC(y, m - 1, d) / 86400000); };

/* Rules: not started yet = upcoming. Closed before today = closed. A close date within 7 days
   (today included) = closing soon. No close date = "review source": never counted as open. */
export function oppState(r: Pick<OppRow, 'opens_at' | 'closes_at'>, today: string = todayCairo()): OppState {
    if (r.closes_at && r.closes_at < today) return 'closed';
    if (r.opens_at && r.opens_at > today) return 'upcoming';
    if (!r.closes_at) return 'review';
    return dayNum(r.closes_at) - dayNum(today) <= CLOSING_SOON_DAYS ? 'closing' : 'open';
}
export function daysLeft(closes: string | null, today: string = todayCairo()): number | null {
    return closes ? dayNum(closes) - dayNum(today) : null;
}

export const isHttps = (u: string) => /^https:\/\/[^\s]{4,250}$/.test(u);

let cache: OppRow[] | null = null;
let inflight: Promise<OppRow[]> | null = null;
export function loadOpps(force = false): Promise<OppRow[]> {
    if (force) { cache = null; inflight = null; }
    if (!inflight) {
        inflight = fetch(`${SUPA_URL}/rest/v1/opportunities?select=${OPP_COLS}&status=eq.published&order=closes_at.asc.nullslast,id.desc&limit=500`, { headers: { apikey: SUPA_KEY } })
            .then((r) => { if (!r.ok) throw new Error('load'); return r.json(); })
            .then((rows: OppRow[]) => { cache = Array.isArray(rows) ? rows.filter((x) => isHttps(x.source_url)) : []; return cache; })
            .catch(() => { inflight = null; throw new Error('load'); });
    }
    return inflight;
}
export function useOpps(): { rows: OppRow[]; loading: boolean; error: boolean } {
    const [st, setSt] = React.useState<{ rows: OppRow[]; loading: boolean; error: boolean }>({ rows: cache || [], loading: !cache, error: false });
    React.useEffect(() => {
        let live = true;
        loadOpps().then((rows) => { if (live) setSt({ rows, loading: false, error: false }); }).catch(() => { if (live) setSt({ rows: [], loading: false, error: true }); });
        return () => { live = false; };
    }, []);
    return st;
}

/* Career development guides: written from the sources linked on each card. No opportunities here. */
export interface CareerGuide { id: string; title: string; summary: string; points: string[]; sources: { label: string; href: string }[]; }
export const CAREER_GUIDES: CareerGuide[] = [
    {
        id: 'cv', title: 'كتابة السيرة الذاتية (CV)',
        summary: 'السيرة الذاتية ملخص مختصر لمهاراتك وتعليمك وخبرتك. لوحدها لا تضمن الوظيفة، لكنها عامل مهم في الوصول للمقابلة.',
        points: [
            'عدّلها حسب الوظيفة أو التدريب الذي تتقدم له، واختر الخبرات التي تعكس المهارات التي يهتم بها صاحب العمل.',
            'اكتب بلغة محددة وفعلية وقائمة على الحقائق، وأرفق الأرقام كلما أمكن (مثلًا عدد العينات أو المشاركين أو النتيجة).',
            'اجعلها منظمة وسهلة التصفح بسرعة، بتنسيق ثابت ومسافات متوازنة.',
            'أكثر الأخطاء شيوعًا: أخطاء الإملاء والقواعد، غياب البريد ورقم الهاتف، الأفعال السلبية بدل أفعال الإنجاز، وعدم إظهار النتائج.',
            'راجعها مع شخص آخر قبل الإرسال.',
        ],
        sources: [{ label: 'Harvard College: Guide to Creating a Strong Resume', href: 'https://careerservices.fas.harvard.edu/resources/create-a-strong-resume/' }],
    },
    {
        id: 'interview', title: 'الاستعداد للمقابلات',
        summary: 'أول سؤال في أغلب المقابلات هو "حدثني عن نفسك"، وبعده أسئلة سلوكية تبدأ غالبًا بـ "احكِ عن موقف".',
        points: [
            'جهّز إجابة قصيرة عن نفسك تربط خلفيتك بما تتقدم له.',
            'للأسئلة السلوكية استخدم طريقة STAR: الموقف (Situation)، المهمة (Task)، الإجراء (Action)، النتيجة (Result).',
            'ركّز معظم الإجابة على الإجراء الذي قمت به أنت، وأنهِ بنتيجة واضحة.',
            'تدرّب بصوت عالٍ قبل المقابلة على أمثلة حقيقية من دراستك أو مشاريعك.',
        ],
        sources: [{ label: 'MIT CAPD: Career toolkit, Interviewing', href: 'https://capd.mit.edu/resources/career-toolkit-interviewing/' }],
    },
    {
        id: 'portfolio', title: 'ملف الأعمال (Portfolio)',
        summary: 'ملف الأعمال يعرض مهاراتك وإنجازاتك ومشاريعك، ويفيدك عند التقديم لوظيفة أو دراسات عليا أو منحة.',
        points: [
            'اجعله مناسبًا لهدفك: وظيفة، أو دراسات عليا، أو منحة. شكله يختلف حسب التخصص، فاسأل من هم في مجالك عن الشكل المعتاد.',
            'يمكن أن يكون ملف PDF ثابتًا أو موقعًا، ويضم صورًا أو أكوادًا أو نتائج حسب مجالك.',
            'ضع فيه أعمالًا فعلية: مشروع تخرج، تقرير معملي، ورقة بحثية، أو كود تحليل بيانات، مع وصف قصير لدورك فيها.',
        ],
        sources: [{ label: 'MIT CAPD: Portfolios', href: 'https://capd.mit.edu/channels/portfolios/' }],
    },
    {
        id: 'linkedin', title: 'ملف LinkedIn',
        summary: 'ملفك على LinkedIn صفحة مهنية تعرّف الناس بك وتساعد أصحاب العمل على إيجادك.',
        points: [
            'أضف صورة مهنية وعنوانًا (Headline) واضحًا، ويمكنك تعديله ليعبّر عن مجالك.',
            'اكتب قسم "نبذة" يوضح هدفك ودوافعك ومهاراتك.',
            'أضف كل تعليمك وخبراتك ذات الصلة، وقائمة المهارات المناسبة.',
            'اطلب توصيات من أساتذتك أو زملائك، وراقب مؤشر قوة الملف.',
            'تحكم فيما يظهر لغيرك من إعدادات الخصوصية.',
        ],
        sources: [{ label: 'LinkedIn Help: Create a good LinkedIn profile', href: 'https://www.linkedin.com/help/linkedin/answer/a554351' }],
    },
    {
        id: 'skills', title: 'المهارات المطلوبة لسوق العمل',
        summary: 'جمعية NACE تعرّف ثماني كفاءات للجاهزية الوظيفية يحتاجها الخريج في أي تخصص.',
        points: [
            'التطوير المهني والذاتي (Career & Self-Development).',
            'التواصل (Communication).',
            'التفكير النقدي (Critical Thinking).',
            'المساواة والشمول (Equity & Inclusion).',
            'القيادة (Leadership).',
            'الاحترافية (Professionalism).',
            'العمل الجماعي (Teamwork).',
            'التقنية (Technology).',
            'اختر كفاءة أو اثنتين وابدأ بتدريب نفسك عليهما بمشروع أو نشاط طلابي، ثم اذكرهما في سيرتك بنتيجة.',
        ],
        sources: [{ label: 'NACE: What is Career Readiness', href: 'https://www.naceweb.org/career-readiness/competencies/career-readiness-defined/' }],
    },
];
