/* المحفوظات: كل نتيجة عدّ حفظها الطالب، مع تصدير تقرير معمل PDF لكل واحدة.
   القراءة من قاعدة البيانات بصلاحية صاحب الصف بس (سياسة RLS)، والحذف من الدالة. */
import React from 'react';
import { Link } from '@app/router';
import { Icon } from '../Icon';
import { Crumb } from '../ui';
import { useAuth } from '../auth';
import { pickLang } from '../labels';
import { humanErr } from '../errs';
import { FACULTIES, DEPARTMENTS, PROGRAMS, YEAR_NAMES } from '../data';
import { listHaemo, deleteHaemo, type HaemoRow } from './haemoStore';
import { HAEMO_MODES, haemoVolume } from './Haemo';
import { buildHaemoPdf, downloadBlob } from './haemoPdf';
import './haemo.css';

const MODE_LABEL: Record<string, { en: string; ar: string }> = {
    rbc: { en: 'Red cells', ar: 'كرات الدم الحمراء' },
    wbc: { en: 'White cells', ar: 'كرات الدم البيضاء' },
    plt: { en: 'Platelets', ar: 'الصفائح الدموية' },
};

const nf = (n: number, d = 0) => new Intl.NumberFormat('en-US', { maximumFractionDigits: d }).format(n);
const nf2 = (n: number) => new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(n);

/* التاريخ بأرقام لاتينية بترتيب ثابت (يوم/شهر/سنة - ساعة:دقيقة، ٢٤ ساعة). صيغة toLocaleString
   بتطلع مقلوبة أو مقطوعة جوه نص عربي RTL، فبنكتبها بإيدينا. */
const stamp = (iso: string) => {
    const d = new Date(iso);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} - ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export function HaemoSaved() {
    const L = (en: string, ar: string) => pickLang(en, ar);
    const session = useAuth();
    const [rows, setRows] = React.useState<HaemoRow[] | null>(null);
    const [err, setErr] = React.useState('');
    const [busy, setBusy] = React.useState(0);

    const load = React.useCallback(() => {
        if (!session) { setRows([]); return; }
        listHaemo().then((r) => setRows(Array.isArray(r) ? r : [])).catch((e) => { setErr(humanErr(e, L('Could not load your saved results.', 'مش قادر أحمّل النتائج المحفوظة.'))); setRows([]); });
    }, [session?.user.id]);
    React.useEffect(load, [load]);

    const report = async (r: HaemoRow) => {
        setBusy(r.id); setErr('');
        try {
            const spec = HAEMO_MODES[r.mode];
            const u = session?.user;
            const fac = FACULTIES.find((f) => f.id === u?.faculty);
            const dep = DEPARTMENTS.find((d) => d.id === u?.department) || PROGRAMS.find((p) => p.id === u?.department);
            const diff = r.result2 != null && r.result1 > 0
                ? Math.abs(r.result1 - r.result2) / ((r.result1 + r.result2) / 2) * 100
                : null;
            const blob = await buildHaemoPdf({
                mode: r.mode,
                modeLabel: MODE_LABEL[r.mode],
                region: spec.region === 'corners'
                    ? { en: '4 corner squares', ar: '٤ أركان' }
                    : { en: 'central square', ar: 'المربع الأوسط' },
                squares: spec.region === 'corners' ? '4 × 1 mm²' : String(r.squares),
                volumeUl: haemoVolume(r.mode, r.squares as 5 | 25 | 4),
                dilution: Number(r.dilution),
                cells1: r.cells1,
                result1: Number(r.result1),
                cells2: r.cells2,
                result2: r.result2 != null ? Number(r.result2) : null,
                resultFinal: Number(r.result_final),
                diffPct: diff,
                student: {
                    name: u?.fullName || '',
                    email: u?.email || '',
                    faculty: fac ? pickLang(fac.en, fac.ar) : '',
                    department: dep ? pickLang(dep.en, dep.ar) : '',
                    year: u?.year ? YEAR_NAMES[u.year] : '',
                },
                when: new Date(r.created_at),
                note: r.note,
            });
            downloadBlob(blob, `azu-haemo-${r.mode}-${r.id}.pdf`);
        } catch (e) {
            setErr(humanErr(e, L('The report could not be built. Try again.', 'التقرير مطلعش. جرّب تاني.')));
        } finally { setBusy(0); }
    };

    const remove = async (r: HaemoRow) => {
        setBusy(r.id); setErr('');
        try { await deleteHaemo(r.id); load(); }
        catch (e) { setErr(humanErr(e, L('Could not delete it. Try again.', 'مش قادر أمسحها. جرّب تاني.'))); }
        finally { setBusy(0); }
    };

    return <section className="azu-section azu-flow">
        <Crumb items={[
            { label: L('Tools', 'الأدوات'), to: '/tools' },
            { label: L('Blood cell count', 'عدّ خلايا الدم'), to: '/tools/blood-count' },
            { label: L('Saved results', 'النتائج المحفوظة') },
        ]} />
        <div className="azu-kicker">{L('HAEMATOLOGY', 'علم الدم')}</div>
        <h1 className="azu-title">{L('Saved counts', 'النتائج المحفوظة')}</h1>
        <p className="azu-pf-lead" dir="auto">
            {L('Every count you saved on your account, with a laboratory report you can download as a PDF.',
                'كل عدّ حفظته على حسابك، مع تقرير معمل تقدر تنزّله PDF.')}
        </p>

        {!session && <div className="azu-pl-card">
            <p>{L('Sign in to see the results saved on your account.', 'سجل دخولك عشان تشوف النتائج المحفوظة على حسابك.')}</p>
            <p><Link to="/signin" className="azu-btn azu-btn-primary">{L('Sign in', 'سجل الدخول')}</Link></p>
        </div>}

        {session && rows && rows.length === 0 && <p className="azu-admin-note" dir="auto">
            {L('Nothing saved yet. Count a slide and press “Save the result”.', 'مفيش حاجة محفوظة لسه. عُدّ شريحة ودوس «احفظ النتيجة».')}
        </p>}

        {session && rows && rows.length > 0 && <ul className="azu-haemo-saved">
            {rows.map((r) => <li key={r.id}>
                <div className="azu-haemo-saved-head">
                    <b>{L(MODE_LABEL[r.mode].en, MODE_LABEL[r.mode].ar)}</b>
                    <span className="azu-haemo-saved-date">{stamp(r.created_at)}</span>
                </div>
                <div className="azu-haemo-saved-body">
                    <span>{L('Squares', 'المربعات')}: <b>{nf(r.squares)}</b> · {nf2(haemoVolume(r.mode, r.squares as 5 | 25 | 4))} µL</span>
                    <span>{L('Dilution', 'التخفيف')}: <b>×{nf(Number(r.dilution))}</b></span>
                    <span>{L('Cells', 'الخلايا')}: <b>{nf(r.cells1)}{r.cells2 != null ? ` · ${nf(r.cells2)}` : ''}</b></span>
                    <span>{L('Result', 'النتيجة')}: <b>{nf(Number(r.result_final))} {L('cells/µL', 'خلية/ميكرولتر')}</b></span>
                </div>
                {r.note && <p className="azu-admin-note" dir="auto">{r.note}</p>}
                <div className="azu-haemo-saved-actions">
                    <button type="button" className="azu-btn azu-btn-primary" disabled={busy === r.id} onClick={() => { void report(r); }}>
                        <Icon name="download" size={15} /> {busy === r.id ? L('Building…', 'بيتبني…') : L('Lab report (PDF)', 'تقرير معمل (PDF)')}
                    </button>
                    <button type="button" className="azu-btn azu-btn-outline" disabled={busy === r.id} onClick={() => { void remove(r); }}>
                        {L('Delete', 'امسح')}
                    </button>
                </div>
            </li>)}
        </ul>}

        <p><Link to="/tools/blood-count" className="azu-btn azu-btn-outline">{L('Back to counting', 'ارجع للعدّ')}</Link></p>
        {err && <p className="azu-admin-err" role="alert" dir="auto">{err}</p>}
    </section>;
}
