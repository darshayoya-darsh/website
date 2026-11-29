import React from 'react';
import { Link } from '@app/router';
import { Icon } from './Icon';
import { useAuth, mfaStatus, mfaEnroll, mfaVerify } from './auth';
import { DEPARTMENTS, PROGRAMS, FACULTIES, YEAR_NAMES, TERM_NAMES } from './data';
import { BYLAW } from './bylaw';
import { ScheduleAdmin, BatchLinksAdmin } from './ScheduleTool';
import {
    Grant, FileRow, Scope, AdminRequest, FILE_KINDS, COURSE_BUTTONS, courseLabel, AccountRow,
    myGrants, addGrant, removeGrant, listFiles, listAccounts, canManage, canDelete,
    listRequests, requestAdd, requestRemove, approveRequest, rejectRequest, isRoot, setSuper,
    uploadCourseFile, deleteFile, fileUrl, validateUpload, fmtSize, listAgentFeedback, agentFeedbackCounts, AgentFeedbackRow, listAudit, AuditRow,
} from './admin';

/* لوحة المشرفين: رفع ملفات المقررات ضمن نطاق صلاحية المشرف، وإدارة المشرفين
   للسوبر أدمن. التحقق الحقيقي في قاعدة البيانات (RLS)؛ هذه الصفحة تعرض فقط. */

const facultyName = (id: string) => {
    const f = FACULTIES.find((x) => x.id === id);
    return f ? `${f.ar} — ${f.city}` : id;
};
const deptName = (id: string) => DEPARTMENTS.find((d) => d.id === id)?.ar || id;
const progName = (id: string) => PROGRAMS.find((p) => p.id === id)?.ar || id;
const trackName = (category: string, id: string) => category === 'special' ? progName(id) : deptName(id);
const trackKind = (category: string) => category === 'special' ? 'برنامج' : 'قسم';
const kindName = (id: string) => FILE_KINDS.find((k) => k.id === id)?.ar || (id === 'sched_lecture' ? 'جدول المحاضرات' : id === 'sched_exam' ? 'جدول الامتحانات' : id);
const scopeLabel = (g: Grant) => {
    const cat = g.category || 'basic';
    if (g.scope === 'faculty') return `كلية ${facultyName(g.faculty)}`;
    if (g.scope === 'track') return `${trackKind(cat)} ${trackName(cat, g.track || '')} — ${facultyName(g.faculty)}`;
    return `${trackKind(cat)} ${trackName(cat, g.track || '')}، ${YEAR_NAMES[g.year || 1]} — ${facultyName(g.faculty)}`;
};

function ConfirmDialog({ title, text, confirmLabel, busy, onConfirm, onCancel }: {
    title: string; text: string; confirmLabel: string; busy?: boolean; onConfirm: () => void; onCancel: () => void;
}) {
    return <div className="azu-modal-back" role="presentation" onClick={onCancel}>
        <div className="azu-modal" role="alertdialog" aria-modal="true" aria-label={title} dir="rtl" onClick={(e) => e.stopPropagation()}>
            <h3 className="azu-admin-h">{title}</h3>
            <p className="azu-admin-note">{text}</p>
            <div className="azu-modal-actions">
                <button type="button" className="azu-btn azu-btn-danger" onClick={onConfirm} disabled={busy}>{busy ? 'لحظات…' : confirmLabel}</button>
                <button type="button" className="azu-btn azu-btn-outline" onClick={onCancel} disabled={busy}>إلغاء</button>
            </div>
        </div>
    </div>;
}

const PERMS: { id: 'full' | 'upload_only'; ar: string }[] = [
    { id: 'full', ar: 'رفع وحذف ملفات نطاقه' },
    { id: 'upload_only', ar: 'رفع الملفات فقط' },
];

/* What each level can really do. Mirrors the database rules (can_manage, can_manage_full,
   request_grant_add); the saved values stay 'full' / 'upload_only', nothing new is granted. */
const LEVEL_INFO: Record<Scope, { title: string; sub: string; perms: Record<'full' | 'upload_only', { ar: string; desc: string }> }> = {
    faculty: {
        title: 'مشرف كلية', sub: 'كلية كاملة',
        perms: {
            full: { ar: 'كامل: محتوى + فريق', desc: 'يرفع ويعدّل ويحذف الملفات والجداول في الكلية كلها، ويقدّم طلبات إضافة أو إزالة مشرفي الأقسام والدفعات داخل كليته (تُنفَّذ بموافقة السوبر أدمن).' },
            upload_only: { ar: 'رفع وتعديل فقط', desc: 'يرفع ويعدّل ملفات وجداول الكلية. لا يحذف، ولا يدير مشرفين.' },
        },
    },
    track: {
        title: 'مشرف قسم', sub: 'قسم أو برنامج، كل السنوات',
        perms: {
            full: { ar: 'كامل: محتوى + دفعات القسم', desc: 'يرفع ويعدّل ويحذف الملفات والجداول في القسم (كل السنوات)، ويقدّم طلبات إضافة أو إزالة مشرفي دفعات قسمه (تُنفَّذ بموافقة السوبر أدمن).' },
            upload_only: { ar: 'رفع وتعديل فقط', desc: 'يرفع ويعدّل ملفات وجداول القسم. لا يحذف، ولا يدير مشرفين.' },
        },
    },
    cohort: {
        title: 'مشرف دفعة', sub: 'قسم + سنة واحدة',
        perms: {
            full: { ar: 'رفع وحذف الدفعة', desc: 'يرفع ويعدّل ويحذف ملفات وجداول دفعة واحدة فقط. لا يدير مشرفين.' },
            upload_only: { ar: 'رفع وتعديل فقط', desc: 'يرفع ويعدّل ملفات وجداول دفعة واحدة. لا يحذف، ولا يدير مشرفين.' },
        },
    },
};

function LevelPicker({ scopes, value, onChange }: { scopes: Scope[]; value: Scope; onChange: (s: Scope) => void }) {
    return <div className="azu-admin-levels" role="radiogroup" aria-label="مستوى المشرف">
        {scopes.map((sc) => <button key={sc} type="button" role="radio" aria-checked={value === sc}
            className={`azu-admin-level${value === sc ? ' is-on' : ''}`} onClick={() => onChange(sc)}>
            <strong>{LEVEL_INFO[sc].title}</strong><span>{LEVEL_INFO[sc].sub}</span>
        </button>)}
    </div>;
}

function PermsPicker({ scope, value, onChange }: { scope: Scope; value: 'full' | 'upload_only'; onChange: (p: 'full' | 'upload_only') => void }) {
    const info = LEVEL_INFO[scope].perms;
    return <div className="azu-admin-permbox">
        <Select value={value} label={`صلاحيات ${LEVEL_INFO[scope].title}`} onChange={(v) => onChange(v as 'full' | 'upload_only')}>
            {(['full', 'upload_only'] as const).map((p) => <option key={p} value={p}>{info[p].ar}</option>)}
        </Select>
        <p className="azu-admin-note">{info[value].desc}</p>
    </div>;
}
const permLabel = (p: string) => (p === 'upload_only' ? 'رفع الملفات فقط' : 'رفع وحذف');

function Select({ value, onChange, children, label }: {
    value: string; onChange: (v: string) => void; children: React.ReactNode; label: string;
}) {
    return <label className="azu-field">{label}
        <select className="azu-input" value={value} onChange={(e) => onChange(e.target.value)}>{children}</select>
    </label>;
}

function Uploader({ grants, isSuper, onUploaded }: { grants: Grant[]; isSuper: boolean; onUploaded: (f: FileRow) => void }) {
    const [faculty, setFaculty] = React.useState('');
    const [category, setCategory] = React.useState<'basic' | 'special'>('basic');
    const [department, setDepartment] = React.useState('');
    const [year, setYear] = React.useState('');
    const [course, setCourse] = React.useState('');
    const [kind, setKind] = React.useState('');
    const [title, setTitle] = React.useState('');
    const [file, setFile] = React.useState<File | null>(null);
    const [busy, setBusy] = React.useState(false);
    const [err, setErr] = React.useState('');
    const [ok, setOk] = React.useState('');
    const inputRef = React.useRef<HTMLInputElement>(null);

    const depts = DEPARTMENTS.filter((d) => !d.onlyFaculties || d.onlyFaculties.includes(faculty));
    const tracks = category === 'special' ? PROGRAMS : depts;
    const allowed = (f: string, d: string, y: number) => canManage(grants, isSuper, f, d, y);
    const years = [1, 2, 3, 4].filter((y) => !faculty || !department || allowed(faculty, department, y));

    /* Courses come from the bylaw for the chosen department and year, so the
       admin picks a course instead of typing it. Programs have no bylaw list. */
    const courseOpts = React.useMemo(() => {
        if (category !== 'basic' || !department || !year) return [] as { label: string; sub: string }[];
        const seen = new Set<string>(); const out: { label: string; sub: string }[] = [];
        const tr = (BYLAW[department]?.[Number(year)] ?? []).filter((t) => faculty === 'boys-cairo' || !t.cairoOnly);
        for (const t of tr) for (const term of [1, 2]) for (const c of (term === 1 ? t.t1 : t.t2)) {
            const label = courseLabel(c);
            if (seen.has(label)) continue;
            seen.add(label);
            out.push({ label, sub: `${TERM_NAMES[term]}${tr.length > 1 ? ` — ${t.track}` : ''}` });
        }
        return out;
    }, [category, department, year, faculty]);
    const [compress, setCompress] = React.useState(true);
    const [prog, setProg] = React.useState('');
    const pickList = category === 'basic' && courseOpts.length > 0;
    const ready = faculty && department && year && course.trim() && kind && file && !busy;

    const upload = async () => {
        if (!ready || !file) return;
        setErr(''); setOk('');
        const bad = validateUpload(file);
        if (bad) { setErr(bad); return; }
        setBusy(true);
        try {
            let toSend = file; let note = '';
            if (compress && /\.pdf$/i.test(file.name)) {
                setProg('جارٍ ضغط الـPDF…');
                const { compressPdf } = await import('./pdfCompress');
                const r = await compressPdf(file, (p) => setProg(`جارٍ ضغط الـPDF… ${Math.round(p * 100)}٪`));
                if (r.changed) { toSend = r.file; note = ` (اتضغط من ${fmtSize(r.before)} إلى ${fmtSize(r.after)})`; }
                else if (r.note) note = ` (${r.note})`;
                setProg('');
            }
            const row = await uploadCourseFile({
                faculty, category, department, year: Number(year),
                course_code: course.trim(), title: title.trim() || file.name, kind,
            }, toSend);
            setOk(`تم رفع «${row.title}» وأصبح متاحًا للطلاب.${note}`);
            setFile(null); setTitle(''); setCourse(''); setKind('');
            onUploaded(row);
        } catch (ex) {
            setErr(ex instanceof Error ? ex.message : 'تعذر رفع الملف. أعد المحاولة.');
        } finally { setBusy(false); setProg(''); }
    };
    const enter = (e: React.KeyboardEvent) => { if (e.key === 'Enter') upload(); };

    return <div className="azu-admin-card" dir="rtl">
        <h3 className="azu-admin-h">رفع ملف مقرر</h3>
        <div className="azu-admin-grid">
            <Select value={faculty} label="الكلية" onChange={(v) => { setFaculty(v); setDepartment(''); }}>
                <option value="">اختار الكلية…</option>
                {FACULTIES.map((f) => <option key={f.id} value={f.id}>{f.ar} — {f.city}</option>)}
            </Select>
            <Select value={category} label="النوع" onChange={(v) => { setCategory(v as 'basic' | 'special'); setDepartment(''); }}>
                <option value="basic">قسم أساسي</option>
                <option value="special">برنامج متميز</option>
            </Select>
            <Select value={department} label={category === 'special' ? 'البرنامج' : 'القسم'} onChange={(v) => { setDepartment(v); setCourse(''); }}>
                <option value="">{category === 'special' ? 'اختار البرنامج…' : 'اختار القسم…'}</option>
                {tracks.map((d) => <option key={d.id} value={d.id}>{d.ar}</option>)}
            </Select>
            <Select value={year} label="السنة" onChange={(v) => { setYear(v); setCourse(''); }}>
                <option value="">اختار السنة…</option>
                {years.map((y) => <option key={y} value={y}>{YEAR_NAMES[y]}</option>)}
            </Select>
        </div>
        {faculty && department && year && !allowed(faculty, department, Number(year)) &&
            <p className="azu-admin-err" role="alert">هذا الاختيار خارج نطاق صلاحيتك.</p>}
        {pickList
            ? <Select value={course} label="المقرر" onChange={setCourse}>
                <option value="">اختار المقرر…</option>
                {courseOpts.map((o) => <option key={o.label} value={o.label}>{o.label} ({o.sub})</option>)}
            </Select>
            : <label className="azu-field">{category === 'special' ? 'اسم المقرر (البرنامج المتميز)' : 'المقرر'}
                <input className="azu-input" value={course} onChange={(e) => setCourse(e.target.value)} onKeyDown={enter} placeholder={department && year ? 'اكتب اسم المقرر' : 'اختار القسم والسنة الأول'} />
            </label>}
        <div className="azu-field">يتحط في أنهي زرار جوه المقرر؟
            <div className="azu-filters">
                {COURSE_BUTTONS.map((b) => <button key={b.kind} type="button" className={`azu-filter${kind === b.kind ? ' is-on' : ''}`} onClick={() => setKind(b.kind)}>{b.ar}</button>)}
            </div>
        </div>
        <label className="azu-field">عنوان الملف (اختياري؛ يُستخدم اسم الملف تلقائيًا)
            <input className="azu-input" value={title} onChange={(e) => setTitle(e.target.value)} onKeyDown={enter} placeholder="مثال: امتحان منتصف العام ٢٠٢٥" />
        </label>
        <input ref={inputRef} type="file" hidden accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.jpg,.jpeg,.png,.webp"
            onChange={(e) => { const f = e.target.files?.[0] || null; e.target.value = ''; setFile(f); setErr(f ? validateUpload(f) : ''); }} />
        <div className="azu-admin-filepick">
            <button type="button" className="azu-btn azu-btn-outline" onClick={() => inputRef.current?.click()}>
                <Icon name="upload" size={15} /> {file ? 'تغيير الملف' : 'اختيار الملف'}
            </button>
            {file && <span className="azu-admin-filename">{file.name} ({fmtSize(file.size)})</span>}
        </div>
        <p className="azu-admin-note">PDF أو ملفات Office أو صور. يظهر الملف للطلاب فور رفعه.</p>
        {file && /\.pdf$/i.test(file.name) && <label className="azu-field azu-admin-check">
            <span><input type="checkbox" checked={compress} onChange={(e) => setCompress(e.target.checked)} /> ضغط الـPDF قبل الرفع (موصى به)</span>
            <small>بيصغّر الصور الكبيرة جوه الملف بس (أقصى 1600 بكسل وجودة JPEG 72٪)، والنص والخطوط بيفضلوا زي ما هم. لو الضغط ما وفّرش 5٪ أو فشل بيترفع الملف الأصلي. الأصل ما بيتحفظش على الموقع لو اتضغط، فاحتفظ بنسخته عندك.</small>
        </label>}
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        {ok && <p className="azu-admin-ok" role="status">{ok}</p>}
        <button type="button" className="azu-btn azu-btn-primary" disabled={!ready} onClick={upload}>
            <Icon name="upload" size={15} /> {busy ? (prog || 'جارٍ الرفع…') : 'رفع الملف'}
        </button>
    </div>;
}

function FilesList({ grants, isSuper, files, setFiles }: {
    grants: Grant[]; isSuper: boolean; files: FileRow[]; setFiles: (f: FileRow[]) => void;
}) {
    const [confirmId, setConfirmId] = React.useState(0);
    const [busyId, setBusyId] = React.useState(0);
    const [err, setErr] = React.useState('');
    const mine = files.filter((f) => canManage(grants, isSuper, f.faculty, f.department, f.year));

    const open = async (id: number) => {
        setErr('');
        try { window.open(await fileUrl(id), '_blank'); }
        catch (ex) { setErr(ex instanceof Error ? ex.message : 'تعذر فتح الملف.'); }
    };
    const remove = async (id: number) => {
        setBusyId(id); setErr('');
        try {
            await deleteFile(id);
            setFiles(files.filter((f) => f.id !== id));
        } catch (ex) { setErr(ex instanceof Error ? ex.message : 'تعذر حذف الملف.'); }
        finally { setBusyId(0); setConfirmId(0); }
    };

    return <div className="azu-admin-card" dir="rtl">
        <h3 className="azu-admin-h">الملفات ضمن نطاقك ({mine.length})</h3>
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        {mine.length === 0 && <p className="azu-admin-note">لا توجد ملفات بعد.</p>}
        {mine.map((f) => <div key={f.id} className="azu-admin-row">
            <div className="azu-admin-row-main">
                <span className="azu-admin-row-title">{f.title}</span>
                <span className="azu-admin-row-meta">
                    {kindName(f.kind)} · {f.course_code} · {trackName(f.category || 'basic', f.department)} · {YEAR_NAMES[f.year]} · {facultyName(f.faculty)} · {fmtSize(f.size_bytes)}
                </span>
            </div>
            <div className="azu-admin-row-actions">
                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => open(f.id)} disabled={busyId === f.id}>فتح</button>
                {canDelete(grants, isSuper, f.faculty, f.department, f.year) &&
                    <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setConfirmId(f.id)}>حذف</button>}
            </div>
        </div>)}
        {confirmId !== 0 && <ConfirmDialog title="حذف الملف" text={`سيُحذف «${files.find((x) => x.id === confirmId)?.title || ''}» نهائيًا ولن يظهر للطلاب. لا يمكن التراجع.`}
            confirmLabel="تأكيد الحذف" busy={busyId === confirmId} onConfirm={() => remove(confirmId)} onCancel={() => setConfirmId(0)} />}
    </div>;
}

function GrantsManager({ grants, reload }: { grants: Grant[]; reload: () => Promise<void> }) {
    const [email, setEmail] = React.useState('');
    const [scope, setScope] = React.useState<Scope>('cohort');
    const [faculty, setFaculty] = React.useState('boys-cairo');
    const [category, setCategory] = React.useState<'basic' | 'special'>('basic');
    const [department, setDepartment] = React.useState('');
    const [year, setYear] = React.useState('');
    const [perms, setPerms] = React.useState<'full' | 'upload_only'>('full');
    const [rmId, setRmId] = React.useState(0);
    const [busy, setBusy] = React.useState(false);
    const [err, setErr] = React.useState('');
    const [ok, setOk] = React.useState('');

    const depts = DEPARTMENTS.filter((d) => !d.onlyFaculties || d.onlyFaculties.includes(faculty));
    const tracks = category === 'special' ? PROGRAMS : depts;
    const ready = email.includes('@') && faculty && (scope === 'faculty' || (department && (scope === 'track' || year)));

    const add = async () => {
        if (!ready || busy) return;
        setBusy(true); setErr(''); setOk('');
        try {
            await addGrant({
                email: email.trim().toLowerCase(), scope, faculty, category, perms,
                track: scope === 'faculty' ? null : department,
                year: scope === 'cohort' ? Number(year) : null,
            });
            setOk(`أُضيف ${email.trim()} مشرفًا.`);
            setEmail('');
            await reload();
        } catch (ex) { setErr(ex instanceof Error ? ex.message : 'تعذرت الإضافة. أعد المحاولة.'); }
        finally { setBusy(false); }
    };
    const remove = async (id: number) => {
        setErr('');
        try { await removeGrant(id); await reload(); }
        catch { setErr('تعذر الحذف. أعد المحاولة.'); }
        finally { setRmId(0); }
    };
    const enter = (e: React.KeyboardEvent) => { if (e.key === 'Enter') add(); };

    return <div className="azu-admin-card" dir="rtl">
        <h3 className="azu-admin-h">إدارة المشرفين</h3>
        <p className="azu-admin-note">عيّن مشرفًا ببريده الإلكتروني، حتى لو لم يسجّل حسابه بعد؛ تُطبَّق صلاحيته عند أول تسجيل دخول.</p>
        <label className="azu-field">البريد الإلكتروني للطالب
            <input className="azu-input" type="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} onKeyDown={enter} placeholder="student@example.com" />
        </label>
        <LevelPicker scopes={['faculty', 'track', 'cohort']} value={scope} onChange={setScope} />
        <div className="azu-admin-grid">
            <Select value={faculty} label="الكلية" onChange={(v) => { setFaculty(v); setDepartment(''); }}>
                {FACULTIES.map((f) => <option key={f.id} value={f.id}>{f.ar} — {f.city}</option>)}
            </Select>
            {scope !== 'faculty' && <Select value={category} label="النوع" onChange={(v) => { setCategory(v as 'basic' | 'special'); setDepartment(''); }}>
                <option value="basic">قسم أساسي</option>
                <option value="special">برنامج متميز</option>
            </Select>}
            {scope !== 'faculty' && <Select value={department} label={category === 'special' ? 'البرنامج' : 'القسم'} onChange={setDepartment}>
                <option value="">{category === 'special' ? 'اختار البرنامج…' : 'اختار القسم…'}</option>
                {tracks.map((d) => <option key={d.id} value={d.id}>{d.ar}</option>)}
            </Select>}
            {scope === 'cohort' && <Select value={year} label="السنة" onChange={setYear}>
                <option value="">اختار السنة…</option>
                {[1, 2, 3, 4].map((y) => <option key={y} value={y}>{YEAR_NAMES[y]}</option>)}
            </Select>}
        </div>
        <PermsPicker scope={scope} value={perms} onChange={setPerms} />
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        {ok && <p className="azu-admin-ok" role="status">{ok}</p>}
        <button type="button" className="azu-btn azu-btn-primary" disabled={!ready || busy} onClick={add}>
            <Icon name="user" size={15} /> {busy ? 'جارٍ الإضافة…' : 'إضافة المشرف'}
        </button>
        <div className="azu-admin-grants">
            {grants.map((g) => <div key={g.id} className="azu-admin-row">
                <div className="azu-admin-row-main">
                    <span className="azu-admin-row-title" dir="ltr">{g.email}</span>
                    <span className="azu-admin-row-meta">{scopeLabel(g)} · {permLabel(g.perms)}</span>
                </div>
                <div className="azu-admin-row-actions">
                    <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setRmId(g.id)}>إزالة</button>
                </div>
            </div>)}
            {grants.length === 0 && <p className="azu-admin-note">لا يوجد مشرفون معيّنون بعد.</p>}
        </div>
        {rmId !== 0 && <ConfirmDialog title="إزالة مشرف" text={`ستُسحب كل صلاحيات ${grants.find((x) => x.id === rmId)?.email || ''} فورًا.`}
            confirmLabel="تأكيد الإزالة" onConfirm={() => remove(rmId)} onCancel={() => setRmId(0)} />}
    </div>;
}

/* مشرف الكلية: لا يعدّل الصلاحيات مباشرة. يرسل طلب إضافة أو إزالة داخل كليته
   فقط، ولا يُطبَّق إلا بعد موافقة السوبر أدمن. */
function FacultyAdminsPanel({ grants, facultyIds, requests, reloadAll, dept }: {
    grants: Grant[]; facultyIds: string[]; requests: AdminRequest[]; reloadAll: () => Promise<void>; dept?: Grant;
}) {
    const [email, setEmail] = React.useState('');
    const [faculty, setFaculty] = React.useState(dept ? dept.faculty : facultyIds[0] || '');
    const [scope, setScope] = React.useState<Scope>('cohort');
    const [category, setCategory] = React.useState<'basic' | 'special'>(dept ? dept.category : 'basic');
    const [department, setDepartment] = React.useState(dept ? dept.track || '' : '');
    const [year, setYear] = React.useState('');
    const [perms, setPerms] = React.useState<'full' | 'upload_only'>('full');
    const [rmId, setRmId] = React.useState(0);
    const [busy, setBusy] = React.useState(false);
    const [err, setErr] = React.useState('');
    const [ok, setOk] = React.useState('');

    const depts = DEPARTMENTS.filter((d) => !d.onlyFaculties || d.onlyFaculties.includes(faculty));
    const tracks = category === 'special' ? PROGRAMS : depts;
    const ready = email.includes('@') && faculty && department && (scope === 'track' || year);
    const mine = dept
        ? grants.filter((g) => g.scope === 'cohort' && g.faculty === dept.faculty && g.category === dept.category && g.track === dept.track)
        : grants.filter((g) => facultyIds.includes(g.faculty) && g.scope !== 'faculty');
    const pendingRemove = new Set(requests.filter((r) => r.status === 'pending' && r.action === 'remove').map((r) => r.target_email + r.track + r.year));

    const send = async () => {
        if (!ready || busy) return;
        setBusy(true); setErr(''); setOk('');
        try {
            await requestAdd({ email: email.trim().toLowerCase(), scope, faculty, category, perms, track: department, year: scope === 'cohort' ? Number(year) : null });
            setOk('أُرسل الطلب للسوبر أدمن. لن يُطبَّق إلا بعد موافقته.');
            setEmail(''); await reloadAll();
        } catch (ex) { setErr(ex instanceof Error ? ex.message : 'تعذر إرسال الطلب.'); }
        finally { setBusy(false); }
    };
    const askRemove = async (id: number) => {
        setErr(''); setOk('');
        try { await requestRemove(id); setOk('أُرسل طلب الإزالة للسوبر أدمن.'); await reloadAll(); }
        catch (ex) { setErr(ex instanceof Error ? ex.message : 'تعذر إرسال الطلب.'); }
        finally { setRmId(0); }
    };

    return <div className="azu-admin-card" dir="rtl">
        <h3 className="azu-admin-h">{dept ? `مشرفو دفعات ${trackName(dept.category, dept.track || '')}` : 'مشرفو كليتك'}</h3>
        <p className="azu-admin-note">أي إضافة أو إزالة تُرسل للسوبر أدمن وتُطبَّق بعد موافقته فقط.</p>
        <label className="azu-field">البريد الإلكتروني للمشرف الجديد
            <input className="azu-input" type="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="student@example.com" />
        </label>
        {!dept && <LevelPicker scopes={['track', 'cohort']} value={scope} onChange={setScope} />}
        <div className="azu-admin-grid">
            {!dept && facultyIds.length > 1 && <Select value={faculty} label="الكلية" onChange={(v) => { setFaculty(v); setDepartment(''); }}>
                {facultyIds.map((f) => <option key={f} value={f}>{facultyName(f)}</option>)}
            </Select>}
            {!dept && <Select value={category} label="النوع" onChange={(v) => { setCategory(v as 'basic' | 'special'); setDepartment(''); }}>
                <option value="basic">قسم أساسي</option>
                <option value="special">برنامج متميز</option>
            </Select>}
            {!dept && <Select value={department} label={category === 'special' ? 'البرنامج' : 'القسم'} onChange={setDepartment}>
                <option value="">اختار…</option>
                {tracks.map((d) => <option key={d.id} value={d.id}>{d.ar}</option>)}
            </Select>}
            {scope === 'cohort' && <Select value={year} label="السنة" onChange={setYear}>
                <option value="">اختار السنة…</option>
                {[1, 2, 3, 4].map((y) => <option key={y} value={y}>{YEAR_NAMES[y]}</option>)}
            </Select>}
        </div>
        <PermsPicker scope={scope} value={perms} onChange={setPerms} />
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        {ok && <p className="azu-admin-ok" role="status">{ok}</p>}
        <button type="button" className="azu-btn azu-btn-primary" disabled={!ready || busy} onClick={send}>
            <Icon name="user" size={15} /> {busy ? 'جارٍ الإرسال…' : 'إرسال طلب إضافة'}
        </button>
        <div className="azu-admin-grants">
            {mine.map((g) => <div key={g.id} className="azu-admin-row">
                <div className="azu-admin-row-main">
                    <span className="azu-admin-row-title" dir="ltr">{g.email}</span>
                    <span className="azu-admin-row-meta">{scopeLabel(g)} · {permLabel(g.perms)}</span>
                </div>
                <div className="azu-admin-row-actions">
                    {pendingRemove.has(g.email + g.track + g.year)
                        ? <span className="azu-tag">بانتظار الموافقة</span>
                        : <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setRmId(g.id)}>طلب إزالة</button>}
                </div>
            </div>)}
            {mine.length === 0 && <p className="azu-admin-note">لا يوجد مشرفون آخرون في كليتك.</p>}
        </div>
        {rmId !== 0 && <ConfirmDialog title="طلب إزالة مشرف" text={`سيُرسل طلب إزالة ${grants.find((x) => x.id === rmId)?.email || ''} للسوبر أدمن، ولا يُنفَّذ إلا بموافقته.`}
            confirmLabel="إرسال الطلب" onConfirm={() => askRemove(rmId)} onCancel={() => setRmId(0)} />}
    </div>;
}


type Tier = 'super' | 'faculty' | 'dept' | 'cohort';
const TIER_AR: Record<Tier, string> = { super: 'السوبر أدمن', faculty: 'مشرفو الكليات', dept: 'مشرفو الأقسام', cohort: 'مشرفو الدفعات' };
const AUDIT_AR: Record<string, string> = {
    'files.insert': 'رفع ملف', 'files.update': 'تعديل ملف', 'files.delete': 'حذف ملف',
    'admin_grants.insert': 'إضافة مشرف', 'admin_grants.update': 'تعديل صلاحية مشرف', 'admin_grants.delete': 'إزالة مشرف',
    'admin_requests.insert': 'إرسال طلب', 'admin_requests.update': 'قرار على طلب', 'profiles.role_change': 'تغيير سوبر أدمن',
    'schedules.insert': 'إضافة في الجدول', 'schedules.update': 'تعديل الجدول', 'schedules.delete': 'حذف من الجدول',
};
const auditAr = (a: string) => AUDIT_AR[a] || a;
const fmtWhen = (iso: string) => { try { return new Date(iso).toLocaleString('ar-EG', { dateStyle: 'medium', timeStyle: 'short' }); } catch { return ''; } };
const lastText = (m: Map<string, AuditRow> | null | undefined, email: string) => {
    if (!m) return 'آخر نشاط: لحظات…';
    const r = m.get(email.toLowerCase());
    return r ? `آخر نشاط: ${auditAr(r.action)} · ${fmtWhen(r.ts)}` : 'آخر نشاط: لا يوجد نشاط مسجل بعد';
};
const TIER_SCOPE: Record<Exclude<Tier, 'super'>, Scope> = { faculty: 'faculty', dept: 'track', cohort: 'cohort' };

/* One list per tier. Super admin acts directly; faculty and department admins
   send requests that the super admin approves. The database enforces the rules. */
function TierList({ tier, grants, requests, isSuper, isFacultyAdmin, reloadAll, q = '', last }: {
    tier: Tier; grants: Grant[]; requests: AdminRequest[]; isSuper: boolean; isFacultyAdmin: boolean; reloadAll: () => Promise<void>; q?: string; last?: Map<string, AuditRow> | null;
}) {
    const me = useAuth()?.user.email;
    const [accounts, setAccounts] = React.useState<AccountRow[] | null>(null);
    const [root, setRoot] = React.useState(false);
    const [ask, setAsk] = React.useState<{ kind: 'remove' | 'promote'; g?: Grant; email?: string } | null>(null);
    const [busy, setBusy] = React.useState(false);
    const [err, setErr] = React.useState('');
    const [ok, setOk] = React.useState('');

    React.useEffect(() => {
        if (tier !== 'super') return;
        listAccounts().then(setAccounts).catch(() => setAccounts([]));
        isRoot().then(setRoot);
    }, [tier]);

    const direct = isSuper;
    const needle = q.trim().toLowerCase();
    const rows = tier === 'super' ? [] : grants.filter((g) => g.scope === TIER_SCOPE[tier] && (!needle || g.email.toLowerCase().includes(needle)));
    const supers = (accounts || []).filter((a) => a.role === 'admin' && (!needle || (a.email || '').toLowerCase().includes(needle) || (a.full_name || '').toLowerCase().includes(needle)));
    const pending = new Set(requests.filter((r) => r.status === 'pending' && r.action === 'remove').map((r) => r.target_email + r.scope + r.track + r.year));
    /* Who may act on a row of this tier. */
    const canAct = tier === 'super' ? root : direct || (tier === 'dept' && isFacultyAdmin) || (tier === 'cohort');
    const nextTier = tier === 'cohort' ? 'dept' : tier === 'dept' ? 'faculty' : 'super';
    const canPromote = tier === 'super' ? false
        : tier === 'faculty' ? root
        : tier === 'dept' ? direct
        : (direct || isFacultyAdmin);

    const run = async () => {
        if (!ask) return;
        setBusy(true); setErr(''); setOk('');
        try {
            const g = ask.g;
            if (ask.kind === 'remove') {
                if (tier === 'super') { await setSuper(ask.email || '', false); setAccounts(await listAccounts()); setOk('أُزيلت صلاحية السوبر أدمن.'); }
                else if (g && direct) { await removeGrant(g.id); setOk('أُزيل المشرف.'); }
                else if (g) { await requestRemove(g.id); setOk('أُرسل طلب الإزالة للسوبر أدمن، ولا يُنفَّذ إلا بموافقته.'); }
            } else if (g) {
                if (tier === 'faculty') { await setSuper(g.email, true); setOk('تمت الترقية إلى سوبر أدمن.'); }
                else {
                    const up = { email: g.email, scope: (tier === 'cohort' ? 'track' : 'faculty') as Scope, faculty: g.faculty, category: g.category, track: tier === 'cohort' ? g.track : null, year: null, perms: 'full' as const };
                    if (direct) { await addGrant(up); await removeGrant(g.id); setOk('تمت الترقية.'); }
                    else { await requestAdd(up); await requestRemove(g.id); setOk('أُرسل طلبان للسوبر أدمن: إضافة المستوى الأعلى وإزالة القديم. يُنفَّذان بعد موافقته.'); }
                }
            }
            await reloadAll();
        } catch (ex) { setErr(ex instanceof Error ? ex.message : 'تعذر التنفيذ.'); }
        finally { setBusy(false); setAsk(null); }
    };

    return <div className="azu-admin-card" dir="rtl">
        <h3 className="azu-admin-h">{TIER_AR[tier]}{tier === 'super' ? (accounts ? ` (${supers.length})` : '') : ` (${rows.length})`}</h3>
        {tier !== 'super' && !direct && <p className="azu-admin-note">أي إزالة أو ترقية تُرسل للسوبر أدمن وتُطبَّق بعد موافقته.</p>}
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        {ok && <p className="azu-admin-ok" role="status">{ok}</p>}
        <div className="azu-admin-grants">
            {tier === 'super' && supers.map((a) => <div key={a.id} className="azu-admin-row">
                <div className="azu-admin-row-main">
                    <span className="azu-admin-row-title">{a.full_name || 'بدون اسم'}</span>
                    <span className="azu-admin-row-meta" dir="ltr">{a.email}</span>
                    {last !== undefined && <span className="azu-admin-row-meta">{lastText(last, a.email)}</span>}
                </div>
                {root && a.email !== me && <div className="azu-admin-row-actions">
                    <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setAsk({ kind: 'remove', email: a.email })}>إزالة</button>
                </div>}
            </div>)}
            {tier === 'super' && accounts && supers.length === 0 && <p className="azu-admin-note">لا يوجد.</p>}
            {rows.map((g) => <div key={g.id} className="azu-admin-row">
                <div className="azu-admin-row-main">
                    <span className="azu-admin-row-title" dir="ltr">{g.email}</span>
                    <span className="azu-admin-row-meta">{scopeLabel(g)} · {permLabel(g.perms)}</span>
                    {last !== undefined && <span className="azu-admin-row-meta">{lastText(last, g.email)}</span>}
                </div>
                <div className="azu-admin-row-actions">
                    {pending.has(g.email + g.scope + g.track + g.year) ? <span className="azu-tag">بانتظار الموافقة</span> : canAct && <>
                        {canPromote && <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setAsk({ kind: 'promote', g })}>ترقية إلى {nextTier === 'super' ? 'سوبر أدمن' : nextTier === 'faculty' ? 'مشرف كلية' : 'مشرف قسم'}</button>}
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setAsk({ kind: 'remove', g })}>{direct ? 'إزالة' : 'طلب إزالة'}</button>
                    </>}
                </div>
            </div>)}
            {tier !== 'super' && rows.length === 0 && <p className="azu-admin-note">لا يوجد مشرفون في هذه القائمة.</p>}
        </div>
        {ask && <ConfirmDialog busy={busy}
            title={ask.kind === 'remove' ? 'إزالة مشرف' : 'ترقية مشرف'}
            text={`${ask.kind === 'remove' ? 'إزالة' : 'ترقية'} ${ask.g?.email || ask.email || ''}${tier !== 'super' && !direct ? '. سيُرسل الطلب للسوبر أدمن ولا يُنفَّذ إلا بموافقته.' : '؟'}`}
            confirmLabel="تأكيد" onConfirm={run} onCancel={() => setAsk(null)} />}
    </div>;
}

const reqText = (r: AdminRequest) => `${r.action === 'add' ? 'إضافة' : 'إزالة'} ${r.target_email} — ${scopeLabel({ id: 0, email: r.target_email, scope: r.scope || 'cohort', faculty: r.faculty, category: r.category, track: r.track, year: r.year, perms: r.perms })} · ${permLabel(r.perms)}`;
const STATUS_AR = { pending: 'بانتظار الموافقة', approved: 'تمت الموافقة', rejected: 'مرفوض' };

type ReqKind = 'add-faculty' | 'add-track' | 'add-cohort' | 'remove';
const reqKind = (r: AdminRequest): ReqKind => r.action === 'remove' ? 'remove' : r.scope === 'faculty' ? 'add-faculty' : r.scope === 'track' ? 'add-track' : 'add-cohort';
const KIND_AR: Record<ReqKind, string> = { 'add-faculty': 'إضافة مشرف كلية', 'add-track': 'إضافة مشرف قسم', 'add-cohort': 'إضافة مشرف دفعة', remove: 'إزالة مشرف' };

/* الموافقات: السوبر أدمن يوافق أو يرفض بعد تأكيد، مقسومة حسب نوع الطلب. مشرف الكلية يرى حالة طلباته.
   نفس الدوال (approve_request / reject_request)؛ التقسيم عرض فقط. */
function RequestsPanel({ requests, isSuper, reloadAll }: { requests: AdminRequest[]; isSuper: boolean; reloadAll: () => Promise<void> }) {
    const [dlg, setDlg] = React.useState<{ id: number; act: 'approve' | 'reject' } | null>(null);
    const [busy, setBusy] = React.useState(false);
    const [err, setErr] = React.useState('');
    const [kind, setKind] = React.useState<ReqKind | 'all'>('all');
    const [hist, setHist] = React.useState(false);
    const [who, setWho] = React.useState<Map<string, string>>(new Map());
    React.useEffect(() => {
        if (!isSuper) return;
        listAccounts().then((a) => setWho(new Map(a.map((x) => [x.id, x.full_name ? `${x.full_name} (${x.email})` : x.email])))).catch(() => {});
    }, [isSuper]);
    const decide = async () => {
        if (!dlg) return;
        setBusy(true); setErr('');
        try { await (dlg.act === 'approve' ? approveRequest(dlg.id) : rejectRequest(dlg.id)); await reloadAll(); setDlg(null); }
        catch (ex) { setErr(ex instanceof Error ? ex.message : 'تعذر تنفيذ القرار.'); setDlg(null); }
        finally { setBusy(false); }
    };
    const target = dlg ? requests.find((r) => r.id === dlg.id) : undefined;
    const open = requests.filter((r) => r.status === 'pending');
    const kinds = (Object.keys(KIND_AR) as ReqKind[]).filter((k) => requests.some((r) => reqKind(r) === k) || k !== 'add-faculty');
    const inView = requests.filter((r) => (hist ? r.status !== 'pending' : r.status === 'pending') && (kind === 'all' || reqKind(r) === kind));
    const countOpen = (k: ReqKind | 'all') => open.filter((r) => k === 'all' || reqKind(r) === k).length;
    return <div className="azu-admin-card" dir="rtl">
        <h3 className="azu-admin-h">{isSuper ? 'الموافقات' : 'حالة طلباتك'}</h3>
        <div className="azu-admin-chips" role="tablist" aria-label="حالة الطلبات">
            <button type="button" className={`azu-admin-chip${!hist ? ' is-on' : ''}`} onClick={() => setHist(false)}>بانتظار القرار ({open.length})</button>
            <button type="button" className={`azu-admin-chip${hist ? ' is-on' : ''}`} onClick={() => setHist(true)}>السجل ({requests.length - open.length})</button>
        </div>
        <div className="azu-admin-chips" role="tablist" aria-label="نوع الطلب">
            <button type="button" className={`azu-admin-chip${kind === 'all' ? ' is-on' : ''}`} onClick={() => setKind('all')}>الكل{!hist ? ` (${countOpen('all')})` : ''}</button>
            {kinds.map((k) => <button key={k} type="button" className={`azu-admin-chip${kind === k ? ' is-on' : ''}`} onClick={() => setKind(k)}>{KIND_AR[k]}{!hist ? ` (${countOpen(k)})` : ''}</button>)}
        </div>
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        {inView.length === 0 && <p className="azu-admin-note">{hist ? 'لا يوجد سجل في هذا النوع.' : 'لا توجد طلبات بانتظار القرار في هذا النوع.'}</p>}
        {inView.map((r) => <div key={r.id} className="azu-admin-row">
            <div className="azu-admin-row-main">
                <span className="azu-admin-row-title"><span className="azu-tag">{KIND_AR[reqKind(r)]}</span> <bdi dir="ltr">{r.target_email}</bdi></span>
                <span className="azu-admin-row-meta">{scopeLabel({ id: 0, email: r.target_email, scope: r.scope || 'cohort', faculty: r.faculty, category: r.category, track: r.track, year: r.year, perms: r.perms })} · {permLabel(r.perms)}</span>
                <span className="azu-admin-row-meta">{isSuper && who.get(r.requested_by) ? `الطالب: ${who.get(r.requested_by)} · ` : ''}{fmtWhen(r.created_at)} · {STATUS_AR[r.status]}</span>
            </div>
            {isSuper && r.status === 'pending' && <div className="azu-admin-row-actions">
                <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" onClick={() => setDlg({ id: r.id, act: 'approve' })}>موافقة</button>
                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setDlg({ id: r.id, act: 'reject' })}>رفض</button>
            </div>}
        </div>)}
        {dlg && target && <ConfirmDialog
            title={dlg.act === 'approve' ? 'الموافقة على الطلب' : 'رفض الطلب'}
            text={dlg.act === 'approve' ? `سيُطبَّق فورًا: ${reqText(target)}` : `لن يتغير شيء. الطلب: ${reqText(target)}`}
            confirmLabel={dlg.act === 'approve' ? 'تأكيد الموافقة' : 'تأكيد الرفض'} busy={busy} onConfirm={decide} onCancel={() => setDlg(null)} />}
    </div>;
}

/* الفريق: كل مستويات المشرفين في تبويب واحد مع فلتر مستوى وبحث بالإيميل. */
function TeamPanel({ tiers, grants, requests, isSuper, isFacultyAdmin, reloadAll }: {
    tiers: Tier[]; grants: Grant[]; requests: AdminRequest[]; isSuper: boolean; isFacultyAdmin: boolean; reloadAll: () => Promise<void>;
}) {
    const [tier, setTier] = React.useState<Tier>(tiers[0]);
    const [q, setQ] = React.useState('');
    const [last, setLast] = React.useState<Map<string, AuditRow> | null>(null);
    React.useEffect(() => {
        if (!isSuper) return;
        listAudit(500).then((rows) => {
            const m = new Map<string, AuditRow>();
            for (const r of rows) { const k = (r.actor_email || '').toLowerCase(); if (k && !m.has(k)) m.set(k, r); }
            setLast(m);
        }).catch(() => setLast(new Map()));
    }, [isSuper]);
    const count = (t: Tier) => t === 'super' ? null : grants.filter((g) => g.scope === TIER_SCOPE[t]).length;
    return <div className="azu-flow">
        <div className="azu-admin-card" dir="rtl">
            <h3 className="azu-admin-h">الفريق</h3>
            <div className="azu-admin-chips" role="tablist" aria-label="مستوى المشرف">
                {tiers.map((t) => <button key={t} type="button" className={`azu-admin-chip${tier === t ? ' is-on' : ''}`} onClick={() => setTier(t)}>{TIER_AR[t]}{count(t) !== null ? ` (${count(t)})` : ''}</button>)}
            </div>
            <input className="azu-input" type="search" dir="rtl" placeholder="ابحث بالبريد الإلكتروني…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <TierList key={tier} tier={tier} grants={grants} requests={requests} isSuper={isSuper} isFacultyAdmin={isFacultyAdmin} reloadAll={reloadAll} q={q} last={isSuper ? last : undefined} />
    </div>;
}

/* سجل النشاط (S4): للسوبر أدمن فقط. */
function AuditPanel() {
    const [rows, setRows] = React.useState<AuditRow[] | null>(null);
    const [err, setErr] = React.useState('');
    const [f, setF] = React.useState<'all' | 'files' | 'team' | 'sched'>('all');
    React.useEffect(() => { listAudit(300).then(setRows).catch(() => setErr('تعذر تحميل السجل.')); }, []);
    const grp = (a: string) => a.startsWith('files') ? 'files' : a.startsWith('schedules') ? 'sched' : 'team';
    const shown = (rows || []).filter((r) => f === 'all' || grp(r.action) === f);
    const det = (r: AuditRow) => {
        const d = r.detail as Record<string, any>;
        if (r.action.startsWith('files')) return `${d.title || ''} · ${d.course || ''} · ${d.dept || ''} سنة ${d.year ?? ''}`;
        if (r.action.startsWith('admin_grants')) return `${d.email || ''} · ${d.scope || ''} · ${d.perms || ''}`;
        if (r.action.startsWith('admin_requests')) return `${d.action || ''} ${d.target || ''} · ${d.status || ''}`;
        if (r.action === 'profiles.role_change') return `${d.email || ''} : ${d.from || ''} إلى ${d.to || ''}`;
        return '';
    };
    return <div className="azu-admin-card" dir="rtl">
        <h3 className="azu-admin-h">سجل النشاط</h3>
        <p className="azu-admin-note">آخر 300 عملية للمشرفين (رفع، تعديل، حذف، إضافة وإزالة مشرفين، قرارات الطلبات). التسجيل بدأ من تاريخ تفعيل الميزة ولا يشمل ما قبله.</p>
        <div className="azu-admin-chips">
            {([['all', 'الكل'], ['files', 'الملفات'], ['team', 'الفريق والطلبات'], ['sched', 'الجداول']] as const).map(([k, ar]) =>
                <button key={k} type="button" className={`azu-admin-chip${f === k ? ' is-on' : ''}`} onClick={() => setF(k)}>{ar}</button>)}
        </div>
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        {!rows && !err && <p className="azu-admin-note">لحظات…</p>}
        {rows && shown.length === 0 && <p className="azu-admin-note">لا يوجد نشاط مسجل بعد.</p>}
        {shown.map((r) => <div key={r.id} className="azu-admin-row">
            <div className="azu-admin-row-main">
                <span className="azu-admin-row-title">{auditAr(r.action)}</span>
                <span className="azu-admin-row-meta">{det(r)}</span>
                <span className="azu-admin-row-meta"><bdi dir="ltr">{r.actor_email || 'النظام'}</bdi> · {fmtWhen(r.ts)}</span>
            </div>
        </div>)}
    </div>;
}

/* الحسابات المسجلة: للسوبر أدمن فقط. القراءة محمية بسياسة RLS
   (profiles_select_super)؛ غير السوبر لا تصله البيانات أصلًا. */
function AccountsSection({ grants }: { grants: Grant[] }) {
    const [accounts, setAccounts] = React.useState<AccountRow[] | null>(null);
    const [err, setErr] = React.useState('');
    const [q, setQ] = React.useState('');

    const me = useAuth()?.user.email;
    const [root, setRoot] = React.useState(false);
    const [busyId, setBusyId] = React.useState('');
    React.useEffect(() => { isRoot().then(setRoot); }, []);
    const toggleSuper = async (a: AccountRow) => {
        const on = a.role !== 'admin';
        if (!window.confirm(on ? `ترقية ${a.email} إلى سوبر أدمن بكل الصلاحيات؟` : `إزالة صلاحية السوبر أدمن من ${a.email}؟`)) return;
        setBusyId(a.id); setErr('');
        try { await setSuper(a.email, on); setAccounts(await listAccounts()); }
        catch (ex) { setErr(ex instanceof Error ? ex.message : 'تعذر التنفيذ.'); }
        finally { setBusyId(''); }
    };
    React.useEffect(() => {
        listAccounts().then(setAccounts).catch((ex) => setErr(ex instanceof Error ? ex.message : 'تعذر تحميل الحسابات.'));
    }, []);

    const needle = q.trim().toLowerCase();
    const shown = (accounts || []).filter((a: AccountRow) => !needle
        || (a.full_name || '').toLowerCase().includes(needle)
        || (a.email || '').toLowerCase().includes(needle));

    const academic = (a: AccountRow) => {
        const parts: string[] = [];
        if (a.department) parts.push(deptName(a.department));
        if (a.year) parts.push(YEAR_NAMES[a.year] || `السنة ${a.year}`);
        if (a.faculty) parts.push(facultyName(a.faculty));
        return parts.length ? parts.join(' · ') : '';
    };
    const fmtDate = (iso: string) => {
        try { return new Date(iso).toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' }); }
        catch { return ''; }
    };

    return <div className="azu-admin-card" dir="rtl">
        <h3 className="azu-admin-h">الحسابات المسجلة{accounts ? ` (${accounts.length})` : ''}</h3>
        <p className="azu-admin-note">كل الحسابات المسجلة على المنصة، الأحدث أولًا.</p>
        <input className="azu-input" type="search" dir="rtl" placeholder="ابحث بالاسم أو البريد…"
            value={q} onChange={(e) => setQ(e.target.value)} />
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        {!accounts && !err && <p className="azu-admin-note">لحظات…</p>}
        <div className="azu-admin-grants">
            {shown.map((a: AccountRow) => {
                const grant = grants.find((g) => g.email === a.email);
                return <div key={a.id} className="azu-admin-row">
                    <div className="azu-admin-row-main">
                        <span className="azu-admin-row-title">
                            {a.full_name || 'بدون اسم'}
                            {a.role === 'admin' && <span className="azu-tag">مشرف</span>}
                        </span>
                        <span className="azu-admin-row-meta" dir="ltr">{a.email}</span>
                        {academic(a) && <span className="azu-admin-row-meta">{academic(a)}</span>}
                        {grant && <span className="azu-admin-row-meta">صلاحية مشرف: {scopeLabel(grant)}</span>}
                        <span className="azu-admin-row-meta">سجّل: {fmtDate(a.created_at)}</span>
                    </div>
                    {root && a.email !== me && <div className="azu-admin-row-actions">
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busyId === a.id} onClick={() => toggleSuper(a)}>
                            {a.role === 'admin' ? 'إزالة سوبر أدمن' : 'ترقية لسوبر أدمن'}
                        </button>
                    </div>}
                </div>;
            })}
            {accounts && shown.length === 0 && <p className="azu-admin-note">لا نتائج مطابقة.</p>}
        </div>
    </div>;
}

function FeedbackPanel() {
    const [rows, setRows] = React.useState<AgentFeedbackRow[] | null>(null);
    const [counts, setCounts] = React.useState<{ up: number; down: number } | null>(null);
    const [flt, setFlt] = React.useState<'down' | 'up' | null>('down');
    const [err, setErr] = React.useState('');
    React.useEffect(() => { agentFeedbackCounts().then(setCounts).catch(() => setErr('تعذر تحميل التقييمات.')); }, []);
    React.useEffect(() => { setRows(null); listAgentFeedback(flt, 50).then(setRows).catch(() => setErr('تعذر تحميل التقييمات.')); }, [flt]);
    return <div className="azu-admin-card" dir="rtl">
        <h3 className="azu-admin-h">تقييمات المساعد</h3>
        <p className="azu-admin-note">التقييمات مجهولة (بدون اسم أو حساب). نص السؤال والرد بيتحفظ مع التقييم عشان نحسّن الإجابات.</p>
        {counts && <div className="azu-admin-stats"><div className="azu-admin-stat"><strong>{counts.up}</strong><span>مفيدة</span></div><div className="azu-admin-stat"><strong>{counts.down}</strong><span>غير مفيدة أو بلاغ</span></div></div>}
        <div className="azu-admin-row-actions">
            <button type="button" className={`azu-btn ${flt === 'down' ? 'azu-btn-primary' : 'azu-btn-outline'}`} onClick={() => setFlt('down')}>غير مفيدة</button>
            <button type="button" className={`azu-btn ${flt === 'up' ? 'azu-btn-primary' : 'azu-btn-outline'}`} onClick={() => setFlt('up')}>مفيدة</button>
        </div>
        {err && <p className="azu-admin-note" role="alert">{err}</p>}
        {!rows && !err && <p className="azu-admin-note">لحظات…</p>}
        {rows && rows.length === 0 && <p className="azu-admin-note">لا توجد تقييمات هنا بعد.</p>}
        {rows && rows.map((r) => <div key={r.id} className="azu-admin-req" style={{ borderTop: '1px solid #e6dfcc', padding: '10px 0' }}>
            <div className="azu-admin-note">{new Date(r.created_at).toLocaleString('ar-EG')}{r.comment ? ` · ${r.comment}` : ''}</div>
            <div><strong>السؤال:</strong> {r.question}</div>
            <div style={{ whiteSpace: 'pre-wrap' }}><strong>الرد:</strong> {r.answer.slice(0, 600)}</div>
        </div>)}
    </div>;
}

/* Optional two-step sign-in for scoped admins. Nothing is enforced here: it only lets an admin
   add an authenticator app. */
function TwoFactorCard() {
    const [st, setSt] = React.useState<'load' | 'on' | 'off' | 'err'>('load');
    const [enr, setEnr] = React.useState<{ id: string; qr: string; secret: string } | null>(null);
    const [code, setCode] = React.useState('');
    const [busy, setBusy] = React.useState(false);
    const [err, setErr] = React.useState('');
    React.useEffect(() => { mfaStatus().then((m) => setSt(m.factorId ? 'on' : 'off')).catch(() => setSt('err')); }, []);
    if (st === 'load' || st === 'err') return null;
    const start = async () => { setErr(''); setBusy(true); try { setEnr(await mfaEnroll()); } catch (x) { setErr(x instanceof Error ? x.message : 'تعذر البدء. أعد المحاولة.'); } setBusy(false); };
    const verify = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!enr || !/^\d{6}$/.test(code.trim())) { setErr('اكتب الكود المكوّن من ٦ أرقام.'); return; }
        setBusy(true); setErr('');
        try { await mfaVerify(enr.id, code); setSt('on'); setEnr(null); setCode(''); } catch (x) { setErr(x instanceof Error ? x.message : 'تعذر التحقق.'); }
        setBusy(false);
    };
    return <div className="azu-admin-card" dir="rtl">
        <h3 className="azu-admin-h">التحقق بخطوتين</h3>
        {st === 'on' && <p className="azu-admin-ok">مفعّل على حسابك. شكرًا.</p>}
        {st === 'off' && !enr && <>
            <p className="azu-admin-note">اختياري الآن: فعّل تطبيق مصادقة (Google Authenticator أو Microsoft Authenticator) لحماية حسابك كمشرف. لن يتغير شيء في دخولك أو صلاحياتك.</p>
            <button type="button" className="azu-btn azu-btn-primary" disabled={busy} onClick={start}>{busy ? 'لحظات…' : 'تفعيل التحقق بخطوتين'}</button>
        </>}
        {enr && <form onSubmit={verify} className="azu-flow">
            <p className="azu-admin-note">امسح الرمز من تطبيق المصادقة، أو اكتب المفتاح يدويًا، ثم اكتب الكود الظاهر في التطبيق.</p>
            {enr.qr && <img src={enr.qr} alt="رمز QR لتطبيق المصادقة" width={180} height={180} style={{ display: 'block', background: '#fff' }} />}
            <p dir="ltr" style={{ wordBreak: 'break-all', fontFamily: 'monospace' }}>{enr.secret}</p>
            <input className="azu-input" dir="ltr" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} placeholder="000000" />
            <button type="submit" className="azu-btn azu-btn-primary" disabled={busy}>تحقق وفعّل</button>
        </form>}
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
    </div>;
}

type Tab = 'overview' | 'schedule' | 'batch' | 'upload' | 'files' | 'admins' | 'team' | 'approvals' | 'accounts' | 'feedback' | 'audit';

export function AdminPage() {
    const session = useAuth();
    const [grants, setGrants] = React.useState<Grant[] | null>(null);
    const [files, setFiles] = React.useState<FileRow[]>([]);
    const [requests, setRequests] = React.useState<AdminRequest[]>([]);
    const [loadErr, setLoadErr] = React.useState('');
    const [tab, setTab] = React.useState<Tab>('overview');

    const isSuper = session?.user.role === 'admin';

    const reload = React.useCallback(async () => {
        try {
            const [g, f] = await Promise.all([myGrants(), listFiles()]);
            setGrants(g); setFiles(f);
            /* Requests exist only after the approval migration; before it, hide the feature. */
            listRequests().then(setRequests).catch(() => setRequests([]));
        } catch (ex) {
            setLoadErr(ex instanceof Error ? ex.message : 'تعذر تحميل البيانات.');
        }
    }, []);

    React.useEffect(() => { if (session) reload(); }, [session, reload]);

    const head = <>
        <div className="azu-kicker">ADMIN PORTAL</div>
        <h2 className="azu-title">لوحة المشرفين</h2>
    </>;

    if (!session) {
        return <section className="azu-section azu-flow">{head}
            <p dir="rtl">هذه الصفحة للمشرفين فقط. سجّل دخولك أولًا.</p>
            <p><Link to="/signin" className="azu-btn azu-btn-primary">تسجيل الدخول</Link></p>
        </section>;
    }
    if (grants === null && !loadErr) return <section className="azu-section azu-flow">{head}<p dir="rtl">لحظات…</p></section>;
    if (!isSuper && (grants || []).length === 0) {
        return <section className="azu-section azu-flow">{head}
            <p dir="rtl">ليست لديك صلاحية مشرف. إن كنت تعتقد أن هذا خطأ، تواصل مع إدارة المنصة.</p>
        </section>;
    }

    const g = grants || [];
    const facultyIds = [...new Set(g.filter((x) => x.scope === 'faculty' && x.perms !== 'upload_only').map((x) => x.faculty))];
    const isFacultyAdmin = !isSuper && facultyIds.length > 0;
    const deptGrant = !isSuper && !isFacultyAdmin ? g.find((x) => x.scope === 'track' && x.perms !== 'upload_only') : undefined;
    const isDeptAdmin = !!deptGrant;
    const role = isSuper ? 'سوبر أدمن' : isDeptAdmin ? 'مشرف قسم' : isFacultyAdmin ? 'مشرف كلية' : g.some((x) => x.scope === 'cohort') ? 'مشرف دفعة' : g.some((x) => x.scope === 'track') ? 'مشرف قسم' : 'مشرف';
    const pending = requests.filter((r) => r.status === 'pending').length;
    const mineFiles = files.filter((f) => canManage(g, !!isSuper, f.faculty, f.department, f.year));
    const mgr = isSuper || isFacultyAdmin || isDeptAdmin;
    const teamTiers: Tier[] = [
        ...(isSuper ? ['super' as Tier, 'faculty' as Tier] : []),
        ...(isSuper || isFacultyAdmin ? ['dept' as Tier] : []),
        ...(mgr ? ['cohort' as Tier] : []),
    ];
    type TabDef = { id: Tab; ar: string; icon: string; badge?: number };
    const groups: { ar: string; tabs: TabDef[] }[] = [
        { ar: '', tabs: [{ id: 'overview', ar: 'نظرة عامة', icon: 'target' }] },
        { ar: 'المحتوى', tabs: [
            { id: 'upload', ar: 'رفع ملف', icon: 'upload' },
            { id: 'files', ar: 'الملفات', icon: 'books' },
            { id: 'schedule', ar: 'رفع الجدول', icon: 'clock' },
            { id: 'batch', ar: 'روابط مجتمع الدفعة', icon: 'users' },
        ] },
        ...(mgr ? [{ ar: 'الفريق', tabs: [
            { id: 'admins' as Tab, ar: 'إضافة مشرف', icon: 'user' },
            { id: 'team' as Tab, ar: 'المشرفون الحاليون', icon: 'users' },
        ] }, { ar: 'الطلبات', tabs: [
            { id: 'approvals' as Tab, ar: isSuper ? 'الموافقات' : 'طلباتي', icon: 'shield', badge: isSuper ? pending : 0 },
        ] }] : []),
        ...(isSuper ? [{ ar: 'النظام', tabs: [
            { id: 'accounts' as Tab, ar: 'الحسابات', icon: 'users' },
            { id: 'feedback' as Tab, ar: 'تقييمات المساعد', icon: 'users' },
            { id: 'audit' as Tab, ar: 'سجل النشاط', icon: 'shield' },
        ] }] : []),
    ];

    return <section className="azu-section azu-flow">
        {head}
        {loadErr && <p className="azu-admin-err" dir="rtl" role="alert">{loadErr}</p>}
        <div className="azu-admin-shell">
            <nav className="azu-admin-nav" dir="rtl" aria-label="أقسام اللوحة">
                {groups.map((gr, gi) => <React.Fragment key={gi}>
                    {gr.ar && <div className="azu-admin-group">{gr.ar}</div>}
                    {gr.tabs.map((t) => <button key={t.id} type="button" className={`azu-admin-tab${tab === t.id ? ' is-on' : ''}`} onClick={() => setTab(t.id)}>
                        <Icon name={t.icon} size={16} /> <span>{t.ar}</span>
                        {!!t.badge && <span className="azu-admin-badge" aria-label={`${t.badge} طلب جديد`}>{t.badge}</span>}
                    </button>)}
                </React.Fragment>)}
            </nav>
            <div className="azu-admin-main">
                {tab === 'overview' && <div className="azu-admin-card" dir="rtl">
                    <h3 className="azu-admin-h">مرحبًا، {role}</h3>
                    <div className="azu-admin-stats">
                        <div className="azu-admin-stat"><strong>{mineFiles.length}</strong><span>ملف ضمن نطاقك</span></div>
                        {(isSuper || isFacultyAdmin) && <div className="azu-admin-stat"><strong>{isSuper ? g.length : g.filter((x) => facultyIds.includes(x.faculty) && x.scope !== 'faculty').length}</strong><span>مشرف</span></div>}
                        {isSuper && <div className="azu-admin-stat"><strong>{pending}</strong><span>طلب بانتظار موافقتك</span></div>}
                    </div>
                    {!isSuper && <><div className="azu-minihead">نطاق صلاحيتك</div>
                        <ul className="azu-ticks">{g.map((x) => <li key={x.id}>{scopeLabel(x)} · {permLabel(x.perms)}</li>)}</ul></>}
                    {isSuper && pending > 0 && <button type="button" className="azu-btn azu-btn-primary" onClick={() => setTab('approvals')}>راجع الطلبات ({pending})</button>}
                </div>}
                {tab === 'overview' && !isSuper && <TwoFactorCard />}
                {tab === 'upload' && <Uploader grants={g} isSuper={!!isSuper} onUploaded={(row) => setFiles([row, ...files])} />}
                {tab === 'schedule' && <ScheduleAdmin canEdit={(f, d, y) => canManage(g, !!isSuper, f, d, y)} />}
                {tab === 'batch' && <BatchLinksAdmin canEdit={(f, d, y) => canManage(g, !!isSuper, f, d, y)} />}
                {tab === 'files' && <FilesList grants={g} isSuper={!!isSuper} files={files} setFiles={setFiles} />}
                {tab === 'admins' && isSuper && <GrantsManager grants={g} reload={reload} />}
                {tab === 'admins' && isDeptAdmin && <FacultyAdminsPanel dept={deptGrant} grants={g} facultyIds={[deptGrant!.faculty]} requests={requests} reloadAll={reload} />}
                {tab === 'admins' && isFacultyAdmin && <FacultyAdminsPanel grants={g} facultyIds={facultyIds} requests={requests} reloadAll={reload} />}
                {tab === 'team' && teamTiers.length > 0 && <TeamPanel tiers={teamTiers} grants={g} requests={requests} isSuper={!!isSuper} isFacultyAdmin={isFacultyAdmin} reloadAll={reload} />}
                {tab === 'approvals' && (isSuper || isFacultyAdmin || isDeptAdmin) && <RequestsPanel requests={requests} isSuper={!!isSuper} reloadAll={reload} />}
                {tab === 'accounts' && isSuper && <AccountsSection grants={g} />}
                {tab === 'feedback' && isSuper && <FeedbackPanel />}
                {tab === 'audit' && isSuper && <AuditPanel />}
            </div>
        </div>
    </section>;
}
