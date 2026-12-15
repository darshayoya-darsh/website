import React from 'react';
import { SUPA_URL, SUPA_KEY } from './auth';

/* Opportunities (table `opportunities`). Public read of published rows only; every write is
   super admin only (RLS in db/2026-11-30-opportunities.sql). The status shown to students is
   computed from the dates here, never stored, so an expired item can not stay "open". */

export type OppSection = 'scholarships_training' | 'jobs' | 'conferences_competitions' | 'career';
export const OPP_SECTIONS: { id: OppSection; ar: string; en: string }[] = [
    { id: 'scholarships_training', ar: 'Scholarships and internships', en: 'Scholarships & Training' },
    { id: 'jobs', ar: 'Jobs', en: 'Jobs' },
    { id: 'conferences_competitions', ar: 'Conferences and competitions', en: 'Conferences & Competitions' },
    { id: 'career', ar: 'Career development', en: 'Career Development' },
];

export interface OppRow {
    id: number; section: OppSection; title: string; org: string; kind: string | null; description: string;
    specialties: string[]; audience: string | null; conditions: string | null;
    opens_at: string | null; closes_at: string | null; apply_url: string | null; source_url: string;
    last_verified: string; /* pending = a graduate posted it and an admin has not approved it yet */ status: 'published' | 'hidden' | 'pending'; created_at?: string; updated_at?: string;
    /* Set when a reviewed graduate posted it, so the card can say so. */
    alumni_id?: number | null;
    /* Worked out by the database (public.opp_state) so the browser clock cannot change it. */
    state?: OppState; days_left?: number | null;
}
export type OppInput = Omit<OppRow, 'id' | 'created_at' | 'updated_at'>;
export const OPP_COLS = 'id,created_at,updated_at,section,title,org,kind,description,specialties,audience,conditions,opens_at,closes_at,apply_url,source_url,last_verified,status,alumni_id';
const OPP_PUBLIC_COLS = OPP_COLS.split(',').filter((name) => name !== 'created_at' && name !== 'updated_at').join(',');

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
export function oppState(r: Pick<OppRow, 'opens_at' | 'closes_at'> & { state?: OppState }, today: string = todayCairo()): OppState {
    /* The database is the source of truth for the state; the date rules below are the fallback for
       a row that arrived without it (an older cached response, or the admin preview form). */
    if (r.state && ['open', 'closing', 'closed', 'upcoming', 'review'].includes(r.state)) return r.state;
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
        inflight = fetch(`${SUPA_URL}/rest/v1/opportunities_live?select=${OPP_PUBLIC_COLS},state,days_left&order=closes_at.asc.nullslast,id.desc&limit=500`, { headers: { apikey: SUPA_KEY } })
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
        id: 'cv', title: 'Writing a CV',
        summary: 'A CV is a short summary of your skills, education and experience. On its own it does not get you the job, but it matters for reaching the interview.',
        points: [
            'Adjust it for the job or internship you are applying to, and pick the experience that shows the skills the employer cares about.',
            'Write in specific, active, fact-based language, and add numbers wherever you can, such as sample counts, participants or results.',
            'Keep it organised and easy to scan quickly, with consistent formatting and even spacing.',
            'The commonest mistakes: spelling and grammar slips, a missing email or phone number, passive wording instead of achievement verbs, and no results shown.',
            'Have someone else read it before you send it.',
        ],
        sources: [{ label: 'Harvard College: Guide to Creating a Strong Resume', href: 'https://careerservices.fas.harvard.edu/resources/create-a-strong-resume/' }],
    },
    {
        id: 'interview', title: 'Preparing for interviews',
        summary: 'The first question in most interviews is tell me about yourself, followed by behavioural questions that usually begin with tell me about a time.',
        points: [
            'Prepare a short answer about yourself that links your background to what you are applying for.',
            'For behavioural questions use STAR: Situation, Task, Action, Result.',
            'Spend most of the answer on what you did, and finish with a clear result.',
            'Practise out loud before the interview with real examples from your studies or projects.',
        ],
        sources: [{ label: 'MIT CAPD: Career toolkit, Interviewing', href: 'https://capd.mit.edu/resources/career-toolkit-interviewing/' }],
    },
    {
        id: 'portfolio', title: 'Portfolio',
        summary: 'A portfolio shows your skills, achievements and projects, and helps when you apply for a job, postgraduate study or a scholarship.',
        points: [
            'Make it fit your goal: a job, postgraduate study or a scholarship. Its shape differs by field, so ask people in your field what the usual form is.',
            'It can be a static PDF or a website, and include images, code or results depending on your field.',
            'Put real work in it: a graduation project, a lab report, a research paper or data analysis code, each with a short note on your role.',
        ],
        sources: [{ label: 'MIT CAPD: Portfolios', href: 'https://capd.mit.edu/channels/portfolios/' }],
    },
    {
        id: 'linkedin', title: 'LinkedIn profile',
        summary: 'Your LinkedIn profile is a professional page that introduces you and helps employers find you.',
        points: [
            'Add a professional photo and a clear headline, and edit it to reflect your field.',
            'Write a summary section that shows your goal, your motivation and your skills.',
            'Add all your relevant education and experience, and a list of the right skills.',
            'Ask your professors or colleagues for recommendations, and watch the profile strength meter.',
            'Control what others see from the privacy settings.',
        ],
        sources: [{ label: 'LinkedIn Help: Create a good LinkedIn profile', href: 'https://www.linkedin.com/help/linkedin/answer/a554351' }],
    },
    {
        id: 'skills', title: 'Skills the job market asks for',
        summary: 'NACE defines eight career-readiness competencies that a graduate needs in any field.',
        points: [
            'Career and Self-Development.',
            'Communication.',
            'Critical Thinking.',
            'Equity & Inclusion.',
            'Leadership.',
            'Professionalism.',
            'Teamwork.',
            'Technology.',
            'Pick one or two competencies, train yourself in them through a project or a student activity, then show them on your CV with a result.',
        ],
        sources: [{ label: 'NACE: What is Career Readiness', href: 'https://www.naceweb.org/career-readiness/competencies/career-readiness-defined/' }],
    },
];
