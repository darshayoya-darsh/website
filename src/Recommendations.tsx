import React from 'react';
import { Link } from '@app/router';
import { useAuth } from './auth';
import { Icon } from './Icon';
import { loadPortfolio, type PfData } from './Portfolio';
import { recommend, type RecGroup } from './recommend';
import { DEPARTMENTS } from './data';

/* التوصيات: بتتحسب في المتصفح بقواعد ثابتة من محتوى المنصة + بيانات الطالب اللي كتبها بنفسه.
   مفيش أي إرسال لخدمة خارجية، ومفيش أي محتوى من برّه المنصة. */

export function RecommendationsPage() {
    const session = useAuth();
    const u = session?.user;
    const [data, setData] = React.useState<PfData | null>(null);
    const [err, setErr] = React.useState('');

    React.useEffect(() => {
        if (!session) return;
        loadPortfolio().then(setData).catch((e) => setErr(e instanceof Error ? e.message : 'تعذر التحميل.'));
    }, [session]);

    const deptAr = DEPARTMENTS.find((d) => d.id === u?.department)?.ar || '';
    const out = React.useMemo(() => recommend({
        dept: u?.department || null,
        year: u?.year || null,
        interests: data?.profile.interests || [],
        goal: data?.profile.goal || null,
    }), [u?.department, u?.year, data]);

    return <section className="azu-section azu-flow">
        <div className="azu-kicker">RECOMMENDATIONS</div>
        <h1 className="azu-title">توصيات ليك</h1>
        <p className="azu-pf-lead" dir="rtl">
            توصيات بقواعد ثابتة، مبنية على قسمك {deptAr ? `(${deptAr})` : ''} وسنتك، وعلى الاهتمامات والهدف اللي إنت كتبتهم بنفسك.
            كل حاجة هنا موجودة فعلاً في المنصة، ومفيش أي محتوى من برّه ولا خدمة مدفوعة.
        </p>

        {err && <p className="azu-admin-err" role="alert" dir="rtl">{err}</p>}

        {!out.hasInputs && <p className="azu-admin-note" dir="rtl">
            التوصيات دلوقتي مبنية على قسمك وسنتك بس. لو ضفت اهتماماتك وهدفك في <Link to="/tools/portfolio">ملفك العلمي</Link> هتبقى أدق.
        </p>}

        {out.groups.map((g: RecGroup) => <div className="azu-rec-group" key={g.key} dir="rtl">
            <h2 className="azu-admin-h"><Icon name={g.icon} size={17} /> {g.ar}</h2>
            <div className="azu-rec-grid">
                {g.items.map((it) => <Link key={it.id} to={it.to} className="azu-rec-card">
                    <b>{it.title}</b>
                    <span>{it.why}</span>
                </Link>)}
            </div>
        </div>)}

        <p className="azu-admin-note" dir="rtl">
            القواعد: مطابقة تخصص قسمك، ثم كلمات اهتماماتك، ثم هدفك. تقدر تعدّل اهتماماتك في أي وقت من ملفك العلمي والتوصيات هتتغير معاها.
        </p>
    </section>;
}
