/* Activities and Alumni, phase 1: the real page shape with the empty states
   from the spec. Nothing here invents content; it reads what is published and
   says so plainly when there is nothing yet. */
import React from 'react';
import { pickLang, cityLabel } from './labels';
import { useLang } from './i18n';
import { FACULTIES } from './data';
import { useAuth } from './auth';
import { rest } from './api';

const L = pickLang;
const COMMITTEES: { id: string; en: string; ar: string; blurbEn: string; blurbAr: string }[] = [
    { id: 'scientific', en: 'Scientific Committee', ar: 'اللجنة العلمية', blurbEn: 'Seminars, research circles, science fair', blurbAr: 'ندوات وحلقات بحث ومعرض علوم' },
    { id: 'cultural', en: 'Cultural Committee', ar: 'اللجنة الثقافية', blurbEn: 'Debates, book club, lectures', blurbAr: 'مناظرات ونادي كتاب ومحاضرات' },
    { id: 'artistic', en: 'Artistic Committee', ar: 'اللجنة الفنية', blurbEn: 'Theatre, drawing, music', blurbAr: 'مسرح ورسم وموسيقى' },
    { id: 'sports', en: 'Sports Committee', ar: 'اللجنة الرياضية', blurbEn: 'Football, volleyball, athletics', blurbAr: 'كرة قدم وطائرة وألعاب قوى' },
    { id: 'social', en: 'Social Committee', ar: 'اللجنة الاجتماعية', blurbEn: 'Trips, charity, volunteering', blurbAr: 'رحلات وخير وتطوع' },
    { id: 'scouts', en: 'Scouts Committee', ar: 'لجنة الجوالة', blurbEn: 'Scouting, camps, training', blurbAr: 'جوالة ومعسكرات وتدريب' },
];

interface ActivityRow { id: number; committee: string; title_en: string; title_ar: string | null; starts_at: string | null }

export function ActivitiesPage() {
    useLang();
    const auth = useAuth();
    const [fac, setFac] = React.useState<string>(auth?.user.faculty || 'boys-cairo');
    const [rows, setRows] = React.useState<ActivityRow[] | null>(null);
    const [err, setErr] = React.useState('');

    React.useEffect(() => {
        let alive = true;
        setRows(null); setErr('');
        if (!auth) { setRows([]); setErr(L('Sign in to see your faculty activities.', 'سجّل الدخول عشان تشوف أنشطة كليتك.')); return; }
        (async () => {
            try {
                const r = await rest(`/activities?select=id,committee,title_en,title_ar,starts_at&faculty=eq.${fac}&status=eq.published&deleted_at=is.null&order=starts_at.asc&limit=60`);
                const data = await r.json() as ActivityRow[];
                if (alive) setRows(Array.isArray(data) ? data : []);
            } catch (e) {
                /* رسالة السيرفر نفسها، مش رسالة عامة: لو المشكلة صلاحية أو جلسة لازم تبان. */
                const raw = String((e as { message?: string })?.message ?? e ?? '');
                if (alive) { setRows([]); setErr(raw || L('We could not load the activities.', 'مقدرناش نجيب الأنشطة.')); }
            }
        })();
        return () => { alive = false; };
    }, [fac, auth?.user.id]);

    return <section className="azu-section azu-flow">
        <div className="azu-kicker">{L('ACTIVITIES', 'الأنشطة')}</div>
        <h2 className="azu-title">{L('Student activities', 'الأنشطة الطلابية')}</h2>
        <p className="azu-intro">{L(
            'Six committees in every faculty. Choose your faculty to see what is coming.',
            'ست لجان في كل كلية. اختار كليتك عشان تشوف اللي جاي.',
        )}</p>

        <div className="azu-comm-facrow">
            {FACULTIES.map((f) => <button key={f.id} type="button"
                className={`azu-cbtn sm${fac === f.id ? ' primary' : ''}`}
                onClick={() => setFac(f.id)}>
                {L(f.en, f.ar)} · {cityLabel(f.city)}
            </button>)}
        </div>

        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        {rows === null && <p className="azu-admin-note" role="status">{L('Loading…', 'بيحمّل…')}</p>}

        {rows !== null && <div className="azu-comm-grid">
            {COMMITTEES.map((c) => {
                const mine = rows.filter((r) => r.committee === c.id);
                return <div key={c.id} className={`azu-comm-card sm${mine.length ? '' : ' is-quiet'}`}>
                    <h3 className="azu-comm-h">{L(c.en, c.ar)}</h3>
                    <p className="azu-comm-p">{L(c.blurbEn, c.blurbAr)}</p>
                    {mine.length === 0
                        ? <p className="azu-comm-fine">{L('Nothing announced yet.', 'لسه مفيش حاجة معلنة.')}</p>
                        : <ul className="azu-ticks">{mine.slice(0, 4).map((r) => <li key={r.id}>{L(r.title_en, r.title_ar || r.title_en)}</li>)}</ul>}
                </div>;
            })}
        </div>}
    </section>;
}

interface OppRow { id: number; title: string; org: string; closes_at: string | null; source_url: string }
interface MentorRow { id: number; full_name: string; job_title: string | null; employer: string | null }

export function AlumniPage() {
    useLang();
    const auth = useAuth();
    const [opps, setOpps] = React.useState<OppRow[] | null>(null);
    const [mentors, setMentors] = React.useState<MentorRow[] | null>(null);
    const [err, setErr] = React.useState('');

    React.useEffect(() => {
        let alive = true;
        if (!auth) { setOpps([]); setMentors([]); setErr(L('Sign in to see openings and mentoring.', 'سجّل الدخول عشان تشوف الوظائف والإرشاد.')); return; }
        (async () => {
            try {
                const [o, m] = await Promise.all([
                    rest('/v_alumni_opportunities?select=id,title,org,closes_at,source_url&limit=12'),
                    rest('/v_alumni_public?select=id,full_name,job_title,employer&open_to_mentoring=is.true&limit=12'),
                ]);
                if (!alive) return;
                const oj = await o.json(); const mj = await m.json();
                setOpps(Array.isArray(oj) ? oj : []); setMentors(Array.isArray(mj) ? mj : []);
            } catch (e) {
                const raw = String((e as { message?: string })?.message ?? e ?? '');
                if (alive) { setOpps([]); setMentors([]); setErr(raw || L('We could not load this page.', 'مقدرناش نجيب الصفحة دي.')); }
            }
        })();
        return () => { alive = false; };
    }, [auth?.user.id]);

    return <section className="azu-section azu-flow">
        <div className="azu-kicker">{L('ALUMNI', 'الخريجين')}</div>
        <h2 className="azu-title">{L('After graduation', 'بعد التخرج')}</h2>
        <p className="azu-intro">{L(
            'Verified openings, training and postgraduate calls, and graduates who offered to mentor. No personal contact details are shown anywhere; a mentor answers a request only if they choose to.',
            'فرص متحققة وتدريب ونداءات دراسات عليا، وخريجين عرضوا الإرشاد. مفيش أي بيانات تواصل شخصية بتتعرض في أي مكان؛ والمرشد بيرد على الطلب لو حب.',
        )}</p>

        {err && <p className="azu-admin-err" role="alert">{err}</p>}

        <div className="azu-comm-grid">
            <div className={`azu-comm-card${opps && opps.length ? '' : ' is-quiet'}`}>
                <h3 className="azu-comm-h">{L('Openings and training', 'وظائف وتدريب')}</h3>
                {opps === null ? <p className="azu-admin-note">{L('Loading…', 'بيحمّل…')}</p>
                    : opps.length === 0
                        ? <p className="azu-comm-p">{L('No verified openings right now. Every opening here carries its source and its closing date.',
                            'مفيش فرص متحققة دلوقتي. كل فرصة هنا معاها مصدرها وتاريخ إغلاقها.')}</p>
                        : <ul className="azu-ticks">{opps.map((o) => <li key={o.id}>{o.title} — {o.org}</li>)}</ul>}
            </div>
            <div className={`azu-comm-card${mentors && mentors.length ? '' : ' is-quiet'}`}>
                <h3 className="azu-comm-h">{L('Mentoring', 'الإرشاد')}</h3>
                {mentors === null ? <p className="azu-admin-note">{L('Loading…', 'بيحمّل…')}</p>
                    : mentors.length === 0
                        ? <p className="azu-comm-p">{L('No graduate has offered mentoring yet. When they do, their name, field and topics show here and you can send a request.',
                            'لسه مفيش خريج عرض الإرشاد. لما يحصل، اسمه ومجاله ومواضيعه تظهر هنا وتقدر تبعت طلب.')}</p>
                        : <ul className="azu-ticks">{mentors.map((m) => <li key={m.id}>{m.full_name}{m.job_title ? ` — ${m.job_title}` : ''}</li>)}</ul>}
            </div>
        </div>

        <div className="azu-comm-notes">
            <h3 className="azu-comm-h">{L('Not built yet', 'لسه مش مبني')}</h3>
            <ul className="azu-ticks">
                <li>{L('The graduates directory (names and profiles) is switched off by the owner’s decision. Only openings and mentoring show.',
                    'دليل الخريجين بالأسماء والملفات مقفول بقرار صاحب المنصة. اللي بيظهر بس الفرص والإرشاد.')}</li>
                <li>{L('Contact happens through a request the graduate approves. No phone numbers are shown.',
                    'التواصل بيتم بطلب موافقة الخريج عليه. مفيش أرقام تليفونات بتتعرض.')}</li>
            </ul>
        </div>
    </section>;
}
