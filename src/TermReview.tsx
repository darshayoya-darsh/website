/* تدريب المصطلحات: سؤال من معجم المنصة نفسه (مفيش بنك أسئلة تاني)، ونقط محفوظة
   على الحساب، ولوحة صدارة على مستوى المنصة بترتيبين: الأسبوع والأسبوعي والكلي.
   الصفحة دي هي هدف إشعار المصطلح، فبتفتح على السؤال مباشرة. */
import React from 'react';
import { Link } from '@app/router';
import { Icon } from './Icon';
import { useAuth } from './auth';
import { useLang, t } from './i18n';
import { humanErr } from './errs';
import { nextTermQuestion, answerTerm, myTermPoints, termBoard, type TermQuestion, type TermPoints, type TermBoardRow } from './termQuiz';

/* ---------- نقط الطالب: بطاقة صغيرة بتتعرض في صفحة الحساب ---------- */
export function TermPointsCard() {
    useLang();
    const session = useAuth();
    const [p, setP] = React.useState<TermPoints | null>(null);
    const [failed, setFailed] = React.useState(false);
    React.useEffect(() => {
        if (!session) { setP(null); return; }
        let alive = true;
        myTermPoints().then((v) => { if (alive) { setP(v); setFailed(false); } }).catch(() => { if (alive) setFailed(true); });
        return () => { alive = false; };
    }, [session?.user.id]);
    if (!session) return null;
    return <div className="azu-account-block azu-tq-card">
        <h3 className="azu-account-h">{t('tq.card_h')}</h3>
        {failed
            ? <p className="azu-auth-note">{t('tq.load_fail')}</p>
            : p
                ? <p className="azu-auth-note">{t('tq.card_line', { total: p.total, week: p.week, answered: p.answered, correct: p.correct })}</p>
                : <p className="azu-auth-note">{t('tq.loading')}</p>}
        <div className="azu-tq-actions">
            <Link to="/review" className="azu-btn azu-btn-primary">{t('tq.card_start')}</Link>
            <Link to="/review/board" className="azu-btn azu-btn-outline">{t('tq.card_board')}</Link>
        </div>
    </div>;
}

/* ---------- صفحة السؤال ---------- */
export function TermReviewPage() {
    const lang = useLang();
    const session = useAuth();
    const [q, setQ] = React.useState<TermQuestion | null>(null);
    const [loading, setLoading] = React.useState(true);
    const [err, setErr] = React.useState('');
    const [busy, setBusy] = React.useState(false);
    const [picked, setPicked] = React.useState<number | null>(null);
    const [result, setResult] = React.useState<{ correct: boolean; points: number; total: number } | null>(null);
    const [points, setPoints] = React.useState<TermPoints | null>(null);

    const load = React.useCallback(async () => {
        setLoading(true); setErr(''); setPicked(null); setResult(null);
        try {
            const n = await nextTermQuestion();
            setQ(n);
            if (!n) setErr('');
        } catch (e) {
            setErr(humanErr(e, t('tq.load_fail')));
        } finally { setLoading(false); }
    }, []);

    React.useEffect(() => { if (session) { void load(); } else { setLoading(false); } }, [session?.user.id, load]);
    React.useEffect(() => {
        if (!session) { setPoints(null); return; }
        myTermPoints().then(setPoints).catch(() => setPoints(null));
    }, [session?.user.id, result?.total]);

    const choose = async (id: number) => {
        if (!q || busy || result) return;
        setBusy(true); setErr(''); setPicked(id);
        try {
            const r = await answerTerm(q.term_id, id);
            setResult(r);
        } catch (e) {
            setPicked(null);
            setErr(humanErr(e, t('tq.save_fail')));
        } finally { setBusy(false); }
    };

    /* الاختيارات: الصح + اتنين من نفس المجال من السيرفر، وبنخلطهم هنا كل مرة. */
    const choices = React.useMemo(() => {
        if (!q) return [];
        const all = [{ id: q.term_id, ar: q.ar, en: q.en }, ...(q.options || [])];
        const seen = new Set<number>();
        const uniq = all.filter((o) => (seen.has(o.id) ? false : (seen.add(o.id), true)));
        for (let i = uniq.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [uniq[i], uniq[j]] = [uniq[j], uniq[i]];
        }
        return uniq;
    }, [q]);

    /* العمود اللي بنسأل منه والعمود اللي بنختار منه بيتعكسوا مع اللغة:
       عربي → نشوف المصطلح الإنجليزي ونختار العربي، والعكس. */
    const askText = q ? (lang === 'ar' ? q.en : q.ar) : '';
    const askDir = lang === 'ar' ? 'ltr' : 'rtl';
    const optText = (o: { ar: string; en: string }) => (lang === 'ar' ? o.ar : o.en);
    const optDir = lang === 'ar' ? 'rtl' : 'ltr';

    return <section className="azu-section azu-flow azu-tq-page">
        <div className="azu-kicker">{t('tq.kicker')}</div>
        <h1 className="azu-title">{t('tq.title')}</h1>
        {/* الشرح الطويل دلوقتي. النسخة القصيرة الجاهزة: t('tq.lead_short') — بتتبدّل بسطر واحد لما يتقرر. */}
        <p className="azu-intro">{t('tq.lead')}</p>

        {!session && <div className="azu-pl-card">
            <p>{t('tq.guest')}</p>
            <p><Link to="/signin" className="azu-btn azu-btn-primary">{t('tq.signin')}</Link></p>
        </div>}

        {session && points && <p className="azu-tq-score">
            <span>{t('tq.total')} <b>{points.total}</b></span>
            <span>{t('tq.week')} <b>{points.week}</b></span>
            <span>{t('tq.answered')} <b>{points.answered}</b></span>
            <span>{t('tq.correct')} <b>{points.correct}</b></span>
        </p>}

        {session && loading && <p className="azu-pt-note">{t('tq.loading')}</p>}

        {session && !loading && !q && <div className="azu-pl-card">
            <p>{t('tq.empty')}</p>
            <p><Link to="/review/board" className="azu-btn azu-btn-outline">{t('tq.card_board')}</Link></p>
        </div>}

        {session && !loading && q && <div className="azu-tq-q" dir="auto">
            <div className="azu-tq-prompt">
                <div className="azu-tq-word" dir={askDir} lang={lang === 'ar' ? 'en' : 'ar'}>{askText}</div>
                {q.def && <p className="azu-tq-def" dir="auto">{q.def}</p>}
                {q.subject && <p className="azu-tq-meta">{[q.subject, q.area].filter(Boolean).join(' · ')}</p>}
            </div>
            <p className="azu-tq-ask">{lang === 'ar' ? t('tq.pick_ar') : t('tq.pick_en')}</p>
            <div className="azu-tq-opts">
                {choices.map((o) => {
                    const isRight = o.id === q.term_id;
                    const isPicked = picked === o.id;
                    const cls = 'azu-tq-opt'
                        + (result && isRight ? ' is-right' : '')
                        + (result && isPicked && !isRight ? ' is-wrong' : '');
                    return <button key={o.id} type="button" className={cls} dir={optDir} disabled={busy || !!result} onClick={() => { void choose(o.id); }}>
                        <span>{optText(o)}</span>
                        {result && isRight && <Icon name="check" size={15} />}
                        {result && isPicked && !isRight && <Icon name="close" size={15} />}
                    </button>;
                })}
            </div>

            {result && <div className={result.correct ? 'azu-tq-res is-ok' : 'azu-tq-res is-no'} role="status">
                <b>{result.correct ? t('tq.right') : t('tq.wrong')}</b>
                <span>{result.correct ? t('tq.plus', { n: result.points }) : t('tq.partial', { n: result.points })}</span>
                <span>{t('tq.total_now', { n: result.total })}</span>
            </div>}

            {result && <div className="azu-tq-answer">
                <div className="azu-tq-answer-row"><span className="azu-tq-answer-l">{t('tq.the_term')}</span><bdi dir="ltr">{q.en}</bdi> · <bdi dir="rtl">{q.ar}</bdi></div>
                {q.def && <p className="azu-tq-def" dir="auto">{q.def}</p>}
            </div>}

            <div className="azu-tq-actions">
                {result
                    ? <button type="button" className="azu-btn azu-btn-primary" disabled={busy} onClick={() => { void load(); }}>{t('tq.next')}</button>
                    : <span className="azu-tq-hint">{t('tq.hint')}</span>}
                <Link to="/review/board" className="azu-btn azu-btn-outline">{t('tq.card_board')}</Link>
            </div>
        </div>}

        {err && <p className="azu-pl-err" role="alert">{err}</p>}
    </section>;
}

/* ---------- لوحة الصدارة: ترتيبين في نفس الصفحة ---------- */
function BoardList({ title, note, rows, loading }: { title: string; note: string; rows: TermBoardRow[] | null; loading: boolean }) {
    return <div className="azu-tq-boardblock">
        <h3 className="azu-pl-h">{title}</h3>
        <p className="azu-pt-note">{note}</p>
        {loading && <p className="azu-pt-note">{t('tq.loading')}</p>}
        {!loading && rows && (rows.length
            ? <ol className="azu-pl-board">{rows.map((r, i) => <li key={r.name + i} className={r.me ? 'is-me' : ''}>
                <span className="r">{i + 1}</span>
                <span className="n">{r.name}{r.me ? t('tq.you') : ''}</span>
                <span className="m">{r.points}</span>
            </li>)}</ol>
            : <p className="azu-pt-note">{t('tq.none')}</p>)}
    </div>;
}

export function TermBoardPage() {
    useLang();
    const session = useAuth();
    const [week, setWeek] = React.useState<TermBoardRow[] | null>(null);
    const [all, setAll] = React.useState<TermBoardRow[] | null>(null);
    const [loading, setLoading] = React.useState(true);
    const [err, setErr] = React.useState('');
    const [points, setPoints] = React.useState<TermPoints | null>(null);

    React.useEffect(() => {
        if (!session) { setLoading(false); return; }
        let alive = true;
        setLoading(true); setErr('');
        Promise.all([termBoard('week'), termBoard('all'), myTermPoints()])
            .then(([w, a, p]) => { if (!alive) return; setWeek(w || []); setAll(a || []); setPoints(p); })
            .catch((e) => { if (alive) setErr(humanErr(e, t('tq.load_fail'))); })
            .finally(() => { if (alive) setLoading(false); });
        return () => { alive = false; };
    }, [session?.user.id]);

    return <section className="azu-section azu-flow azu-tq-page">
        <div className="azu-kicker">{t('tq.kicker')}</div>
        <h1 className="azu-title">{t('tq.board_title')}</h1>
        <p className="azu-intro">{t('tq.board_lead')}</p>

        {!session && <div className="azu-pl-card">
            <p>{t('tq.guest')}</p>
            <p><Link to="/signin" className="azu-btn azu-btn-primary">{t('tq.signin')}</Link></p>
        </div>}

        {session && <>
            {points && <p className="azu-tq-score">
                <span>{t('tq.total')} <b>{points.total}</b></span>
                <span>{t('tq.week')} <b>{points.week}</b></span>
                <span>{t('tq.answered')} <b>{points.answered}</b></span>
                <span>{t('tq.correct')} <b>{points.correct}</b></span>
            </p>}
            <BoardList title={t('tq.board_week')} note={t('tq.board_week_note')} rows={week} loading={loading} />
            <BoardList title={t('tq.board_all')} note={t('tq.board_all_note')} rows={all} loading={loading} />
            <p className="azu-pt-note">{t('tq.board_rules')}</p>
            <div className="azu-tq-actions">
                <Link to="/review" className="azu-btn azu-btn-primary">{t('tq.card_start')}</Link>
            </div>
        </>}

        {err && <p className="azu-pl-err" role="alert">{err}</p>}
    </section>;
}
