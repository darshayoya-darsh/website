import React from 'react';import { isHeic, toDisplayable, HEIC_FAIL_EN, HEIC_FAIL_AR } from './heic';

import { YearTransfer } from './YearTransfer';
import { ProfileChangeAdmin } from './ProfileChange';
import { AboutCommentsAdmin } from './AboutComments';
import { Link, useLocation } from '@app/router';
import { Icon } from './Icon';
import { AdminDocs } from './AdminDocs';
import { useAuth, mfaStatus, mfaEnroll, mfaVerify, sessionAal } from './auth';
import { DEPARTMENTS, PROGRAMS, programsFor, FACULTIES, YEAR_NAMES, TERM_NAMES } from './data';
import { bylawTracksFor } from './bylaw';
import { ScheduleAdmin, BatchLinksAdmin } from './ScheduleTool';
import { Grant, FileRow, Scope, AdminRequest, FILE_KINDS, COURSE_BUTTONS, courseLabel, AccountRow, myGrants, addScopedSuper, addGrant, removeGrant, promoteGrant, listFiles, FILES_FETCH, listAccounts, ACCOUNTS_PAGE, canManage, canDelete, canPublishColumn, listRequests, requestAdd, requestRemove, approveRequest, rejectRequest, isRoot, myAdminTabs, setSuper, setGrantTabs, uploadCourseFile, deleteFile, trashItem, patchFile, moveFile, shareCreate, shareRevoke, setGrantPublish, toolAccess, openFileTab, validateUpload, fmtSize, listAgentFeedback, agentFeedbackCounts, handleAgentFeedback, AgentFeedbackRow, trashList, trashRestore, TrashKind, TrashRow, adminOverview, OverviewCounts, adminStats, StatRow, listGradeScale, saveGradeScale, GradeRow, listSearchMisses, SearchMissRow, listAudit, AuditRow, listSignIns, SignInRow, acadSearch, NEWS_CHIPS, chipLabel, NEWS_CHIP_AR, listNewsAdmin, saveNews, deleteNews, uploadNewsImage, deleteNewsImage, validateNewsImage, NewsInput, logAdminRead, weeklyMissReport } from './admin';
import { NewsRow, newsImageUrl, fmtNewsDate } from './news';
import { COMMITTEES, committeeLabel } from './newtabs';
import { OPP_SECTIONS, OPP_STATE_AR, oppState, isHttps, todayCairo, type OppRow, type OppInput } from './opportunities';
import { OPP_SECTION_AR, OPP_STATE_AR2 } from './ar3';
import { listOppsAdmin, saveOpp, deleteOpp } from './admin';
import { ConfirmDialog } from './ConfirmDialog';
import { t as tr, useLang, dateLoc } from './i18n';
import { pickLang, yearLabel, cityLabel } from './labels';
import { SearchMissAdmin } from './SearchMissAdmin';
import { UsageAdmin } from './UsageAdmin';
import { plural } from './plural';
import { SchAdmin } from './AdminSch';
import { ExpAdmin } from './AdminExp';
import { SuggAdmin } from './AdminSugg';
import { MessagesAdmin } from './AdminMessages';
import { ComAdmin } from './AdminCom';
import { AdminCommunity } from './Community';
import { AdminActivities, AdminAlumni } from './AdminNewTabs';
import { alumniQueueCount } from './newtabs';
import { AcadAdmin } from './AdminAcad';
import { ResCatsAdmin } from './AdminResCats';
import { AdminObservers } from './AdminObservers';
import { SiteContentAdmin } from './SiteContentAdmin';
import { NotifAdmin } from './NotifAdmin';
import { useResCats, getResCats, loadResCats, catLabel } from './resStore';
import { humanErr } from './errs';
import { TOOLS } from './tools';

/* قائمة الأقسام/البرامج المتاحة لكل كلية ونوع — تستخدم في كل النماذج اللي فيها كلية ← نوع ← قسم. */
const deptListFor = (fac: string, cat: 'basic' | 'special') => (cat === 'special'
    ? programsFor(fac)
    : DEPARTMENTS.filter((d) => !d.onlyFaculties || d.onlyFaculties.includes(fac)));

/* لوحة المشرفين: رفع ملفات المقررات ضمن نطاق صلاحية المشرف، وإدارة المشرفين
   للسوبر أدمن. التحقق الحقيقي في قاعدة البيانات (RLS)؛ هذه الصفحة تعرض فقط. */

const facultyName = (id: string) => {
    const f = FACULTIES.find((x) => x.id === id);
    return f ? `${pickLang(f.en, f.ar)} — ${cityLabel(f.city)}` : id;
};
const deptName = (id: string) => { const d = DEPARTMENTS.find((x) => x.id === id); return d ? pickLang(d.en, d.ar) : id; };
const progName = (id: string) => { const p = PROGRAMS.find((x) => x.id === id); return p ? pickLang(p.en, p.ar) : id; };
const trackName = (category: string, id: string) => category === 'special' ? progName(id) : deptName(id);
const trackKind = (category: string) => category === 'special' ? tr('adm.t.programme') : tr('adm.t.department');
const kindName = (id: string) => { const c = getResCats().find((k) => k.id === id); if (c) return catLabel(c); const fallback = FILE_KINDS.find((k) => k.id === id); if (fallback && id !== 'other') return pickLang(fallback.en, fallback.ar); if (id === 'other') return pickLang('Other', 'أخرى'); if (id === 'sched_lecture') return pickLang('Lecture schedule', 'جدول المحاضرات'); if (id === 'sched_exam') return pickLang('Exam schedule', 'جدول الامتحانات'); return id; };
/* ٣١ ديسمبر: أقسام بتيجي من «إضافة مراقب» ومش في SECTION_DEFS (زي community)،
   فكانت بتطلع على الشاشة بالمعرّف الخام. الاسم العربي هنا للعرض بس — مش بيوسّع
   اختيارات التعيين في SECTION_DEFS. */
const SECTION_LABEL_FALLBACK: Record<string, { ar: string; en: string }> = {
    community: { ar: 'المجتمع', en: 'Community' },
    alumni: { ar: 'الخريجين', en: 'Alumni' },
    activities: { ar: 'الأنشطة الطلابية', en: 'Activities' },
    tools: { ar: 'الأدوات', en: 'Tools' },
};
const sectionName = (id: string) => {
    /* الأسماء هنا بتغلب SECTION_DEFS لأن أسماءها العربية كانت ناقلة صوتيًا
       («تولز» · «خريجين»)، وده سطر النطاق اللي المراقب بيقراه. */
    const fb = SECTION_LABEL_FALLBACK[id];
    if (fb) return pickLang(fb.en, fb.ar);
    const sec = SECTION_DEFS.find((x) => x.id === id);
    return sec ? pickLang(sec.en, sec.ar) : id;
};
const scopeLabel = (g: Grant) => {
    const cat = g.category || 'basic';
    /* القاعدة بتسمح بـ scope = committee / item / all، ونوع Scope في admin.ts
       لسه الأربعة القديمة. بنقارن كنص عشان ما نوسّعش النوع ونكسر LEVEL_INFO. */
    const sc: string = g.scope;
    if (g.scope === 'section') {
        const sec = SECTION_DEFS.find((x) => x.id === (g.section || ''));
        const it = sec?.items?.find((x) => x.id === (g.item || ''));
        const secName = sectionName(g.section || '');
        return it ? `${secName} · ${pickLang(it.en, it.ar)}` : secName;
    }
    if (g.scope === 'faculty') return g.kind === 'family_officer'
        ? `${pickLang('Family head', 'مقرر الأسرة')} — ${facultyName(g.faculty)}`
        : `${tr('adm.t.faculty_of')}${facultyName(g.faculty)}`;
    /* ٢٨ ديسمبر: منصب على لجنة واحدة، وعنصر جوه قسم (تولز). قبل كده كانوا
       بيقعوا في فرع «دفعة» ويطلعوا باسم قسم فاضي والفرقة الأولى. */
    if (sc === 'committee') return `${pickLang('Committee secretary', 'أمين لجنة')} · ${committeeLabel(g.committee || '')} — ${facultyName(g.faculty)}`;
    if (sc === 'item' || sc === 'all') {
        const sec = SECTION_DEFS.find((x) => x.id === (g.section || ''));
        const it = sec?.items?.find((x) => x.id === (g.item || ''));
        const secName = sectionName(g.section || '');
        return it ? `${secName} · ${pickLang(it.en, it.ar)}` : secName;
    }
    if (g.scope === 'track') return `${trackKind(cat)} ${trackName(cat, g.track || '')} — ${facultyName(g.faculty)}`;
    return `${trackKind(cat)} ${trackName(cat, g.track || '')}, ${YEAR_NAMES[g.year || 1]} — ${facultyName(g.faculty)}`;
};


/* رسالة نجاح/فشل بتفضل لحد ما تتقفل — زرار الإغلاق جزء منها. */
function NoteLine({ kind, text, onClose }: { kind: 'ok' | 'err'; text: string; onClose: () => void }) {
    return <p className={kind === 'ok' ? 'azu-admin-ok azu-note-line' : 'azu-admin-err azu-note-line'} role={kind === 'ok' ? 'status' : 'alert'}>
        <span>{text}</span>
        <button type="button" className="azu-note-x" onClick={onClose} aria-label={pickLang('Dismiss', 'إغلاق')}>×</button>
    </p>;
}

const PERMS: { id: 'full' | 'upload_only'; ar: string }[] = [
    { id: 'full', ar: 'رفع وحذف الملفات في نطاقه' },
    { id: 'upload_only', ar: 'رفع ملفات بس' },
];

/* What each level can really do. Mirrors the database rules (can_manage, can_manage_full,
   request_grant_add); the saved values stay 'full' / 'upload_only', nothing new is granted. */
/* Each level carries both languages and is read at render time, so the picker
   follows a language switch without a reload. */
type Pair = [string, string];
const pair = (p: Pair) => pickLang(p[0], p[1]);
const LEVEL_INFO: Record<Scope, { title: Pair; sub: Pair; permTitle: Pair; perms: Record<'full' | 'upload_only', { label: Pair; desc: Pair }> }> = {
    /* قسم كامل (ريسرش/سكولارشيبس/خريجين/تولز/اكتيفيتيز): بيدير قسمه بس، ومفيش أي صلاحية أكاديمية. */
    section: {
        title: ['Section supervisor', 'مشرف قسم'], sub: ['One section of the panel', 'قسم واحد في اللوحة'], permTitle: ['Permissions for a section supervisor', 'الصلاحيات لـ مشرف قسم'],
        perms: {
            full: { label: ['Full: inside the section', 'كامل: جوه القسم'], desc: ['Works inside the section they were given only; nothing outside it.', 'بيشتغل جوه القسم اللي اتديه بس؛ مفيش أي حاجة خارجه.'] },
            upload_only: { label: ['Upload only', 'رفع بس'], desc: ['Uploads inside the section only.', 'بيرفع جوه القسم بس.'] },
        },
    },
    faculty: {
        title: ['Faculty supervisor', 'مشرف كلية'], sub: ['The whole faculty', 'الكلية كلها'], permTitle: ['Permissions for a faculty supervisor', 'الصلاحيات لـ مشرف كلية'],
        perms: {
            full: {
                label: ['Full: content and team', 'كامل: المحتوى والفريق'],
                desc: ['Uploads, edits and deletes files and schedules across the whole faculty, and can request adding or removing its department and cohort supervisors (carried out after the super admin approves).', 'بيرفع ويعدل ويمسح الملفات والجداول في الكلية كلها، وبيطلب إضافة أو إزالة مشرفي الأقسام والدفعات جواها (بتتنفذ بعد موافقة السوبر أدمن).'],
            },
            upload_only: {
                label: ['Upload and edit only', 'رفع وتعديل بس'],
                desc: ['Uploads and edits the faculty files and schedules. Cannot delete and cannot manage supervisors.', 'بيرفع ويعدل ملفات وجداول الكلية. مش بيمسح ومش بيدير مشرفين.'],
            },
        },
    },
    track: {
        title: ['Department supervisor', 'مشرف قسم'], sub: ['A department or programme, all years', 'قسم أو برنامج، كل السنوات'], permTitle: ['Permissions for a department supervisor', 'الصلاحيات لـ مشرف قسم'],
        perms: {
            full: {
                label: ['Full: content and the department cohorts', 'كامل: المحتوى ودفعات القسم'],
                desc: ['Uploads, edits and deletes files and schedules in the department (all years), and can request adding or removing its cohort supervisors (carried out after the super admin approves).', 'بيرفع ويعدل ويمسح الملفات والجداول في القسم (كل السنوات)، وبيطلب إضافة أو إزالة مشرفي دفعاته (بتتنفذ بعد موافقة السوبر أدمن).'],
            },
            upload_only: {
                label: ['Upload and edit only', 'رفع وتعديل بس'],
                desc: ['Uploads and edits the department files and schedules. Cannot delete and cannot manage supervisors.', 'بيرفع ويعدل ملفات وجداول القسم. مش بيمسح ومش بيدير مشرفين.'],
            },
        },
    },
    cohort: {
        title: ['Cohort supervisor', 'مشرف دفعة'], sub: ['A department and one year', 'قسم + سنة واحدة'], permTitle: ['Permissions for a cohort supervisor', 'الصلاحيات لـ مشرف دفعة'],
        perms: {
            full: {
                label: ['Upload and delete for the cohort', 'رفع وحذف للدفعة'],
                desc: ['Uploads, edits and deletes files and schedules for one cohort only. Cannot manage supervisors.', 'بيرفع ويعدل ويمسح ملفات وجداول دفعة واحدة بس. مش بيدير مشرفين.'],
            },
            upload_only: {
                label: ['Upload and edit only', 'رفع وتعديل بس'],
                desc: ['Uploads and edits one cohort files and schedules. Cannot delete and cannot manage supervisors.', 'بيرفع ويعدل ملفات وجداول دفعة واحدة. مش بيمسح ومش بيدير مشرفين.'],
            },
        },
    },
};

function LevelPicker({ scopes, value, onChange }: { scopes: Scope[]; value: Scope; onChange: (s: Scope) => void }) {
    return <div className="azu-admin-levels" role="radiogroup" aria-label={tr('adm.t.admin_level')}>
        {scopes.map((sc) => <button key={sc} type="button" role="radio" aria-checked={value === sc}
            className={`azu-admin-level${value === sc ? ' is-on' : ''}`} onClick={() => onChange(sc)}>
            <strong>{pair(LEVEL_INFO[sc].title)}</strong><span>{pair(LEVEL_INFO[sc].sub)}</span>
        </button>)}
    </div>;
}

function PermsPicker({ scope, value, onChange }: { scope: Scope; value: 'full' | 'upload_only'; onChange: (p: 'full' | 'upload_only') => void }) {
    const info = LEVEL_INFO[scope].perms;
    return <div className="azu-admin-permbox">
        <Select value={value} label={pair(LEVEL_INFO[scope].permTitle)} onChange={(v) => onChange(v as 'full' | 'upload_only')}>
            {(['full', 'upload_only'] as const).map((p) => <option key={p} value={p}>{pair(info[p].label)}</option>)}
        </Select>
        <p className="azu-admin-note">{pair(info[value].desc)}</p>
    </div>;
}
const permLabel = (p: string) => tr(p === 'upload_only' ? 'adm.t.perm_upload_only' : 'adm.t.perm_full');

function Select({ value, onChange, children, label }: {
    value: string; onChange: (v: string) => void; children: React.ReactNode; label: string;
}) {
    return <label className="azu-field">{label}
        <select className="azu-input" value={value} onChange={(e) => onChange(e.target.value)}>{children}</select>
    </label>;
}

function Uploader({ grants, isSuper, onUploaded }: { grants: Grant[]; isSuper: boolean; onUploaded: (f: FileRow) => void }) {
    const cats = useResCats();
    const [faculty, setFaculty] = React.useState('');
    const [category, setCategory] = React.useState<'basic' | 'special'>('basic');
    const [department, setDepartment] = React.useState('');
    const [year, setYear] = React.useState('');
    const [course, setCourse] = React.useState('');
    const [kind, setKind] = React.useState('');
    const [title, setTitle] = React.useState('');
    const [order, setOrder] = React.useState('');
    const [file, setFile] = React.useState<File | null>(null);
    const [busy, setBusy] = React.useState(false);
    const [err, setErr] = React.useState('');
    const [ok, setOk] = React.useState('');
    const inputRef = React.useRef<HTMLInputElement>(null);

    const depts = DEPARTMENTS.filter((d) => !d.onlyFaculties || d.onlyFaculties.includes(faculty));
    const tracks = category === 'special' ? programsFor(faculty) : depts;
    const allowed = (f: string, d: string, y: number) => canManage(grants, isSuper, f, d, y);
    /* السنة كلها ظاهرة دايمًا، والممنوع بيبان معطّل بدل ما القائمة تتفضّي —
       والقائمة بتتفلتر بالصلاحية في العرض بس، والحدود نفسها على السيرفر. */
    const years = [1, 2, 3, 4];

    /* Courses come from the bylaw for the chosen department and year, so the
       admin picks a course instead of typing it. Programs have no bylaw list. */
    const courseOpts = React.useMemo(() => {
        if (category !== 'basic' || !department || !year) return [] as { label: string; sub: string }[];
        const seen = new Set<string>(); const out: { label: string; sub: string }[] = [];
        const trackList = bylawTracksFor(faculty, department, Number(year));
        /* tr is the translation function, so tr.length is its arity (1), not the
           number of tracks: the condition was never true and the track name never
           appeared, which left two tracks' courses looking identical in the list. */
        const manyTracks = trackList.length > 1;
        for (const t of trackList) for (const term of [1, 2]) for (const c of (term === 1 ? t.t1 : t.t2)) {
            const label = courseLabel(c);
            if (seen.has(label)) continue;
            seen.add(label);
            out.push({ label, sub: `${TERM_NAMES[term]}${manyTracks ? ` — ${t.track}` : ''}` });
        }
        return out;
    }, [category, department, year, faculty]);
    const [compress, setCompress] = React.useState(true);
    const [prog, setProg] = React.useState('');
    const pickList = category === 'basic' && courseOpts.length > 0;
    /* سبب الرفض لازم يبان للمشرف بالعربي: النوع أو الحجم، مش حقل بيتفضّى في صمت. */
    const checkFile = (f: File): string => {
        if (f.size > 25 * 1024 * 1024) return pickLang('The file is larger than 25 MB. Make it smaller or split it, then try again.', 'الملف أكبر من ٢٥ ميجا. صغّره أو قسّمه وجرّب تاني.');
        if (f.size === 0) return pickLang('The file is empty.', 'الملف فاضي.');
        if (!/\.(pdf|doc|docx|ppt|pptx|xls|xlsx|jpg|jpeg|png|webp)$/i.test(f.name)) return pickLang('That file type is not supported. PDF, Word, PowerPoint, Excel or an image (JPG, PNG, WebP) only.', 'النوع ده مش مدعوم. المسموح: PDF أو Word أو PowerPoint أو Excel أو صورة (JPG وPNG وWebP).');
        return '';
    };
    const ready = faculty && department && year && course.trim() && kind && file && title.trim() && !busy;

    const upload = async () => {
        if (!ready || !file) return;
        setErr(''); setOk('');
        /* الاسم إجباري: مفيش رفع من غير اسم. بيتعبّى مبدئيًا من اسم الملف، والمشرف بيعدّله. */
        if (!title.trim()) { setErr(tr('adm.t.need_file_title')); return; }
        const bad = checkFile(file) || validateUpload(file);
        if (bad) { setErr(bad); return; }
        setBusy(true);
        try {
            let toSend = file; let note = '';
            if (compress && /\.pdf$/i.test(file.name)) {
                /* الضغط تحسين للحجم بس، ومينفعش يمنع الرفع أو يعلّق الزرار من غير رسالة.
                   أي فشل أو تعليق هنا بينتهي برفع الملف الأصلي زي ما هو. */
                setProg(tr('adm.t.compressing_the_pdf'));
                const guard = <T,>(p: Promise<T>, ms: number) => Promise.race([
                    p, new Promise<T>((_, rej) => setTimeout(() => rej(new Error('compress-timeout')), ms)),
                ]);
                try {
                    const { compressPdf } = await guard(import('./pdfCompress'), 20000);
                    const r = await guard(compressPdf(file, (pc) => setProg(`${tr('adm.t.compressing_the_pdf')} ${Math.round(pc * 100)}%`)), 90000);
                    if (r.changed) { toSend = r.file; note = ` (${tr('adm.t.compressed_from')} ${fmtSize(r.before)} → ${fmtSize(r.after)})`; }
                    else if (r.note) note = ` (${r.note})`;
                } catch {
                    note = ` (${pickLang('sent as it is', 'اترفع زي ما هو')})`;
                } finally { setProg(''); }
            }
            const row = await uploadCourseFile({
                faculty, category, department, year: Number(year),
                course_code: course.trim(), title: title.trim(), kind,
                sort_order: /^\d{1,4}$/.test(order.trim()) ? Number(order.trim()) : undefined,
            }, toSend);
            /* الرفع خلص والصف اتعمل — من هنا ممنوع أي استثناء يتحوّل لرسالة فشل،
               وإلا المشرف يرفع نفس الملف تاني ويبقى عندنا نسختين. */
            setOk(`«${row.title}» ${tr('adm.t.uploaded_ok')}${note}`);
            setFile(null); setTitle(''); setOrder(''); setCourse(''); setKind('');
            try { onUploaded(row); } catch { /* تحديث القائمة مش جزء من نجاح الرفع */ }
        } catch (ex) {
            /* 401 في نص الرفع: المشرف لازم يفهم إن المشكلة في الجلسة مش في الملف،
               وإن اللي اختاره لسه موجود. الحالة (الملف والبيانات) مش بتتمسح على الخطأ. */
            const msg = String((ex as Error)?.message || '');
            if (msg === 'AAL2_REQUIRED' || (msg === 'ليس لديك صلاحية على هذا النطاق.' && sessionAal() !== 'aal2')) {
                /* الجلسة سليمة — اللي ناقصها تأكيد بخطوتين. متقولش «انتهت». */
                setErr(pickLang('Uploading needs two-step verification. Your session is fine. Open My account, confirm the code from your authenticator app, then press Upload file again — the file and details you picked are still here.', 'الرفع محتاج تأكيد بخطوتين. جلستك سليمة. افتح «حسابي»، أكّد الكود من تطبيق المصادقة، وبعدها اضغط «رفع الملف» تاني — الملف اللي اخترته وبياناتك لسه موجودين هنا.'));
            } else if (/session|انتهت الجلسة/i.test(msg)) {
                setErr(pickLang('Your session ended before the file was sent. Sign in again — the file and details you picked are still here, then press Upload file.', 'جلستك انتهت قبل ما الملف يتبعت. سجّل دخول من جديد — الملف اللي اخترته وبياناتك لسه موجودين هنا، وبعد الدخول اضغط «رفع الملف» تاني.'));
            } else {
                setErr(humanErr(ex, tr('adm.t.could_not_upload')));
            }
        } finally { setBusy(false); setProg(''); }
    };
    const enter = (e: React.KeyboardEvent) => { if (e.key === 'Enter') upload(); };

    return <div className="azu-admin-card" dir="auto">
        <h3 className="azu-admin-h">{tr('adm.t.upload_a_course_file')}</h3>
        <div className="azu-admin-grid">
            <Select value={faculty} label={tr('adm.t.faculty')} onChange={(v) => {
                setFaculty(v);
                /* بنمسح القسم بس لو مش موجود في كليات القسم الجديدة. */
                if (department && !deptListFor(v, category).some((d) => d.id === department)) { setDepartment(''); setCourse(''); }
            }}>
                <option value="">{tr('adm.t.choose_the_faculty')}</option>
                {FACULTIES.map((f) => <option key={f.id} value={f.id}>{pickLang(f.en, f.ar)} — {cityLabel(f.city)}</option>)}
            </Select>
            <Select value={category} label={tr('adm.t.type')} onChange={(v) => {
                const cat = v as 'basic' | 'special';
                setCategory(cat);
                /* القسم بيفضل لو لسه موجود في النوع الجديد. */
                if (department && !deptListFor(faculty, cat).some((d) => d.id === department)) { setDepartment(''); setCourse(''); }
            }}>
                <option value="basic">{tr('adm.t.core_department')}</option>
                <option value="special">{tr('adm.t.special_programme')}</option>
            </Select>
            <Select value={department} label={category === 'special' ? tr('adm.t.programme') : tr('adm.t.department')} onChange={(v) => { setDepartment(v); setCourse(''); }}>
                <option value="">{category === 'special' ? tr('adm.t.choose_the_programme') : tr('adm.t.choose_the_department')}</option>
                {tracks.map((d) => <option key={d.id} value={d.id}>{pickLang(d.en, d.ar)}</option>)}
            </Select>
            <Select value={year} label={tr('adm.t.year')} onChange={(v) => {
                setYear(v);
                if (course && !courseOpts.some((o) => o.label === course)) setCourse('');
            }}>
                <option value="">{tr('adm.t.choose_the_year')}</option>
                {years.map((y) => <option key={y} value={y} disabled={!!(faculty && department && !allowed(faculty, department, y))}>{yearLabel(y)}</option>)}
            </Select>
        </div>
        {faculty && department && year && !allowed(faculty, department, Number(year)) &&
            <p className="azu-admin-err" role="alert">{tr('adm.t.this_choice_is_outside_your_permissions')}</p>}
        {pickList
            ? <Select value={course} label={tr('adm.t.course')} onChange={setCourse}>
                <option value="">{tr('adm.t.choose_the_course')}</option>
                {courseOpts.map((o) => <option key={o.label} value={o.label}>{o.label} ({o.sub})</option>)}
            </Select>
            : <label className="azu-field">{category === 'special' ? tr('adm.t.course_name_special_programme') : tr('adm.t.course')}
                <input className="azu-input" value={course} onChange={(e) => setCourse(e.target.value)} onKeyDown={enter} placeholder={department && year ? tr('adm.t.type_the_course_name') : tr('adm.t.choose_the_department_and_year_first')} />
            </label>}
        <div className="azu-field">{tr('adm.t.which_button_inside_the_course')}
            <div className="azu-filters">
                {cats.map((b) => <button key={b.id} type="button" className={`azu-filter${kind === b.id ? ' is-on' : ''}`} onClick={() => setKind(b.id)}>{catLabel(b)}</button>)}
            </div>
        </div>
        <label className="azu-field">{tr('adm.t.file_title_optional')}
            <input className="azu-input" value={title} onChange={(e) => setTitle(e.target.value)} onKeyDown={enter} placeholder={tr('adm.t.example_mid_year_exam_2025')} />
        </label>
        <label className="azu-field">{tr('adm.t.order_within_the_category')}
            <input className="azu-input" inputMode="numeric" value={order} onChange={(e) => setOrder(e.target.value.replace(/\D/g, '').slice(0, 4))} onKeyDown={enter} placeholder={tr('adm.t.example_1_for_the_first_lecture')} />
        </label>
        <input ref={inputRef} type="file" hidden accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.jpg,.jpeg,.png,.webp,.heic,.heif"
            onChange={async (e) => {
                let f = e.target.files?.[0] || null;
                e.target.value = '';
                if (!f) {
                    setFile(null);
                    setErr(pickLang('No file was picked. Allowed: PDF, Word, PowerPoint, Excel or an image (JPG, PNG, WebP).', 'مفيش ملف اتختار. المسموح: PDF أو Word أو PowerPoint أو Excel أو صورة (JPG وPNG وWebP).'));
                    return;
                }
                if (f && isHeic(f)) {
                    /* HEIC cannot be shown in any browser, so it is stored as a JPEG. */
                    try { f = await toDisplayable(f); }
                    catch { setFile(null); setErr(pickLang(HEIC_FAIL_EN, HEIC_FAIL_AR)); return; }
                }
                const bad = checkFile(f);
                setFile(bad ? null : f);
                /* الاسم إجباري، وبيتعبّى من اسم الملف كمقترح — والمشرف يقدر يعدّله. */
                if (!bad && !title.trim()) setTitle(f.name.replace(/\.[a-z0-9]+$/i, '').replace(/[_-]+/g, ' ').trim().slice(0, 120));
                setErr(bad);
            }} />
        <div className="azu-admin-filepick">
            <button type="button" className="azu-btn azu-btn-outline" onClick={() => inputRef.current?.click()}>
                <Icon name="upload" size={15} /> {file ? tr('adm.t.change_file') : tr('adm.t.choose_file')}
            </button>
            {file && <span className="azu-admin-filename">{file.name} ({fmtSize(file.size)})</span>}
        </div>
        <p className="azu-admin-note">{tr('adm.t.files_note')}</p>
        {file && /\.pdf$/i.test(file.name) && <label className="azu-field azu-admin-check">
            <span><input type="checkbox" checked={compress} onChange={(e) => setCompress(e.target.checked)} />{tr('adm.t.compress_the_pdf_before_upload_recommend')}</span>
            <small>{tr('adm.t.compress_note')}</small>
        </label>}
        {err && <NoteLine kind="err" text={err} onClose={() => setErr('')} />}
        {ok && <NoteLine kind="ok" text={ok} onClose={() => setOk('')} />}
        {/* زر مقفول من غير سبب = «الموقع بايظ». بنقول ناقص إيه بالظبط قبل الضغط. */}
        {!ready && !busy && <p className="azu-admin-err" role="alert" style={{ marginBottom: 6 }}>
            {pickLang('Still needed: ', 'لسه ناقص: ')}{[
                !faculty && pickLang('faculty', 'الكلية'),
                !department && pickLang('department', 'القسم'),
                !year && pickLang('year', 'السنة'),
                !course.trim() && pickLang('course code', 'كود المقرر'),
                !kind && pickLang('what the file is (lectures, exams…)', 'نوع الملف (محاضرات، امتحانات…)'),
                !file && pickLang('the file itself', 'الملف نفسه'),
                !title.trim() && pickLang('the file title', 'اسم الملف'),
            ].filter(Boolean).join(pickLang(' · ', ' · '))}
        </p>}
        <button type="button" className="azu-btn azu-btn-primary" disabled={!ready} onClick={upload}>
            <Icon name="upload" size={15} /> {busy ? (prog || tr('adm.t.uploading')) : tr('adm.t.upload_file')}
        </button>
    </div>;
}

const FILES_PAGE = 25;

function FilesList({ grants, isSuper, files, setFiles, hasMore, onMore }: {
    hasMore?: boolean; onMore?: () => Promise<void>;
    grants: Grant[]; isSuper: boolean; files: FileRow[]; setFiles: (f: FileRow[]) => void;
}) {
    const [confirmId, setConfirmId] = React.useState(0);
    const [busyId, setBusyId] = React.useState(0);
    const [err, setErr] = React.useState('');
    const [ok, setOk] = React.useState('');
    const [q, setQ] = React.useState('');
    const [fac, setFac] = React.useState('');
    const [dep, setDep] = React.useState('');
    const [yr, setYr] = React.useState('');
    const [kind, setKind] = React.useState('');
    const [sort, setSort] = React.useState<'new' | 'old' | 'title'>('new');
    const [limit, setLimit] = React.useState(FILES_PAGE);
    const [sel, setSel] = React.useState<Set<number>>(new Set());
    const [bulkAsk, setBulkAsk] = React.useState(false);
    const [bulkBusy, setBulkBusy] = React.useState(false);
    const [editId, setEditId] = React.useState(0);

    /* رابط مشاركة بوقت انتهاء — الرابط نفسه بيتفتح من مسار في الـWorker. */
    const [shareFor, setShareFor] = React.useState(0);
    const [shareUrl, setShareUrl] = React.useState('');
    const [shareDays, setShareDays] = React.useState('7');
    const makeShare = async (id: number) => {
        setBusyId(id); setErr(''); setOk('');
        try {
            const r = await shareCreate(id, Number(shareDays));
            const base = (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.BASE_URL || '/website/';
            const url = `${location.origin}${base}share/${r.token}`;
            setShareFor(id); setShareUrl(url);
            setOk(pickLang(`Share link ready, valid until ${new Date(r.expires_at).toLocaleDateString()}.`, `رابط المشاركة جاهز، صالح لحد ${new Date(r.expires_at).toLocaleDateString()}.`));
        } catch (ex) { setErr(humanErr(ex, 'Could not create the link.')); }
        finally { setBusyId(0); }
    };
    const killShare = async (token: string) => {
        try { await shareRevoke(token); setShareFor(0); setShareUrl(''); setOk(pickLang('The link was cancelled.', 'الرابط اتلغى.')); }
        catch { setErr(pickLang('Could not cancel the link.', 'مش قادر ألغي الرابط.')); }
    };

    /* نقل ملف لدفعة تانية (كلية/قسم/سنة) — القاعدة بتتحقق من النطاق القديم والجديد. */
    const [moveId, setMoveId] = React.useState(0);
    const [moveFac, setMoveFac] = React.useState('');
    const [moveDep, setMoveDep] = React.useState('');
    const [moveYr, setMoveYr] = React.useState('');
    const startMove = (f: { id: number; faculty: string; department: string | null; year: number | null }) => {
        setMoveId(f.id); setMoveFac(f.faculty); setMoveDep(f.department || ''); setMoveYr(f.year ? String(f.year) : '');
    };
    const saveMove = async (id: number) => {
        if (!moveFac || !moveDep || !moveYr) { setErr(pickLang('Choose the faculty, the department and the year.', 'اختار الكلية والقسم والسنة.')); return; }
        setBusyId(id); setErr(''); setOk('');
        try {
            await moveFile(id, moveFac, moveDep, Number(moveYr));
            setFiles(files.map((x) => x.id === id ? { ...x, faculty: moveFac, department: moveDep, year: Number(moveYr) } : x));
            setMoveId(0);
            setOk(pickLang('The file was moved.', 'الملف اتنقل.'));
        } catch (ex) { setErr(humanErr(ex, 'Could not move the file.')); }
        finally { setBusyId(0); }
    };
    const [editVal, setEditVal] = React.useState('');
    const mine = React.useMemo(() => files.filter((f) => canManage(grants, isSuper, f.faculty, f.department, f.year)), [files, grants, isSuper]);
    const facs = [...new Set(mine.map((f) => f.faculty))];
    const deps = [...new Set(mine.filter((f) => !fac || f.faculty === fac).map((f) => f.department))];
    /* كل السنوات ظاهرة في الفلتر، مش بس اللي عندها ملفات — قائمة بتتفضّي
       لحد ما تلمس القسم كانت بتلبّس المستخدم. */
    const years = [1, 2, 3, 4];
    const needle = q.trim().toLowerCase();
    const list = React.useMemo(() => {
        const out = mine.filter((f) =>
            (!fac || f.faculty === fac) && (!dep || f.department === dep) && (!yr || String(f.year) === yr) && (!kind || f.kind === kind) &&
            (!needle || `${f.title} ${f.course_code}`.toLowerCase().includes(needle)));
        out.sort((x, y) => sort === 'title' ? x.title.localeCompare(y.title, 'ar')
            : sort === 'old' ? (x.created_at || '').localeCompare(y.created_at || '') : (y.created_at || '').localeCompare(x.created_at || ''));
        return out;
    }, [mine, fac, dep, yr, kind, needle, sort]);
    React.useEffect(() => { setLimit(FILES_PAGE); }, [fac, dep, yr, kind, needle, sort]);
    const visible = list.slice(0, limit);
    const deletable = (f: FileRow) => canDelete(grants, isSuper, f.faculty, f.department, f.year);
    const selList = list.filter((f) => sel.has(f.id) && deletable(f));
    const filtered = !!(q || fac || dep || yr || kind);

    const open = async (id: number) => {
        setErr('');
        try { await openFileTab(id); }
        catch (ex) { setErr(humanErr(ex, 'Could not open the file.')); }
    };
    /* الأرشفة بدل الحذف: الملف بيتشال من العرض ويروح سلة المحذوفات، والتخزين مابيتلمسش.
       الحذف النهائي من التخزين فعل منفصل بعد كده. */
    const remove = async (id: number) => {
        setBusyId(id); setErr(''); setOk('');
        try {
            await trashItem('file', String(id));
            setFiles(files.filter((f) => f.id !== id));
            setSel((c) => { const n = new Set(c); n.delete(id); return n; });
            setOk(pickLang('The file moved to the trash. You can restore it from there.', 'الملف راح سلة المحذوفات. تقدر ترجعه من هناك.'));
        } catch (ex) { setErr(humanErr(ex, 'Could not archive the file.')); }
        finally { setBusyId(0); setConfirmId(0); }
    };
    const removeMany = async () => {
        setBulkBusy(true); setErr(''); setOk('');
        const done: number[] = []; let fail = 0; let lastErr = '';
        for (const f of selList) {
            /* BUG-010: الحذف الجماعي كان بيمسح نهائي — بقى يروح السلة زي الحذف الفردي. */
            try { await trashItem('file', String(f.id)); done.push(f.id); }
            catch (ex) { fail++; lastErr = humanErr(ex, ''); }
        }
        const gone = new Set(done);
        setFiles(files.filter((f) => !gone.has(f.id)));
        setSel(new Set());
        setBulkBusy(false); setBulkAsk(false);
        if (done.length) setOk(plural(done.length,
            { one: 'Moved {n} file to the trash.', other: 'Moved {n} files to the trash.' },
            { one: 'الملف راح سلة المحذوفات.', two: 'الملفين راحوا السلة.', few: '{n} ملفات راحوا السلة.', many: '{n} ملف راحوا السلة.' }));
        if (fail) setErr(plural(fail,
            { one: 'Could not delete {n} file', other: 'Could not delete {n} files' },
            { one: 'مش قادر أحذف ملف واحد', two: 'مش قادر أحذف ملفين', few: 'مش قادر أحذف {n} ملفات', many: 'مش قادر أحذف {n} ملف' })
            + (lastErr ? `: ${lastErr}` : '.'));
    };
    const groupOf = (f: FileRow) => files
        .filter((g) => g.faculty === f.faculty && (g.category || 'basic') === (f.category || 'basic') && g.department === f.department && g.year === f.year && g.course_code === f.course_code && g.kind === f.kind)
        .sort((x, y) => ((x.sort_order ?? 0) - (y.sort_order ?? 0)) || (x.id - y.id));
    const move = async (f: FileRow, dir: -1 | 1) => {
        const g = groupOf(f); const i = g.findIndex((x) => x.id === f.id); const o = g[i + dir];
        if (!o) return;
        setBusyId(f.id); setErr(''); setOk('');
        try {
            /* Renumber the group 1..n so equal or zero values never block a swap. */
            const order = g.map((x) => x.id); order.splice(i, 1); order.splice(i + dir, 0, f.id);
            const next = new Map(order.map((id, k) => [id, k + 1]));
            /* One request per changed row, so a connection that drops half way used to
               leave the group half renumbered with no way back. What was already
               written is put back before the error is shown. */
            const done: FileRow[] = [];
            try {
                for (const x of g) if ((x.sort_order ?? 0) !== next.get(x.id)) { await patchFile(x.id, { sort_order: next.get(x.id) }); done.push(x); }
            } catch (e) {
                for (const x of done.reverse()) { try { await patchFile(x.id, { sort_order: x.sort_order ?? 0 }); } catch { /* best effort */ } }
                throw e;
            }
            setFiles(files.map((x) => next.has(x.id) ? { ...x, sort_order: next.get(x.id) } : x));
        } catch (ex) { setErr(humanErr(ex, 'Could not change the order.')); }
        finally { setBusyId(0); }
    };
    const saveName = async (id: number) => {
        const t = editVal.trim();
        if (!t || t.length > 200) { setErr(pickLang('A name is required (up to 200 characters).','الاسم مطلوب (لحد ٢٠٠ حرف).')); return; }
        setBusyId(id); setErr(''); setOk('');
        try { await patchFile(id, { title: t }); setFiles(files.map((x) => x.id === id ? { ...x, title: t } : x)); setEditId(0); }
        catch (ex) { setErr(humanErr(ex, 'Could not edit the name.')); }
        finally { setBusyId(0); }
    };
    const toggle = (id: number) => setSel((c) => { const n = new Set(c); if (n.has(id)) n.delete(id); else n.add(id); return n; });
    const allVisibleSel = visible.filter(deletable).length > 0 && visible.filter(deletable).every((f) => sel.has(f.id));
    const toggleAll = () => setSel((c) => {
        const n = new Set(c);
        if (allVisibleSel) visible.forEach((f) => n.delete(f.id)); else visible.filter(deletable).forEach((f) => n.add(f.id));
        return n;
    });
    const reset = () => { setQ(''); setFac(''); setDep(''); setYr(''); setKind(''); };

    return <div className="azu-admin-card" dir="auto">
        <h3 className="azu-admin-h">{pickLang('Files within your scope', 'الملفات اللي في نطاقك')} ({mine.length})</h3>
        {mine.length > 0 && <>
            <input className="azu-input" type="search" dir="auto" placeholder={tr('adm.t.search_by_file_name_or_course_code')} value={q} onChange={(e) => setQ(e.target.value)} aria-label={tr('adm.t.search_files')} />
            <div className="azu-admin-filters">
                {facs.length > 1 && <Select label={pickLang('Faculty', 'الكلية')} value={fac} onChange={(v) => { setFac(v); setDep(''); }}>
                    <option value="">{tr('adm.t.all')}</option>{facs.map((x) => <option key={x} value={x}>{facultyName(x)}</option>)}
                </Select>}
                <Select label={pickLang('Department', 'القسم')} value={dep} onChange={setDep}>
                    <option value="">{tr('adm.t.all')}</option>{deps.map((x) => <option key={x} value={x}>{deptName(x)}</option>)}
                </Select>
                <Select label={pickLang('Year', 'السنة الدراسية')} value={yr} onChange={setYr}>
                    <option value="">{tr('adm.t.all')}</option>{years.map((x) => <option key={x} value={String(x)}>{YEAR_NAMES[x]}</option>)}
                </Select>
                <Select label={pickLang('Type', 'النوع')} value={kind} onChange={setKind}>
                    <option value="">{tr('adm.t.all')}</option>{FILE_KINDS.map((k) => <option key={k.id} value={k.id}>{kindName(k.id)}</option>)}
                </Select>
                <Select label={pickLang('Order', 'الترتيب')} value={sort} onChange={(v) => setSort(v as 'new' | 'old' | 'title')}>
                    <option value="new">{tr('adm.t.newest_first')}</option><option value="old">{tr('adm.t.oldest_first')}</option><option value="title">{tr('adm.t.by_name')}</option>
                </Select>
            </div>
            <div className="azu-admin-bar">
                <span className="azu-admin-note">{filtered
                    ? `${list.length} ${pickLang('of', 'من')} ${plural(mine.length,
                        { one: '{n} file', other: '{n} files' },
                        { one: 'ملف واحد', two: 'ملفين', few: '{n} ملفات', many: '{n} ملف' })}`
                    : plural(list.length,
                        { one: '{n} file', other: '{n} files' },
                        { one: 'ملف واحد', two: 'ملفين', few: '{n} ملفات', many: '{n} ملف' })}</span>
                {filtered && <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={reset}>{tr('adm.t.clear_filters')}</button>}
                {visible.some(deletable) && <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={toggleAll}>{allVisibleSel ? pickLang('Clear selection', 'إلغاء التحديد') : pickLang('Select shown', 'حدد الظاهر')}</button>}
                {selList.length > 0 && <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" onClick={() => setBulkAsk(true)}>{pickLang(`Delete selected (${selList.length})`, `حذف المحدد (${selList.length})`)}</button>}
            </div>
        </>}
        {err && <NoteLine kind="err" text={err} onClose={() => setErr('')} />}
        {ok && <NoteLine kind="ok" text={ok} onClose={() => setOk('')} />}
        {mine.length === 0 && <p className="azu-admin-note">{tr('adm.t.no_files_yet')}</p>}
        {mine.length > 0 && list.length === 0 && <p className="azu-admin-note">{tr('adm.t.no_files_match_the_search')}</p>}
        {visible.map((f) => <div key={f.id} className="azu-admin-row">
            {deletable(f) && <input type="checkbox" className="azu-admin-checkbox" checked={sel.has(f.id)} onChange={() => toggle(f.id)} aria-label={pickLang(`Select ${f.title}`, `اختيار ${f.title}`)} />}
            <div className="azu-admin-row-main">
                {editId === f.id
                    ? <span className="azu-admin-edit">
                        <input className="azu-input" dir="auto" value={editVal} maxLength={200} onChange={(e) => setEditVal(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') void saveName(f.id); if (e.key === 'Escape') setEditId(0); }} aria-label={tr('adm.t.new_name')} autoFocus />
                        <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busyId === f.id} onClick={() => void saveName(f.id)}>{tr('adm.t.save')}</button>
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setEditId(0)}>{tr('adm.t.cancel')}</button>
                    </span>
                    : <span className="azu-admin-row-title">{f.title}</span>}
                {moveId === f.id && <span className="azu-admin-edit" style={{ flexWrap: 'wrap', gap: 6 }}>
                    <select className="azu-input" value={moveFac} onChange={(e) => { setMoveFac(e.target.value); setMoveDep(''); }} aria-label={pickLang('Faculty', 'الكلية')}>
                        {FACULTIES.map((x) => <option key={x.id} value={x.id}>{pickLang(x.en, x.ar)} — {cityLabel(x.city)}</option>)}
                    </select>
                    <select className="azu-input" value={moveDep} onChange={(e) => setMoveDep(e.target.value)} aria-label={pickLang('Department', 'القسم')}>
                        <option value="">{pickLang('Choose the department…', 'اختار القسم…')}</option>
                        {DEPARTMENTS.filter((d) => !d.onlyFaculties || d.onlyFaculties.includes(moveFac)).map((d) => <option key={d.id} value={d.id}>{pickLang(d.en, d.ar)}</option>)}
                        {programsFor(moveFac).map((pr) => <option key={pr.id} value={pr.id}>{pickLang(pr.en, pr.ar)}</option>)}
                    </select>
                    <select className="azu-input" value={moveYr} onChange={(e) => setMoveYr(e.target.value)} aria-label={pickLang('Year', 'السنة')}>
                        <option value="">{tr('adm.t.choose_the_year')}</option>
                        {[1, 2, 3, 4].map((y) => <option key={y} value={y}>{YEAR_NAMES[y]}</option>)}
                    </select>
                    <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busyId === f.id} onClick={() => void saveMove(f.id)}>{tr('adm.t.save')}</button>
                    <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setMoveId(0)}>{tr('adm.t.cancel')}</button>
                </span>}
                <span className="azu-admin-row-meta">
                {shareFor === f.id && shareUrl && <span className="azu-admin-note" dir="ltr" style={{ wordBreak: 'break-all' }}>
                    {shareUrl}{' '}
                    <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => { void navigator.clipboard?.writeText(shareUrl); }}>Copy</button>{' '}
                    <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => void killShare(shareUrl.split('/share/')[1] || '')}>{pickLang('Cancel link', 'إلغاء الرابط')}</button>
                </span>}
                    {kindName(f.kind)} · {pickLang('order', 'ترتيب')} {f.sort_order ?? 0} · {f.course_code} · {trackName(f.category || 'basic', f.department)} · {YEAR_NAMES[f.year]} · {facultyName(f.faculty)} · {fmtSize(f.size_bytes)}{f.created_at ? ` · ${fmtWhen(f.created_at)}` : ''}
                </span>
            </div>
            <div className="azu-admin-row-actions">
                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => open(f.id)} disabled={busyId === f.id}>{tr('adm.t.open')}</button>
                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => { setEditId(f.id); setEditVal(f.title); }} disabled={busyId === f.id}>{tr('adm.t.rename')}</button>
                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => startMove(f)} disabled={busyId === f.id}>{pickLang('Move', 'نقل')}</button>
                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => void makeShare(f.id)} disabled={busyId === f.id}>{pickLang('Share link', 'رابط مشاركة')}</button>
                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => void move(f, -1)} disabled={busyId === f.id} aria-label={pickLang(`Move ${f.title} up in the order`, `تحريك ${f.title} لأعلى في الترتيب`)}>↑</button>
                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => void move(f, 1)} disabled={busyId === f.id} aria-label={pickLang(`Move ${f.title} down in the order`, `تحريك ${f.title} لأسفل في الترتيب`)}>↓</button>
                {deletable(f) &&
                    <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setConfirmId(f.id)}>{tr('adm.t.delete')}</button>}
            </div>
        </div>)}
        {list.length <= visible.length && hasMore && onMore && <button type="button" className="azu-btn azu-btn-outline" onClick={() => void onMore()}>{tr('adm.t.load_older_files')}</button>}
        {list.length > visible.length && <button type="button" className="azu-btn azu-btn-outline" onClick={() => setLimit(limit + FILES_PAGE)}>{pickLang(`Show more (${list.length - visible.length} left)`, `اعرض أكتر (فاضل ${list.length - visible.length})`)}</button>}
        {confirmId !== 0 && <ConfirmDialog title={tr('adm.t.delete_the_file')} text={pickLang(`«${files.find((x) => x.id === confirmId)?.title || ''}» moves to the trash and disappears from students. You can restore it from the trash.`, `«${files.find((x) => x.id === confirmId)?.title || ''}» هيروح سلة المحذوفات ويختفي من الطلاب. تقدر ترجعه من السلة.`)}
            confirmLabel={pickLang('Move to the trash', 'انقله للسلة')} busy={busyId === confirmId} onConfirm={() => remove(confirmId)} onCancel={() => setConfirmId(0)} />}
        {bulkAsk && <ConfirmDialog title={tr('adm.t.delete_several_files')} text={plural(selList.length,
                { one: '{n} file will be permanently deleted and will not be shown to students. This cannot be undone.',
                  other: '{n} files will be permanently deleted and will not be shown to students. This cannot be undone.' },
                { one: 'ملف واحد هيتحذف نهائيًا ومش هيظهر للطلبة. الخطوة دي مفيش رجوع فيها.',
                  two: 'ملفين هيتحذفوا نهائيًا ومش هيظهروا للطلبة. الخطوة دي مفيش رجوع فيها.',
                  few: '{n} ملفات هتتحذف نهائيًا ومش هتظهر للطلبة. الخطوة دي مفيش رجوع فيها.',
                  many: '{n} ملف هيتحذف نهائيًا ومش هيظهر للطلبة. الخطوة دي مفيش رجوع فيها.' })}
            items={selList.map((f) => f.title)} moreLabel={(n) => plural(n,
                { one: 'and {n} more file', other: 'and {n} more files' },
                { one: 'وملف واحد كمان', two: 'وملفين كمان', few: 'و{n} ملفات كمان', many: 'و{n} ملف كمان' })}
            confirmLabel={pickLang(`Confirm deleting ${selList.length}`, `تأكيد حذف ${selList.length}`)} busy={bulkBusy} onConfirm={removeMany} onCancel={() => setBulkAsk(false)} />}
    </div>;
}

/* أقسام لوحة الإشراف: الأول القسم، وبعدها العناصر اللي جواه. */
const SECTION_DEFS: { id: string; ar: string; en: string; items?: { id: string; ar: string; en: string }[] }[] = [
    { id: 'academic', ar: 'أكاديمك', en: 'Academic' },
    { id: 'research', ar: 'ريسرش', en: 'Research' },
    { id: 'scholarships', ar: 'سكولارشيبس', en: 'Scholarships' },
    /* الست لجان بتيجي من نفس المصدر اللي صفحة الأنشطة بتقرا منه، عشان ميحصلش فرق. */
    { id: 'activities', ar: 'اكتيفيتيز', en: 'Activities', items: COMMITTEES.map((c) => ({ id: c.id, ar: c.ar, en: c.en })) },
    { id: 'alumni', ar: 'خريجين', en: 'Alumni' },
    /* الأدوات اللي مصطفى سمّاها + اللي عليها طلب، وأسماؤها من مساراتها الحقيقية. */
    { id: 'tools', ar: 'تولز', en: 'Tools', items: TOOLS.map((t) => ({ id: t.id, ar: t.titleAr, en: t.title })) },
];


/* تاب كل قسم: عشان التعيين يفتح التاب الصح في اللوحة من غير اختيار يدوي. */
const SECTION_TAB: Record<string, string> = {
    /* 'acad' مش 'academic': القيد admin_grants_tabs_check بيسمح بـ'acad' بس،
       فكان أي تعيين أكاديمي (كلية/قسم/دفعة) بيترفض بـ23514. */
    academic: 'acad',
    activities: 'actadm', alumni: 'alumadm', scholarships: 'sch', research: 'rescats', tools: 'tools',
};

/* تابات اللوحة اللي السوبر أدمن بيحددها لمشرف. نفس المعرّفات المستخدمة في الشريط.
   تاب «المجتمع» (سباق الدراسة) مش هنا بقصد: للمالك بس. */
export const TAB_DEFS: { group: string; groupEn: string; tabs: { id: string; ar: string; en: string }[] }[] = [
    { group: 'الرئيسية', groupEn: 'Home', tabs: [
        { id: 'overview', ar: 'نظرة عامة', en: 'Overview' },
        { id: 'stats', ar: 'لوحة الأرقام', en: 'Numbers board' },
    ] },
    { group: 'المحتوى', groupEn: 'Content', tabs: [
        { id: 'upload', ar: 'رفع ملف', en: 'File upload' },
        { id: 'files', ar: 'الملفات', en: 'Files' },
        { id: 'schedule', ar: 'رفع الجدول', en: 'Schedule upload' },
        { id: 'batch', ar: 'روابط الدفعة', en: 'Batch links' },
        { id: 'content', ar: 'محتوى الموقع', en: 'Site content' },
        { id: 'news', ar: 'الأخبار', en: 'News' },
        { id: 'opps', ar: 'الفرص', en: 'Opportunities' },
        { id: 'sch', ar: 'المنح', en: 'Scholarships' },
        { id: 'exp', ar: 'التجارب', en: 'Experiences' },
        { id: 'acad', ar: 'الأكاديميك', en: 'Academic' },
        { id: 'rescats', ar: 'تصنيفات المصادر', en: 'Resource categories' },
        { id: 'adocs', ar: 'مستندات المساعد', en: 'Assistant documents' },
    ] },
    { group: 'المجتمع', groupEn: 'Community', tabs: [
        { id: 'community', ar: 'جروبات المجتمع', en: 'Community groups' },
        { id: 'actadm', ar: 'الأنشطة الطلابية', en: 'Student activities' },
        { id: 'alumadm', ar: 'الخريجين', en: 'Graduates' },
    ] },
    { group: 'الفريق والطلبات', groupEn: 'Team and requests', tabs: [
        { id: 'admins', ar: 'إضافة مشرف', en: 'Add an admin' },
        { id: 'observers', ar: 'إضافة مراقب', en: 'Add an observer' },
        { id: 'team', ar: 'المشرفون الحاليون', en: 'Current supervisors' },
        { id: 'approvals', ar: 'الموافقات', en: 'Approvals' },
        { id: 'changes', ar: 'طلبات تغيير البيانات', en: 'Academic change requests' },
    ] },
    { group: 'الأدوات', groupEn: 'Tools', tabs: [
        { id: 'tools', ar: 'الأدوات', en: 'Tools' },
    ] },
    { group: 'النظام', groupEn: 'System', tabs: [
        { id: 'sugg', ar: 'المقترحات', en: 'Suggestions' },
        { id: 'msgs', ar: 'الرسائل', en: 'Messages' },
        { id: 'notifs', ar: 'الإشعارات', en: 'Notifications' },
        { id: 'accounts', ar: 'الحسابات', en: 'Accounts' },
        { id: 'feedback', ar: 'تقييمات المساعد', en: 'Assistant feedback' },
        { id: 'grades', ar: 'مقياس التقديرات', en: 'Grade scale' },
        { id: 'misses', ar: 'بحث بلا نتيجة', en: 'Searches with no result' },
        { id: 'trash', ar: 'سلة المحذوفات', en: 'Trash' },
        { id: 'audit', ar: 'سجل النشاط', en: 'Activity log' },
        { id: 'logins', ar: 'سجل الدخول', en: 'Sign-in log' },
    ] },
];

/* مشرف محدود: كل تابات اللوحة اللي اتحددت له. null = كل التابات (الوضع القديم). */
function allowedTabSet(grants: Grant[], myEmail: string, isRootUser: boolean): Set<string> | null {
    if (isRootUser) return null;
    const mine = grants.filter((x) => (x.email || '').toLowerCase() === myEmail);
    /* SEC-009: الحساب اللي مالوش صف جرانت مالوش تابات — نفس قاعدة has_tab في الداتابيز.
       زمان كان بيرجع null («كل التابات»)، فكان أي role=admin بلا جرانت يشوف اللوحة كلها
       والداتابيز ترفض كل نداءاته: 403 على السلة، «٠ ملف»، وعدّادات متضاربة. */
    if (mine.length === 0) return new Set<string>();
    if (mine.some((x) => x.tabs == null)) return null;
    const set = new Set<string>();
    mine.forEach((x) => (x.tabs || []).forEach((t) => set.add(t)));
    return set;
}


function TAB_LABEL(id: string): string {
    for (const g of TAB_DEFS) { const t = g.tabs.find((x) => x.id === id); if (t) return pickLang(t.en, t.ar); }
    return id;
}

/* اختيار تابات المشرف: مجمّعة زي شريط اللوحة، وcheckbox. */
function TabsPicker({ value, onChange }: { value: string[] | null; onChange: (v: string[] | null) => void }) {
    const all = TAB_DEFS.flatMap((g) => g.tabs.map((t) => t.id));
    const on = value === null ? all : value;
    const toggle = (id: string) => onChange(on.includes(id) ? on.filter((x) => x !== id) : [...on, id]);
    return <div className="azu-admin-card" dir="auto" style={{ marginTop: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <strong>{pickLang('Tabs this supervisor can open', 'التابات اللي المشرف ده يفتحها')}</strong>
            <span className="azu-admin-note" style={{ margin: 0 }}>{value === null ? pickLang('All tabs', 'كل التابات') : pickLang(`${value.length} chosen`, `${value.length} متعلم`)}</span>
            <button type="button" className={`azu-btn ${value === null ? 'azu-btn-primary' : 'azu-btn-outline'} azu-btn-sm`} onClick={() => onChange(null)}>{pickLang('All tabs', 'كل التابات')}</button>
            <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => onChange([])}>{pickLang('None', 'مسح')}</button>
        </div>
        {TAB_DEFS.map((grp) => <div key={grp.group} style={{ marginTop: 8 }}>
            <p className="azu-admin-note" style={{ margin: '6px 0' }}>{pickLang(grp.groupEn, grp.group)}</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {grp.tabs.map((t) => <label key={t.id} className="azu-check" style={{ margin: 0 }}>
                    <input type="checkbox" checked={on.includes(t.id)} onChange={() => toggle(t.id)} />
                    {pickLang(t.en, t.ar)}
                </label>)}
            </div>
        </div>)}
        <p className="azu-admin-note">{pickLang('Tabs that are not ticked do not appear for this supervisor at all, and the database refuses their calls too.', 'التابات اللي مش متعلمة مش بتظهر للمشرف ده خالص، والقاعدة بترفض نداءاتها كمان.')}</p>
        {value === null && <p className="azu-admin-note" style={{ fontWeight: 600 }}>{pickLang('This supervisor can open every tab, including any tab added later.', 'المشرف ده يقدر يفتح كل التابات، وأي تاب يتضاف بعدين كمان.')}</p>}
    </div>;
}


/* تاب «الأدوات»: هدف إشراف. القايمة بتيجي من نفس مصدر صفحة الأدوات العامة
   (tools.ts) عشان محدش يكتب لستة بالإيد تفرق عن الموقع. */
function ToolsPanel({ allowed }: { allowed: string[] | null }) {
    /* بند ١٤: مراقب أداة واحدة بيشوف أدواته بس. allowed = null معناها كل الأدوات. */
    const shown = allowed === null ? TOOLS : TOOLS.filter((t) => allowed.includes(t.id));
    return <div className="azu-admin-card" dir="auto">
        <h3 style={{ marginTop: 0 }}>{pickLang('Tools', 'الأدوات')}</h3>
        <p className="azu-admin-note">
            {allowed === null
                ? pickLang(`${TOOLS.length} tools live on the site. This list is the same source the public tools page uses.`,
                    `${TOOLS.length} أداة على الموقع. القايمة دي هي نفس المصدر اللي صفحة الأدوات العامة بتستخدمه، فمفيش أداة تظهر هناك وتغيب هنا.`)
                : pickLang(`You supervise ${shown.length} of the site's ${TOOLS.length} tools. The rest are not yours.`,
                    `انت مشرف على ${shown.length} أداة من ${TOOLS.length} على الموقع. الباقي مش بتاعك.`)}
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {shown.map((t) => <span key={t.id} className="azu-btn azu-btn-outline azu-btn-sm" style={{ cursor: 'default' }} title={t.id}>{pickLang(t.title, t.titleAr)}</span>)}
        </div>
        {allowed !== null && !shown.length && <p className="azu-admin-note" style={{ fontWeight: 600 }}>
            {pickLang('The tool assigned to you is not on the site list any more. Tell the super admin.', 'الأداة المتعيّن عليها مش موجودة في قايمة الموقع. كلّم السوبر أدمن.')}
        </p>}
    </div>;
}

function GrantsManager({ grants, reload }: { grants: Grant[]; reload: () => Promise<void> }) {
    const [email, setEmail] = React.useState('');
    /* القسم بيتختار الأول (زي ما مصطفى طلب)، والكلية/المستوى بتظهر جواه بس لو القسم أكاديمك. */
    const [section, setSection] = React.useState('academic');
    const [item, setItem] = React.useState('');
    const [scope, setScope] = React.useState<Scope>('cohort');
    const [faculty, setFaculty] = React.useState('boys-cairo');
    const [category, setCategory] = React.useState<'basic' | 'special'>('basic');
    const [department, setDepartment] = React.useState('');
    const [year, setYear] = React.useState('');
    const [perms, setPerms] = React.useState<'full' | 'upload_only'>('full');
    const [canPub, setCanPub] = React.useState(false);
    /* تابات اللوحة المسموحة للمشرف الجديد. إجباري واحدة على الأقل. */
    const [tabs, setTabs] = React.useState<string[] | null>(null);
    const [tabsEdit, setTabsEdit] = React.useState<number | null>(null);
    const [tabsDraft, setTabsDraft] = React.useState<string[] | null>(null);
    const [rmId, setRmId] = React.useState(0);
    const [busy, setBusy] = React.useState(false);
    const [err, setErr] = React.useState('');
    const [ok, setOk] = React.useState('');

    const depts = DEPARTMENTS.filter((d) => !d.onlyFaculties || d.onlyFaculties.includes(faculty));
    const tracks = category === 'special' ? programsFor(faculty) : depts;
    const SEC = SECTION_DEFS.find((x) => x.id === section)!;
    const ready = email.includes('@') && (section === 'academic'
        ? !!faculty && (scope === 'faculty' || (department && (scope === 'track' || year)))
        : (!SEC.items || !!item)) && (tabs === null || tabs.length > 0);

    /* معاينة بالاسم: بتقول بالظبط التعيين ده إيه قبل الحفظ.
       كل لغة بتاخد أسماءها: مفيش عربي جوه جملة إنجليزي ولا العكس، عشان الحروف
       ما تترتبش غلط في العرض. */
    const preview = (() => {
        const secDef = SECTION_DEFS.find((x) => x.id === section);
        if (section === 'academic') {
            const en = scope === 'faculty' ? 'whole faculty'
                : scope === 'track' ? `track ${department}` : `level ${year} in ${department}`;
            const ar = scope === 'faculty' ? 'الكلية كلها'
                : scope === 'track' ? `تراك ${department}` : `مستوى ${year} في ${department}`;
            return pickLang(`Faculty supervisor — ${en}`, `مشرف كلية — ${ar}`);
        }
        /* ٢٨ ديسمبر (بند ١٣): فرع الأنشطة اتشال — القسم ده مبقى مش موجود في الشاشة،
           فسطر «مقرر أسرة — كل اللجان» كان مستحيل الوصول له أصلًا. */
        const it = SEC.items?.find((x) => x.id === item);
        const tabEn = secDef?.en || section;
        const tabAr = secDef?.ar || section;
        return it ? pickLang(`Tab supervisor — ${tabEn} — ${it.en}`, `مشرف تاب — ${tabAr} — ${it.ar}`)
            : pickLang(`Tab supervisor — ${tabEn} (whole tab)`, `مشرف تاب — ${tabAr} (التاب كله)`);
    })();

    const add = async () => {
        if (!ready || busy) return;
        setBusy(true); setErr(''); setOk('');
        try {
            /* can_create لازم يتبع «كامل»: من غير كده أي مشرف بيتضاف من اللوحة بياخد
               can_create=false افتراضيًا، فبيشوف «حصلت مشكلة» على أي إنشاء محتوى. */
            const base = { email: email.trim().toLowerCase(), perms, tabs, can_create: perms === 'full', ...(canPublishColumn() ? { can_publish: canPub } : {}) };
            /* نوع التعيين بيتحدد من القسم: أكاديمك = مشرف كلية، الأنشطة = مقرر أسرة،
               أي تاب تاني = مشرف تاب. والتابات بتتظبط تلقائي على تاب القسم. */
            const tabId = SECTION_TAB[section] || section;
            const autoTabs = tabs && tabs.length ? tabs : [tabId];
            await addGrant((section === 'academic'
                ? { ...base, tabs: autoTabs, kind: 'faculty_admin', scope, faculty, category, section: 'academic', item: null,
                    track: scope === 'faculty' ? null : department,
                    year: scope === 'cohort' ? Number(year) : null }
                : section === 'activities'
                ? { ...base, tabs: autoTabs, kind: 'family_officer', scope: 'committee', faculty, section, committee: item || null, item: item || null, category: 'basic' as const, track: null, year: null }
                : { ...base, tabs: autoTabs, kind: 'tab_admin', scope: (item ? 'item' : 'all') as Scope, faculty: '', section, item: item || null, committee: null, category: 'basic' as const, track: null, year: null }) as any);
            setOk(`${email.trim()} was added as a supervisor.`);
            setEmail('');
            setTabs(null);
            await reload();
        } catch (ex) { setErr(humanErr(ex, 'Could not add. Try again.')); }
        finally { setBusy(false); }
    };
    const remove = async (id: number) => {
        setErr('');
        try { await removeGrant(id); await reload(); }
        catch { setErr(pickLang('Could not delete. Try again.','مش قادرين نمسح. جرّب تاني.')); }
        finally { setRmId(0); }
    };
    const enter = (e: React.KeyboardEvent) => { if (e.key === 'Enter') add(); };

    return <div className="azu-admin-card" dir="auto">
        <h3 className="azu-admin-h">{tr('adm.t.manage_supervisors')}</h3>
        <p className="azu-admin-note">{pickLang('Appoint a supervisor by email, even if they have not signed up yet; their permission applies at first sign-in.', 'عيّن مشرف بالإيميل، حتى لو لسه مسجلش؛ صلاحيته بتشتغل أول ما يدخل.')}</p>
        {/* ٢ يناير: سوبر أدمن بتابات مختارة — الخيار الرابع في نفس الشاشة. */}
        <AddScopedSuperCard onDone={() => { void reload(); }} />
        <label className="azu-field">{pickLang('Student email', 'إيميل الطالب')}
            <input className="azu-input" type="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} onKeyDown={enter} placeholder="student@example.com" />
        </label>
        {/* ٢٨ ديسمبر (بند ١+٢): «اكتيفيتيز» اتشالت من هنا — مناصب الأنشطة بتتعمل من شاشة
            المراقبين بس، عشان يبقى فيه مصدر واحد ومفيش أمين بيتضاف بصلاحية ناقصة. */}
        <Select value={section} label={pickLang('Section they will supervise', 'القسم اللي هيتشرف عليه')} onChange={(v) => { setSection(v); setItem(''); }}>
            {SECTION_DEFS.filter((x) => x.id !== 'activities').map((x) => <option key={x.id} value={x.id}>{pickLang(x.en, x.ar)}</option>)}
        </Select>
        {/* ٢٨ ديسمبر: الاسم فضل «القسم» بقرار مصطفى، والسطر ده بيوضّح إنه قسم في اللوحة. */}
        <p className="azu-admin-note" style={{ marginTop: -4 }}>{pickLang('A section of the supervision panel, not the academic department.', 'قسم في لوحة الإشراف، مش القسم الأكاديمي.')}</p>
        {section !== 'academic' && SEC.items && <Select value={item} label={pickLang('Item', 'العنصر')} onChange={setItem}>
            <option value="">{pickLang('Choose…', 'اختار…')}</option>
            {SEC.items.map((x) => <option key={x.id} value={x.id}>{pickLang(x.en, x.ar)}</option>)}
        </Select>}
        {section !== 'academic' && !SEC.items && <p className="azu-admin-note">{pickLang(`This supervisor gets the ${SEC.en} section only.`, `المشرف ده بياخد قسم «${SEC.ar}» بس.`)}</p>}
        {section === 'academic' && <LevelPicker scopes={['faculty', 'track', 'cohort']} value={scope} onChange={setScope} />}
        {section === 'academic' && <div className="azu-admin-grid">
            <Select value={faculty} label={pickLang('Faculty', 'الكلية')} onChange={(v) => { setFaculty(v); if (department && !deptListFor(v, category).some((d) => d.id === department)) setDepartment(''); }}>
                {FACULTIES.map((f) => <option key={f.id} value={f.id}>{pickLang(f.en, f.ar)} — {cityLabel(f.city)}</option>)}
            </Select>
            {scope !== 'faculty' && <Select value={category} label={pickLang('Type', 'النوع')} onChange={(v) => { const cat = v as 'basic' | 'special'; setCategory(cat); if (department && !deptListFor(faculty, cat).some((d) => d.id === department)) setDepartment(''); }}>
                <option value="basic">{tr('adm.t.core_department')}</option>
                <option value="special">{tr('adm.t.special_programme')}</option>
            </Select>}
            {scope !== 'faculty' && <Select value={department} label={category === 'special' ? pickLang('Programme', 'برنامج') : pickLang('Department', 'قسم')} onChange={setDepartment}>
                <option value="">{category === 'special' ? pickLang('Choose the programme…', 'اختار البرنامج…') : pickLang('Choose the department…', 'اختار القسم…')}</option>
                {tracks.map((d) => <option key={d.id} value={d.id}>{pickLang(d.en, d.ar)}</option>)}
            </Select>}
            {scope === 'cohort' && <Select value={year} label={pickLang('Year', 'السنة')} onChange={setYear}>
                <option value="">{tr('adm.t.choose_the_year')}</option>
                {[1, 2, 3, 4].map((y) => <option key={y} value={y}>{YEAR_NAMES[y]}</option>)}
            </Select>}
        </div>}
        {/* الصلاحيات بتتشرح حسب نوع التعيين الفعلي: مشرف الكلية/القسم/الدفعة في الأكاديمك،
            وأي قسم تاني (تاب) بياخد شرح «مشرف قسم» بدل ما كان بيوريه شرح «مشرف دفعة». */}
        {/* ٢٩ ديسمبر (بند ١٢): اختيار «كامل / رفع بس» معناه صلاحيات ملفات، ومش منطبق
            على مناصب الأنشطة ولا مشرفي التابات — القسم/المنصب هو اللي بيحدد، بنقولها
            صريح بدل ما نعرض خيارات مالهاش معنى. */}
        {section === 'academic'
            ? <PermsPicker scope={scope} value={perms} onChange={setPerms} />
            : <div className="azu-admin-permbox">
                <p className="azu-admin-note" style={{ fontWeight: 600 }}>{section === 'activities'
                    ? pickLang('The position sets the permissions — nothing to pick here.', 'المنصب هو اللي بيحدد الصلاحيات — مفيش اختيار هنا.')
                    : pickLang('This supervisor works inside this section only — no file or schedule rights.', 'المشرف ده بيشتغل جوه القسم ده بس — مفيش صلاحيات ملفات أو جداول.')}</p>
                <p className="azu-admin-note">{section === 'activities'
                    ? pickLang('Family head: publishes, edits, deletes and approves requests in every committee. Family deputy: publishes and edits. Committee secretary: publishes in his committee. Assistant secretary: sends for approval.', 'مقرر الأسرة: ينشر ويعدل ويحذف ويعتمد الطلبات في كل اللجان. مقرر مساعد: ينشر ويعدل. أمين اللجنة: ينشر في لجنته. أمين مساعد: يبعت للاعتماد.')
                    : pickLang('If the section is wrong, change it above; the position itself is set on the observer screen.', 'لو القسم غلط، عدّله من فوق؛ والمنصب نفسه بيتحدد من شاشة المراقبين.')}</p>
            </div>}
        {/* ٢٨ ديسمبر ٢٠٢٦: بلوك «التابات اللي المشرف يقدر يفتحها» اتشال من شاشة الإضافة
            بطلب مصطفى. الافتراضي زي ما كان بالحرف: `tabs` بيفضل null والتابات بتتحدد
            تلقائي على تاب القسم (SECTION_TAB) — مفيش مشرف جديد بياخد كل التابات. */}
        <label className="azu-check" style={{ marginBottom: 8 }}>
            <input type="checkbox" checked={canPub} onChange={(e) => setCanPub(e.target.checked)} />
            {pickLang('Can publish too (edit + publish)', 'يقدر ينشر كمان (تعديل + نشر)')}
        </label>
        <p className="azu-admin-note">{pickLang('Leave it off and this supervisor edits and uploads only; a super admin can give publish later.', 'لو سبتها مقفولة، المشرف ده بيعدّل ويرفع بس؛ والسوبر أدمن يقدر يديه صلاحية النشر بعدين.')}</p>
        {err && <NoteLine kind="err" text={err} onClose={() => setErr('')} />}
        {ok && <NoteLine kind="ok" text={ok} onClose={() => setOk('')} />}
        {!ready && !busy && <p className="azu-admin-err" role="alert" style={{ marginBottom: 6 }}>
            {pickLang('Still needed: ', 'لسه ناقص: ')}{[
                !email.includes('@') && pickLang('the supervisor email', 'إيميل المشرف'),
                section === 'academic' && !faculty && pickLang('faculty', 'الكلية'),
                section === 'academic' && scope !== 'faculty' && !department && pickLang('department or track', 'القسم أو التراك'),
                section === 'academic' && scope === 'cohort' && !year && pickLang('year', 'السنة'),
                !!SEC.items && !item && pickLang('the item', 'العنصر'),
            ].filter(Boolean).join(pickLang(' · ', ' · '))}
        </p>}
        {email.includes('@') && <p className="azu-admin-note" dir="auto" style={{ fontWeight: 600 }}>
            {pickLang('This will be: ', 'هيبقى: ')}{preview}
        </p>}
        <button type="button" className="azu-btn azu-btn-primary" disabled={!ready || busy} onClick={add}>
            <Icon name="user" size={15} /> {busy ? pickLang('Adding…', 'بيتضاف…') : pickLang('Add supervisor', 'إضافة مشرف')}
        </button>
        <div className="azu-admin-grants">
            {grants.map((g) => <div key={g.id} className="azu-admin-row">
                <div className="azu-admin-row-main">
                    <span className="azu-admin-row-title" dir="ltr">{g.email}</span>
                    <span className="azu-admin-row-meta">{scopeLabel(g)} · {permLabel(g.perms)}{canPublishColumn() ? ` · ${g.can_publish ? pickLang('can publish', 'يقدر ينشر') : pickLang('no publishing', 'مش بينشر')}` : ''}</span>
                    <span className="azu-admin-row-meta" dir="auto">{g.tabs == null
                        ? pickLang('All tabs (no restriction)', 'كل التابات (من غير تحديد)')
                        : `${pickLang('Tabs', 'التابات')}: ${g.tabs.map((t) => TAB_LABEL(t)).join(' · ')}`}</span>
                </div>
                <div className="azu-admin-row-actions">
                    <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={async () => {
                        setErr(''); setOk('');
                        /* BUG-002: الفحص قبل setBusy(true) — وإلا الزرار يفضل مقفول للأبد. */
                        if (!canPublishColumn()) return;
                        setBusy(true);
                        try { await setGrantPublish(g.id, !g.can_publish); await reload(); }
                        catch { setErr(pickLang('Could not change publishing. Try again.', 'مش قادرين نغيّر صلاحية النشر. جرّب تاني.')); }
                        finally { setBusy(false); }
                    }}>{g.can_publish ? pickLang('Withdraw publishing', 'اسحب صلاحية النشر') : pickLang('Allow publishing', 'اسمح بالنشر')}</button>
                    <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => {
                        setTabsEdit(g.id); setTabsDraft(g.tabs == null ? null : [...g.tabs]); setErr(''); setOk('');
                    }}>{pickLang('Change tabs', 'تعديل التابات')}</button>
                    <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setRmId(g.id)}>{tr('adm.t.remove')}</button>
                </div>
                {tabsEdit === g.id && <div className="azu-admin-card" style={{ marginTop: 10 }}>
                    <TabsPicker value={tabsDraft} onChange={setTabsDraft} />
                    <p className="azu-admin-note">{pickLang('At least one tab is required. A supervisor with no tabs can be removed instead.', 'لازم تاب واحد على الأقل. المشرف اللي مالوش تابات يتشال بدل ما يتساب فاضي.')}</p>
                    <div className="azu-admin-row-actions">
                        <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busy} onClick={async () => {
                            setErr(''); setOk('');
                            if (tabsDraft !== null && tabsDraft.length === 0) {
                                setErr(pickLang('Pick at least one tab. To keep every tab, leave the tabs unchanged.', 'اختار تاب واحد على الأقل. لو عايز تسيبه على كل التابات، سيبه زي ما هو.')); return;
                            }
                            setBusy(true);
                            try {
                                await setGrantTabs(g.id, tabsDraft);
                                setOk(pickLang('Tabs updated.', 'التابات اتحدثت.')); setTabsEdit(null); await reload();
                            } catch { setErr(pickLang('Could not change the tabs. Try again.', 'مش قادرين نغيّر التابات. جرّب تاني.')); }
                            finally { setBusy(false); }
                        }}>{pickLang('Save tabs', 'حفظ التابات')}</button>
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setTabsEdit(null)}>{pickLang('Cancel', 'إلغاء')}</button>
                    </div>
                </div>}
            </div>)}
            {grants.length === 0 && <p className="azu-admin-note">{tr('adm.t.no_supervisors_appointed_yet')}</p>}
        </div>
        {rmId !== 0 && <ConfirmDialog title={tr('adm.t.remove_an_admin')} text={pickLang(`All permissions for ${grants.find((x) => x.id === rmId)?.email || ''} will be withdrawn immediately.`, `كل صلاحيات ${grants.find((x) => x.id === rmId)?.email || ''} هتتسحب فورًا.`)}
            confirmLabel={pickLang('Confirm removal', 'تأكيد الإزالة')} onConfirm={() => remove(rmId)} onCancel={() => setRmId(0)} />}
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
    const tracks = category === 'special' ? programsFor(faculty) : depts;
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
            setOk(pickLang('The request was sent to the super admin. It is applied only after approval.','الطلب اتبعت للسوبر أدمن وبيتنفذ بعد الموافقة بس.'));
            setEmail(''); await reloadAll();
        } catch (ex) { setErr(humanErr(ex, 'Could not send the request.')); }
        finally { setBusy(false); }
    };
    const askRemove = async (id: number) => {
        setErr(''); setOk('');
        try { await requestRemove(id); setOk(pickLang('The removal request was sent to the super admin.','طلب المسح اتبعت للسوبر أدمن.')); await reloadAll(); }
        catch (ex) { setErr(humanErr(ex, 'Could not send the request.')); }
        finally { setRmId(0); }
    };

    return <div className="azu-admin-card" dir="auto">
        <h3 className="azu-admin-h">{dept ? `${pickLang('Cohort supervisors', 'مشرفو دفعة')} ${trackName(dept.category, dept.track || '')}` : pickLang('Your faculty supervisors', 'مشرفو كليتك')}</h3>
        <p className="azu-admin-note">{pickLang('Any addition or removal goes to the super admin and is applied only after approval.', 'أي إضافة أو إزالة بتروح للسوبر أدمن وبتتنفذ بعد الموافقة بس.')}</p>
        <label className="azu-field">{pickLang('New supervisor email', 'إيميل المشرف الجديد')}
            <input className="azu-input" type="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="student@example.com" />
        </label>
        {!dept && <LevelPicker scopes={['track', 'cohort']} value={scope} onChange={setScope} />}
        <div className="azu-admin-grid">
            {!dept && facultyIds.length > 1 && <Select value={faculty} label={pickLang('Faculty', 'الكلية')} onChange={(v) => { setFaculty(v); if (department && !deptListFor(v, category).some((d) => d.id === department)) setDepartment(''); }}>
                {facultyIds.map((f) => <option key={f} value={f}>{facultyName(f)}</option>)}
            </Select>}
            {!dept && <Select value={category} label={pickLang('Type', 'النوع')} onChange={(v) => { const cat = v as 'basic' | 'special'; setCategory(cat); if (department && !deptListFor(faculty, cat).some((d) => d.id === department)) setDepartment(''); }}>
                <option value="basic">{tr('adm.t.core_department')}</option>
                <option value="special">{tr('adm.t.special_programme')}</option>
            </Select>}
            {!dept && <Select value={department} label={category === 'special' ? pickLang('Programme', 'برنامج') : pickLang('Department', 'قسم')} onChange={setDepartment}>
                <option value="">{tr('adm.t.choose')}</option>
                {tracks.map((d) => <option key={d.id} value={d.id}>{pickLang(d.en, d.ar)}</option>)}
            </Select>}
            {scope === 'cohort' && <Select value={year} label={pickLang('Year', 'السنة الدراسية')} onChange={setYear}>
                <option value="">{tr('adm.t.choose_the_year')}</option>
                {[1, 2, 3, 4].map((y) => <option key={y} value={y}>{YEAR_NAMES[y]}</option>)}
            </Select>}
        </div>
        <PermsPicker scope={scope} value={perms} onChange={setPerms} />
        {err && <NoteLine kind="err" text={err} onClose={() => setErr('')} />}
        {ok && <NoteLine kind="ok" text={ok} onClose={() => setOk('')} />}
        {!ready && !busy && <p className="azu-admin-err" role="alert" style={{ marginBottom: 6 }}>
            {pickLang('Still needed: ', 'لسه ناقص: ')}{[
                !email.includes('@') && pickLang('the email', 'الإيميل'),
                !faculty && pickLang('faculty', 'الكلية'),
                (scope === 'track' || scope === 'cohort') && !department && pickLang('department or track', 'القسم أو التراك'),
                scope === 'cohort' && !year && pickLang('year', 'السنة'),
            ].filter(Boolean).join(pickLang(' · ', ' · '))}
        </p>}
        <button type="button" className="azu-btn azu-btn-primary" disabled={!ready || busy} onClick={send}>
            <Icon name="user" size={15} /> {busy ? pickLang('Sending…', 'بيتبعت…') : pickLang('Send an add request', 'ابعت طلب إضافة')}
        </button>
        <div className="azu-admin-grants">
            {mine.map((g) => <div key={g.id} className="azu-admin-row">
                <div className="azu-admin-row-main">
                    <span className="azu-admin-row-title" dir="ltr">{g.email}</span>
                    <span className="azu-admin-row-meta">{scopeLabel(g)} · {permLabel(g.perms)}</span>
                </div>
                <div className="azu-admin-row-actions">
                    {pendingRemove.has(g.email + g.track + g.year)
                        ? <span className="azu-tag">{tr('adm.t.waiting_for_approval')}</span>
                        : <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setRmId(g.id)}>{tr('adm.t.request_removal')}</button>}
                </div>
            </div>)}
            {mine.length === 0 && <p className="azu-admin-note">{tr('adm.t.no_other_supervisors_in_your_faculty')}</p>}
        </div>
        {rmId !== 0 && <ConfirmDialog title={tr('adm.t.supervisor_removal_request')} text={pickLang(`A removal request for ${grants.find((x) => x.id === rmId)?.email || ''} will be sent to the super admin and is only carried out with their approval.`, `طلب إزالة لـ ${grants.find((x) => x.id === rmId)?.email || ''} هيتبعت للسوبر أدمن ومش هيتنفذ غير بموافقته.`)}
            confirmLabel={pickLang('Send the request', 'ابعت الطلب')} onConfirm={() => askRemove(rmId)} onCancel={() => setRmId(0)} />}
    </div>;
}


type Tier = 'super' | 'faculty' | 'dept' | 'cohort' | 'committee';
/* ٢٨ ديسمبر (بند ٨): مناصب الأنشطة (مقرر/أمين/أمين مساعد) مالهاش scope من التلاتة اللي
   تحت، فمكانتش بتظهر في «المشرفون الحاليون» خالص. بقى ليها تاب رابع. */
const TIER_TXT: Record<Tier, [string, string]> = { super: ['Super admin', 'سوبر أدمن'], faculty: ['Faculty supervisors', 'مشرفو الكليات'], dept: ['Department supervisors', 'مشرفو الأقسام'], cohort: ['Cohort supervisors', 'مشرفو الدفعات'], committee: ['Activity positions', 'مناصب الأنشطة'] };
const tierLabel = (t: Tier) => pickLang(TIER_TXT[t][0], TIER_TXT[t][1]);
const AUDIT_TXT: Record<string, [string, string]> = {
    'files.insert': ['File upload', 'رفع ملف'], 'files.update': ['File edit', 'تعديل ملف'], 'files.delete': ['File deletion', 'حذف ملف'],
    'admin_grants.insert': ['Add an admin', 'إضافة مشرف'], 'admin_grants.update': ['Supervisor permission change', 'تغيير صلاحية مشرف'], 'admin_grants.delete': ['Remove an admin', 'إزالة مشرف'],
    'admin_requests.insert': ['Request sent', 'طلب اتبعت'], 'admin_requests.update': ['Request decision', 'قرار على طلب'], 'profiles.role_change': ['Super admin change', 'تغيير سوبر أدمن'],
    'profiles.academic_change': ['Academic data change', 'تغيير بيانات دراسية'],
    'sign_in': ['Sign-in', 'تسجيل دخول'], 'sign_out': ['Sign-out', 'تسجيل خروج'],
    'schedules.insert': ['Add to the timetable', 'إضافة للجدول'], 'schedules.update': ['Schedule edit', 'تعديل جدول'], 'schedules.delete': ['Schedule removal', 'حذف من الجدول'],
    'news.insert': ['News published', 'نشر خبر'], 'news.update': ['News edit', 'تعديل خبر'], 'news.delete': ['News deletion', 'حذف خبر'],
    'news.publish': ['News shown on the site', 'إظهار خبر على الموقع'], 'news.hide': ['News hidden', 'إخفاء خبر'],
    'opportunities.publish': ['Opportunity published', 'نشر فرصة'], 'opportunities.hide': ['Opportunity hidden', 'إخفاء فرصة'],
    'notifications.send': ['Notification sent', 'إرسال إشعار'],
    'experiences.update': ['Experience decision', 'قرار على تجربة'], 'experiences.delete': ['Experience deletion', 'حذف تجربة'],
    'scholarships.insert': ['Scholarship added', 'إضافة منحة'], 'scholarships.update': ['Scholarship edit', 'تعديل منحة'], 'scholarships.delete': ['Scholarship deletion', 'حذف منحة'],
    'content.insert': ['Site content added', 'إضافة محتوى موقع'], 'content.update': ['Site content edit', 'تعديل محتوى موقع'], 'content.delete': ['Site content deletion', 'حذف محتوى موقع'],
    'academic.insert': ['Course or section added', 'إضافة مقرر أو شعبة'], 'academic.update': ['Course or section edit', 'تعديل مقرر أو شعبة'], 'academic.delete': ['Course or section deletion', 'حذف مقرر أو شعبة'],
    'rescat update': ['File category edit', 'تعديل فئة ملفات'], 'rescat insert': ['File category added', 'إضافة فئة ملفات'], 'rescat delete': ['File category deletion', 'حذف فئة ملفات'],
    'opportunities.insert': ['Add an opportunity', 'إضافة فرصة'], 'opportunities.update': ['Opportunity edit', 'تعديل فرصة'], 'opportunities.delete': ['Opportunity deletion', 'حذف فرصة'],
};
/* Unknown actions fall back to a readable phrase, never the raw database key. */
const auditAr = (a: string) => { const h = AUDIT_TXT[a]; return h ? pickLang(h[0], h[1]) : a.replace(/[._]/g, ' '); };
const newsDate = (iso: string) => {
    try { return new Date(`${iso}T00:00:00`).toLocaleDateString(dateLoc(), { day: 'numeric', month: 'long', year: 'numeric' }); } catch { return iso; }
};
const fmtWhen = (iso: string) => { try { return new Date(iso).toLocaleString(dateLoc(), { dateStyle: 'medium', timeStyle: 'short' }); } catch { return ''; } };
const lastText = (m: Map<string, AuditRow> | null | undefined, email: string) => {
    if (!m) return tr('adm.t.last_activity_moments');
    const r = m.get(email.toLowerCase());
    return r ? `${tr('adm.t.last_activity')}: ${auditAr(r.action)} · ${fmtWhen(r.ts)}` : tr('adm.t.last_activity_none');
};
const TIER_SCOPE: Record<Exclude<Tier, 'super' | 'committee'>, Scope> = { faculty: 'faculty', dept: 'track', cohort: 'cohort' };
/* مناصب الأنشطة بتتعرّف بالنوع (kind='family_officer') مش بالـscope. */
const isActivityTier = (t: Tier) => t === 'committee';
/* ٢٩ ديسمبر: منصب أنشطة ممكن يتكتب بـkind='family_officer' (شاشة المراقبين) أو
   بـscope='committee' / section='activities' (المسار القديم). فلتر واحد للاتنين
   (العدّاد والقايمة) عشان ما يحصلش تعارض بين «مناصب الأنشطة (0)» والصف الموجود. */
const isActivityGrant = (g: Grant) => g.kind === 'family_officer' || g.scope === 'committee' || g.section === 'activities';

/* One list per tier. Super admin acts directly; faculty and department admins
   send requests that the super admin approves. The database enforces the rules. */
function TierList({ tier, grants, requests, isSuper, isFacultyAdmin, reloadAll, q = '', last, headingSrOnly = false }: {
    tier: Tier; grants: Grant[]; requests: AdminRequest[]; isSuper: boolean; isFacultyAdmin: boolean; reloadAll: () => Promise<void>; q?: string; last?: Map<string, AuditRow> | null; headingSrOnly?: boolean;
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
    /* صف منحة من غير إيميل كان بيوقّع التاب كله: `g.email.toLowerCase()` على undefined.
       الداتابيز المفروض ما تسمحش بده، بس الصفوف القديمة أو نقص في القراءة بيوصل. */
    const rows = tier === 'super' ? []
        : isActivityTier(tier)
        /* ٢٩ ديسمبر: منصب أنشطة ممكن يتكتب بـkind='family_officer' (شاشة المراقبين) أو
           بـscope='committee' / section='activities' (المسار القديم). الفلتر كان بيمسك
           النوع الأول بس، فالصفوف القديمة كانت بتختفي من القايمة — «مناصب الأنشطة (0)»
           مع إن الصف موجود في الداتابيز. */
        ? grants.filter((g) => isActivityGrant(g) && (!needle || (g.email || '').toLowerCase().includes(needle)))
        : grants.filter((g) => g.scope === (TIER_SCOPE as Record<string, Scope>)[tier] && (!needle || (g.email || '').toLowerCase().includes(needle)));
    const supers = (accounts || []).filter((a) => a.role === 'admin' && (!needle || (a.email || '').toLowerCase().includes(needle) || (a.full_name || '').toLowerCase().includes(needle)));
    const pending = new Set(requests.filter((r) => r.status === 'pending' && r.action === 'remove').map((r) => r.target_email + r.scope + r.track + r.year));
    /* Who may act on a row of this tier. */
    const canAct = tier === 'super' ? root : isActivityTier(tier) ? direct : direct || (tier === 'dept' && isFacultyAdmin) || (tier === 'cohort');
    const nextTier = tier === 'cohort' ? 'dept' : tier === 'dept' ? 'faculty' : 'super';
    const canPromote = tier === 'super' ? false
        : isActivityTier(tier) ? false
        : tier === 'faculty' ? root
        : tier === 'dept' ? direct
        : (direct || isFacultyAdmin);

    const run = async () => {
        if (!ask) return;
        setBusy(true); setErr(''); setOk('');
        try {
            const g = ask.g;
            if (ask.kind === 'remove') {
                if (tier === 'super') { await setSuper(ask.email || '', false); setAccounts(await listAccounts()); setOk(pickLang('The super admin permission was withdrawn.','صلاحية السوبر أدمن اتسحبت.')); }
                else if (g && direct) { await removeGrant(g.id); setOk(pickLang('The admin was removed.','المشرف اتمسح.')); }
                else if (g) { await requestRemove(g.id); setOk(pickLang('The removal request went to the super admin and applies only after their approval.','طلب المسح اتبعت للسوبر أدمن وبيتنفذ بعد موافقته بس.')); }
            } else if (g) {
                if (tier === 'faculty') { await setSuper(g.email, true); setOk(pickLang('Promoted to super admin.','اترقّى لسوبر أدمن.')); }
                else {
                    const up = { email: g.email, scope: (tier === 'cohort' ? 'track' : 'faculty') as Scope, faculty: g.faculty, category: g.category, track: tier === 'cohort' ? g.track : null, year: null, perms: 'full' as const };
                    if (direct) { await promoteGrant(g.id); setOk(pickLang('Promoted.','اترقّى.')); }
                    else { await requestAdd(up); await requestRemove(g.id); setOk(pickLang('Two requests went to the super admin: adding the higher level and removing the old one. Both apply after their approval.','طلبين اتبعتوا للسوبر أدمن: إضافة المستوى الأعلى ومسح القديم. الاتنين بيتنفذوا بعد موافقته.')); }
                }
            }
            await reloadAll();
        } catch (ex) {
            /* بند ٢: رفض المسح له رسالة صريحة، مش «تم» ولا خطأ عام. */
            const msg = String((ex as Error)?.message || '');
            setErr(msg === 'deletion_forbidden'
                ? pickLang('Removing a supervisor is for the root admin only.', 'مسح مشرف للسوبر الأساسي بس.')
                : humanErr(ex, 'Could not complete.'));
        }
        finally { setBusy(false); setAsk(null); }
    };

    return <div className="azu-admin-card" dir="auto">
        {/* With more than one tier the chips above already name the tier and its
            count, so the heading is kept for screen readers only and the panel
            does not repeat itself. */}
        <h3 className={`azu-admin-h${headingSrOnly ? ' sr-only' : ''}`}>{tierLabel(tier)}{tier === 'super' ? (accounts ? ` (${supers.length})` : '') : ` (${rows.length})`}</h3>
        {tier !== 'super' && !direct && <p className="azu-admin-note">{pickLang('Every removal or promotion goes to the super admin and applies after their approval.', 'أي إزالة أو ترقية بتروح للسوبر أدمن وبتتنفذ بعد موافقته.')}</p>}
        {err && <NoteLine kind="err" text={err} onClose={() => setErr('')} />}
        {ok && <NoteLine kind="ok" text={ok} onClose={() => setOk('')} />}
        <div className="azu-admin-grants">
            {tier === 'super' && supers.map((a) => <div key={a.id} className="azu-admin-row">
                <div className="azu-admin-row-main">
                    <span className="azu-admin-row-title">{a.full_name || 'No name'}</span>
                    <span className="azu-admin-row-meta" dir="ltr">{a.email}</span>
                    {last !== undefined && <span className="azu-admin-row-meta">{lastText(last, a.email)}</span>}
                </div>
                {root && a.email !== me && <div className="azu-admin-row-actions">
                    <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setAsk({ kind: 'remove', email: a.email })}>{tr('adm.t.remove')}</button>
                </div>}
            </div>)}
            {tier === 'super' && accounts && supers.length === 0 && <p className="azu-admin-note">{tr('adm.t.none')}</p>}
            {rows.map((g) => <div key={g.id} className="azu-admin-row">
                <div className="azu-admin-row-main">
                    <span className="azu-admin-row-title" dir="ltr">{g.email}</span>
                    <span className="azu-admin-row-meta">{scopeLabel(g)} · {permLabel(g.perms)}</span>
                    {last !== undefined && <span className="azu-admin-row-meta">{lastText(last, g.email)}</span>}
                </div>
                <div className="azu-admin-row-actions">
                    {pending.has(g.email + g.scope + g.track + g.year) ? <span className="azu-tag">{tr('adm.t.waiting_for_approval')}</span> : canAct && <>
                        {canPromote && <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setAsk({ kind: 'promote', g })}>{pickLang(`Promote to ${nextTier === 'super' ? 'super admin' : nextTier === 'faculty' ? 'a faculty admin' : 'a department admin'}`, `ترقية لـ${nextTier === 'super' ? 'سوبر أدمن' : nextTier === 'faculty' ? 'مشرف كلية' : 'مشرف قسم'}`)}</button>}
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setAsk({ kind: 'remove', g })}>{direct ? 'Remove' : 'Request removal'}</button>
                    </>}
                </div>
            </div>)}
            {tier !== 'super' && rows.length === 0 && <p className="azu-admin-note">{tr('adm.t.no_admins_in_this_list')}</p>}
        </div>
        {ask && <ConfirmDialog busy={busy}
            title={ask.kind === 'remove' ? 'Remove an admin' : 'Promote an admin'}
            text={`${ask.kind === 'remove' ? 'Remove' : 'Promotion'} ${ask.g?.email || ask.email || ''}${tier !== 'super' && !direct ? '. The request goes to the super admin and is only carried out with their approval.' : '?'}`}
            confirmLabel="Confirm" onConfirm={run} onCancel={() => setAsk(null)} />}
    </div>;
}

const reqText = (r: AdminRequest) => `${r.action === 'add' ? pickLang('Add', 'إضافة') : pickLang('Remove', 'إزالة')} ${r.target_email} — ${scopeLabel({ id: 0, email: r.target_email, scope: r.scope || 'cohort', faculty: r.faculty, category: r.category, track: r.track, year: r.year, perms: r.perms })} · ${permLabel(r.perms)}`;
const STATUS_AR = { pending: pickLang('Waiting for approval', 'مستني موافقة'), approved: pickLang('Approved', 'اتوافق عليه'), rejected: pickLang('Rejected', 'اترفض') };

type ReqKind = 'add-faculty' | 'add-track' | 'add-cohort' | 'remove';
const reqKind = (r: AdminRequest): ReqKind => r.action === 'remove' ? 'remove' : r.scope === 'faculty' ? 'add-faculty' : r.scope === 'track' ? 'add-track' : 'add-cohort';
/* Kept as both languages and read at render time: a constant resolved once at
   load would stay in the language the page was first opened in. */
const KIND_TXT: Record<ReqKind, [string, string]> = {
    'add-faculty': ['Add a faculty admin', 'إضافة مشرف كلية'],
    'add-track': ['Add a department admin', 'إضافة مشرف قسم'],
    'add-cohort': ['Add a cohort admin', 'إضافة مشرف دفعة'],
    remove: ['Remove an admin', 'إزالة مشرف'],
};
const kindLabel = (k: ReqKind) => pickLang(KIND_TXT[k][0], KIND_TXT[k][1]);

/* الموافقات: السوبر أدمن يوافق أو يرفض بعد تأكيد، مقسومة حسب نوع الطلب. مشرف الكلية يرى حالة طلباته.
   نفس الدوال (approve_request / reject_request)؛ التقسيم عرض فقط. */
function RequestsPanel({ requests, isSuper, reloadAll }: { requests: AdminRequest[]; isSuper: boolean; reloadAll: () => Promise<void> }) {
    const [dlg, setDlg] = React.useState<{ id: number; act: 'approve' | 'reject' } | null>(null);
    const [busy, setBusy] = React.useState(false);
    const [err, setErr] = React.useState('');
    const [kind, setKind] = React.useState<ReqKind | 'all'>('all');
    const [hist, setHist] = React.useState(false);
    const [sel, setSel] = React.useState<Set<number>>(new Set());
    const [bulk, setBulk] = React.useState<'approve' | 'reject' | null>(null);
    const [msg, setMsg] = React.useState('');
    const [who, setWho] = React.useState<Map<string, string>>(new Map());
    React.useEffect(() => {
        if (!isSuper) return;
        listAccounts().then((a) => setWho(new Map(a.map((x) => [x.id, x.full_name ? `${x.full_name} (${x.email})` : x.email])))).catch(() => {});
    }, [isSuper]);
    const decide = async () => {
        if (!dlg) return;
        setBusy(true); setErr('');
        try { await (dlg.act === 'approve' ? approveRequest(dlg.id) : rejectRequest(dlg.id)); await reloadAll(); setDlg(null); }
        catch (ex) { setErr(humanErr(ex, 'Could not run the decision.')); setDlg(null); }
        finally { setBusy(false); }
    };
    const target = dlg ? requests.find((r) => r.id === dlg.id) : undefined;
    const open = requests.filter((r) => r.status === 'pending');
    const decideMany = async () => {
        if (!bulk) return;
        const ids = open.filter((r) => sel.has(r.id)).map((r) => r.id);
        setBusy(true); setErr(''); setMsg('');
        let done = 0; let fail = 0; let last = '';
        for (const id of ids) {
            try { await (bulk === 'approve' ? approveRequest(id) : rejectRequest(id)); done++; }
            catch (ex) { fail++; last = humanErr(ex, ''); }
        }
        await reloadAll();
        setSel(new Set()); setBulk(null); setBusy(false);
        if (done) setMsg(bulk === 'approve'
            ? plural(done, { one: '{n} request approved.', other: '{n} requests approved.' },
                { one: 'طلب واحد اتوافق عليه.', two: 'طلبين اتوافق عليهم.', few: '{n} طلبات اتوافق عليهم.', many: '{n} طلب اتوافق عليهم.' })
            : plural(done, { one: '{n} request rejected.', other: '{n} requests rejected.' },
                { one: 'طلب واحد اترفض.', two: 'طلبين اترفضوا.', few: '{n} طلبات اترفضوا.', many: '{n} طلب اترفض.' }));
        if (fail) setErr(plural(fail,
            { one: 'Could not carry out {n} request', other: 'Could not carry out {n} requests' },
            { one: 'مش قادرين ننفذ طلب واحد', two: 'مش قادرين ننفذ طلبين', few: 'مش قادرين ننفذ {n} طلبات', many: 'مش قادرين ننفذ {n} طلب' })
            + (last ? `: ${last}` : '.'));
    };
    const kinds = (Object.keys(KIND_TXT) as ReqKind[]).filter((k) => requests.some((r) => reqKind(r) === k) || k !== 'add-faculty');
    const inView = requests.filter((r) => (hist ? r.status !== 'pending' : r.status === 'pending') && (kind === 'all' || reqKind(r) === kind));
    const countOpen = (k: ReqKind | 'all') => open.filter((r) => k === 'all' || reqKind(r) === k).length;
    return <div className="azu-admin-card" dir="auto">
        <h3 className="azu-admin-h">{isSuper ? pickLang('Approvals', 'الموافقات') : pickLang('Your requests', 'طلباتك')}</h3>
        <div className="azu-admin-chips" role="tablist" aria-label={tr('adm.t.request_status')}>
            <button type="button" className={`azu-admin-chip${!hist ? ' is-on' : ''}`} onClick={() => setHist(false)}>{pickLang('Waiting for a decision', 'مستنية قرار')} ({open.length})</button>
            <button type="button" className={`azu-admin-chip${hist ? ' is-on' : ''}`} onClick={() => setHist(true)}>{pickLang('History', 'السجل')} ({requests.length - open.length})</button>
        </div>
        <div className="azu-admin-chips" role="tablist" aria-label={tr('adm.t.request_type')}>
            <button type="button" className={`azu-admin-chip${kind === 'all' ? ' is-on' : ''}`} onClick={() => setKind('all')}>{pickLang('All', 'الكل')}{!hist ? ` (${countOpen('all')})` : ''}</button>
            {kinds.map((k) => <button key={k} type="button" className={`azu-admin-chip${kind === k ? ' is-on' : ''}`} onClick={() => setKind(k)}>{kindLabel(k)}{!hist ? ` (${countOpen(k)})` : ''}</button>)}
        </div>
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        {msg && <p className="azu-admin-ok" role="status">{msg}</p>}
        {isSuper && !hist && inView.length > 1 && <div className="azu-admin-bar">
            <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setSel((c) => inView.every((r) => c.has(r.id)) ? new Set() : new Set(inView.map((r) => r.id)))}>
                {inView.every((r) => sel.has(r.id)) ? pickLang('Clear the selection', 'إلغاء التحديد') : pickLang('Select all', 'حدد الكل')}
            </button>
            {sel.size > 0 && <>
                <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" onClick={() => setBulk('approve')}>{pickLang('Approve the selected', 'وافق على المحدد')} ({sel.size})</button>
                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setBulk('reject')}>{pickLang('Reject the selected', 'ارفض المحدد')} ({sel.size})</button>
            </>}
        </div>}
        {inView.length === 0 && <p className="azu-admin-note">{hist ? pickLang('No history in this type.', 'مفيش سجل في النوع ده.') : pickLang('No requests waiting for a decision in this type.', 'مفيش طلبات مستنية قرار في النوع ده.')}</p>}
        {inView.map((r) => <div key={r.id} className="azu-admin-row">
            {isSuper && r.status === 'pending' && <input type="checkbox" className="azu-admin-checkbox" checked={sel.has(r.id)} onChange={() => setSel((c) => { const n = new Set(c); if (n.has(r.id)) n.delete(r.id); else n.add(r.id); return n; })} aria-label={`${pickLang('select', 'تحديد')} ${r.target_email}`} />}
            <div className="azu-admin-row-main">
                <span className="azu-admin-row-title"><span className="azu-tag">{kindLabel(reqKind(r))}</span> <bdi dir="ltr">{r.target_email}</bdi></span>
                <span className="azu-admin-row-meta">{scopeLabel({ id: 0, email: r.target_email, scope: r.scope || 'cohort', faculty: r.faculty, category: r.category, track: r.track, year: r.year, perms: r.perms })} · {permLabel(r.perms)}</span>
                <span className="azu-admin-row-meta">{isSuper && who.get(r.requested_by) ? `${pickLang('Student:', 'الطالب:')} ${who.get(r.requested_by)} · ` : ''}{fmtWhen(r.created_at)} · {STATUS_AR[r.status]}</span>
            </div>
            {isSuper && r.status === 'pending' && <div className="azu-admin-row-actions">
                <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" onClick={() => setDlg({ id: r.id, act: 'approve' })}>{tr('adm.t.approve')}</button>
                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setDlg({ id: r.id, act: 'reject' })}>{tr('adm.t.reject')}</button>
            </div>}
        </div>)}
        {dlg && target && <ConfirmDialog
            title={dlg.act === 'approve' ? pickLang('Approve the request', 'الموافقة على الطلب') : pickLang('Reject the request', 'رفض الطلب')}
            text={dlg.act === 'approve' ? pickLang(`This applies at once: ${reqText(target)}`, `هيتنفذ فورًا: ${reqText(target)}`) : pickLang(`Nothing will change. The request: ${reqText(target)}`, `مش هيتغير حاجة. الطلب: ${reqText(target)}`)}
            confirmLabel={dlg.act === 'approve' ? pickLang('Confirm approval', 'تأكيد الموافقة') : pickLang('Confirm rejection', 'تأكيد الرفض')} busy={busy} onConfirm={decide} onCancel={() => setDlg(null)} />}
        {bulk && <ConfirmDialog
            title={bulk === 'approve' ? pickLang('Approve several requests', 'الموافقة على كذا طلب') : pickLang('Reject several requests', 'رفض كذا طلب')}
            text={bulk === 'approve'
                ? plural(sel.size,
                    { one: '{n} request will apply at once. Review it before confirming.', other: '{n} requests will apply at once. Review each one before confirming.' },
                    { one: 'طلب واحد هيتنفذ فورًا. راجعه قبل التأكيد.', two: 'طلبين هيتنفذوا فورًا. راجعهم قبل التأكيد.', few: '{n} طلبات هتتنفذ فورًا. راجع كل واحد قبل التأكيد.', many: '{n} طلب هيتنفذ فورًا. راجع كل واحد قبل التأكيد.' })
                : plural(sel.size,
                    { one: '{n} request will be rejected and nothing will change.', other: '{n} requests will be rejected and nothing will change.' },
                    { one: 'طلب واحد هيترفض ومش هيتغير حاجة.', two: 'طلبين هيترفضوا ومش هيتغير حاجة.', few: '{n} طلبات هتترفض ومش هيتغير حاجة.', many: '{n} طلب هيترفض ومش هيتغير حاجة.' })}
            items={inView.filter((r) => sel.has(r.id)).map((r) => `${r.target_email} — ${reqText(r)}`)} moreLabel={(n) => plural(n,
                { one: 'and {n} more request', other: 'and {n} more requests' },
                { one: 'وطلب واحد كمان', two: 'وطلبين كمان', few: 'و{n} طلبات كمان', many: 'و{n} طلب كمان' })}
            confirmLabel={bulk === 'approve' ? pickLang(`Confirm approval (${sel.size})`, `تأكيد الموافقة (${sel.size})`) : pickLang(`Confirm rejection (${sel.size})`, `تأكيد الرفض (${sel.size})`)} busy={busy} onConfirm={decideMany} onCancel={() => setBulk(null)} />}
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
    const count = (t: Tier) => t === 'super' ? null
        : isActivityTier(t) ? grants.filter(isActivityGrant).length
        : grants.filter((g) => g.scope === (TIER_SCOPE as Record<string, Scope>)[t]).length;
    return <div className="azu-flow">
        <div className="azu-admin-card" dir="auto">
            <h3 className="azu-admin-h">{tr('adm.t.team')}</h3>
            <div className="azu-admin-chips" role="tablist" aria-label={tr('adm.t.admin_level')}>
                {tiers.map((t) => <button key={t} type="button" className={`azu-admin-chip${tier === t ? ' is-on' : ''}`} onClick={() => setTier(t)}>{tierLabel(t)}{count(t) !== null ? ` (${count(t)})` : ''}</button>)}
            </div>
            <input className="azu-input" type="search" dir="auto" placeholder={tr('adm.t.search_by_email')} value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <TierList key={tier} tier={tier} grants={grants} requests={requests} isSuper={isSuper} isFacultyAdmin={isFacultyAdmin} reloadAll={reloadAll} q={q} last={isSuper ? last : undefined} headingSrOnly={tiers.length > 1} />
    </div>;
}

/* سجل النشاط (S4): للسوبر أدمن فقط. */
const csvCell = (v: unknown) => {
    let t = String(v ?? '');
    if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; // blocks spreadsheet formula injection
    return `"${t.replace(/"/g, '""')}"`;
};

/* Sign-ins by admins: who and when. Read-only, super admin only — the database
   allows only the super admin to read admin_audit and no one to write it from the client. */
function SignInPanel() {
    const [rows, setRows] = React.useState<SignInRow[] | null>(null);
    const [ready, setReady] = React.useState<boolean | null>(null);
    const [err, setErr] = React.useState('');
    React.useEffect(() => {
        let live = true;
        /* مفيش فحص للـOpenAPI: جذر /rest/v1 بيرجّع 401 «Secret API key required».
           وجود السجل نفسه هو الدليل إن التسجيل شغّال. */
        listSignIns(400).then((r) => { if (live) { setRows(r); setErr(''); setReady(true); } }).catch(() => { if (live) setErr(pickLang('Could not load the sign-in log.', 'مش قادرين نحمل سجل الدخول.')); });
        return () => { live = false; };
    }, []);
    const when = (ts: string) => { try { return new Date(ts).toLocaleString(dateLoc(), { dateStyle: 'short', timeStyle: 'short' }); } catch { return ts; } };
    return <div className="azu-admin-card" dir="auto">
        <h3 className="azu-admin-h">{tr('adm.t.admin_sign_in_log')}</h3>
        <p className="azu-admin-note">{pickLang('Every sign-in by an admin, newest first. Read only: nothing here can be edited or deleted, and only the super admin can see it.', 'كل تسجيل دخول لمشرف، الأحدث الأول. للقراءة بس: مفيش حاجة هنا تتعدل أو تتمسح، والسوبر أدمن بس اللي بيشوفها.')}</p>
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        {!rows && !err && <p className="azu-admin-note">{tr('adm.t.loading')}</p>}
        {rows && rows.length === 0 && ready === false && <p className="azu-admin-note">{tr('adm.t.sign_in_logging_isn_t_switched_on_yet')}</p>}
        {rows && rows.length === 0 && ready === true && <p className="azu-admin-note">{tr('adm.t.no_admin_sign_ins_recorded_yet')}</p>}
        {!!rows?.length && <div className="azu-admin-bar"><span className="azu-admin-note">{rows.length} {pickLang('sign-ins shown', 'تسجيل دخول ظاهر')}</span></div>}
        {(rows || []).map((r) => <div key={r.id} className="azu-admin-row">
            <div className="azu-admin-row-main">
                <span className="azu-admin-row-title" dir="ltr">{r.actor_email || '—'}</span>
                <span className="azu-admin-row-meta"><bdi dir="ltr">{when(r.ts)}</bdi></span>
                <span className="azu-admin-row-meta">{String((r.detail && r.detail.role) || '—')}{r.detail && r.detail.grants !== undefined ? ` · ${plural(r.detail.grants,
                    { one: '{n} grant', other: '{n} grants' },
                    { one: 'صلاحية واحدة', two: 'صلاحيتين', few: '{n} صلاحيات', many: '{n} صلاحية' })}` : ''}</span>
            </div>
        </div>)}
    </div>;
}

function AuditPanel() {
    const [rows, setRows] = React.useState<AuditRow[] | null>(null);
    const [err, setErr] = React.useState('');
    const [f, setF] = React.useState<'all' | 'files' | 'team' | 'sched' | 'content'>('all');
    const [dFrom, setDFrom] = React.useState('');
    const [dTo, setDTo] = React.useState('');
    const [who, setWho] = React.useState('');
    const [q, setQ] = React.useState('');
    const [lim, setLim] = React.useState(300);
    const [busy, setBusy] = React.useState(false);
    React.useEffect(() => {
        let live = true; setBusy(true);
        listAudit(lim).then((r) => { if (live) { setRows(r); setErr(''); } }).catch(() => { if (live) setErr(pickLang('Could not load the log.', 'مش قادرين نحمل السجل.')); }).finally(() => { if (live) setBusy(false); });
        return () => { live = false; };
    }, [lim]);
    const grp = (a: string) => a.startsWith('files') ? 'files' : a.startsWith('schedules') ? 'sched' : (a.startsWith('news') || a.startsWith('opportunities') || a.startsWith('content') || a.startsWith('site_content') || a.startsWith('notifications')) ? 'content' : 'team';
    /* القيم المحفوظة في السجل إنجليزي (faculty / full / pending)؛ بنعرضها بالعربي. */
    const REQ_STATUS_AR: Record<string, string> = { pending: 'قيد الانتظار', approved: 'تمت الموافقة', rejected: 'مرفوض', canceled: 'اتلغى' };
    const asGrant = (d: Record<string, any>, scope: string): Grant => ({
        id: 0, email: String(d.email || ''),
        scope: (scope === 'faculty' || scope === 'track' ? scope : 'cohort') as Scope,
        faculty: String(d.faculty || ''),
        category: (d.category === 'special' ? 'special' : 'basic'),
        track: d.track ? String(d.track) : null,
        year: d.year ? Number(d.year) : null,
        perms: (d.perms === 'upload_only' ? 'upload_only' : 'full'),
    });
    const det = (r: AuditRow) => {
        const d = r.detail as Record<string, any>;
        if (r.action.startsWith('files')) return `${d.title || ''} · ${d.course || ''} · ${d.dept || ''} ${pickLang('year', 'سنة')} ${d.year ?? ''}`;
        if (r.action.startsWith('admin_grants')) return `${d.email || ''} · ${scopeLabel(asGrant(d, String(d.scope || '')))} · ${permLabel(String(d.perms || ''))}`;
        if (r.action.startsWith('admin_requests')) return `${pickLang(String(d.action || '') === 'add' ? 'Add' : 'Remove', String(d.action || '') === 'add' ? 'إضافة' : 'إزالة')} ${d.target || ''} · ${scopeLabel(asGrant(d, String(d.scope || '')))} · ${pickLang(String(d.status || ''), REQ_STATUS_AR[String(d.status || '')] || '')}`;
        if (r.action.startsWith('news') || r.action.startsWith('opportunities')) {
            const to = String(d.to_status || '');
            const from = String(d.from_status || '');
            const chg = Array.isArray(d.changed) ? (d.changed as string[]).join('، ') : '';
            return [d.title, d.org, chg ? `${pickLang('changed', 'اتغيّر')}: ${chg}` : '', to && to !== from ? `${from || '—'} → ${to}` : ''].filter(Boolean).join(' · ');
        }
        if (r.action.startsWith('notifications')) {
            const sc = [d.faculty, d.department, d.year].filter(Boolean).join(' / ') || pickLang('everyone', 'الكل');
            return `${d.title || ''} · ${sc} · ${pickLang('recipients', 'مستلم')}: ${d.recipients ?? '—'}`;
        }
        if (r.action === 'profiles.role_change') return `${d.email || ''} : ${d.from || ''}${pickLang(' to ', ' إلى ')}${d.to || ''}`;
        /* احتياطي عام: العمليات اللي مالهاش سطر مخصص (تصنيفات، أسئلة شائعة، مقررات، منح،
           رسائل، مقترحات…) كانت بتطلع بتفاصيل فاضية — السجل يقول مين عمل إيه وامتى،
           ومش يقول على إيه. الاسم جاي من تفاصيل الصف نفسها، وإلا من الـtarget. */
        const label = [d.ar, d.en, d.name, d.title, d.q, d.topic, d.subject, d.email]
            .map((v) => (typeof v === 'string' ? v.trim() : ''))
            .find((v) => v) || '';
        const tgt = String(r.target || '').trim();
        if (label && tgt && label !== tgt) return `${label} (${tgt})`;
        return label || tgt;
    };
    const needle = q.trim().toLowerCase();
    /* تاريخ اليوم بتوقيت القاهرة، مش UTC — وإلا الصفوف بعد نص الليل بتتحسب على اليوم اللي قبله. */
    const dayFmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' });
    const day = (ts: string) => { try { return dayFmt.format(new Date(ts)); } catch { return ''; } };
    const shown = (rows || []).filter((r) => (f === 'all' || grp(r.action) === f) &&
        (!dFrom || day(r.ts) >= dFrom) && (!dTo || day(r.ts) <= dTo) &&
        (!who.trim() || (r.actor_email || '').toLowerCase().includes(who.trim().toLowerCase())) &&
        (!needle || `${auditAr(r.action)} ${det(r)} ${r.actor_email || ''}`.toLowerCase().includes(needle)));
    const exportCsv = () => {
        const head = ['Time', 'Admin', 'Operation', 'Details'];
        const body = shown.map((r) => [r.ts, r.actor_email || tr('adm.t.the_system'), auditAr(r.action), det(r)].map(csvCell).join(','));
        const blob = new Blob(['\ufeff' + [head.map(csvCell).join(','), ...body].join('\r\n')], { type: 'text/csv;charset=utf-8' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = `activity-${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    };
    return <div className="azu-admin-card" dir="auto">
        <h3 className="azu-admin-h">{tr('adm.t.activity_log')}</h3>
        <p className="azu-admin-note">{tr('adm.t.log_note').replace('{n}', String(lim))}</p>
        <input className="azu-input" type="search" dir="auto" placeholder={tr('adm.t.search_by_email_file_name_or_operation')} value={q} onChange={(e) => setQ(e.target.value)} aria-label={tr('adm.t.search_the_log')} />
        <div className="azu-admin-bar" style={{ gap: 8, flexWrap: 'wrap' }}>
            <label className="azu-admin-note">{pickLang('From', 'من')}
                <input className="azu-input" type="date" value={dFrom} onChange={(e) => setDFrom(e.target.value)} aria-label={pickLang('From date', 'من تاريخ')} />
            </label>
            <label className="azu-admin-note">{pickLang('To', 'إلى')}
                <input className="azu-input" type="date" value={dTo} onChange={(e) => setDTo(e.target.value)} aria-label={pickLang('To date', 'إلى تاريخ')} />
            </label>
            <label className="azu-admin-note">{pickLang('Admin', 'المشرف')}
                <input className="azu-input" type="search" dir="auto" placeholder={pickLang('email', 'الإيميل')} value={who} onChange={(e) => setWho(e.target.value)} aria-label={pickLang('Filter by admin email', 'فلتر بإيميل المشرف')} />
            </label>
            {(dFrom || dTo || who) ? <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => { setDFrom(''); setDTo(''); setWho(''); }}>{pickLang('Clear', 'مسح')}</button> : null}
        </div>
        <div className="azu-admin-chips">
            {([['all', 'adm.t.filter_all'], ['files', 'adm.t.filter_files'], ['content', 'adm.t.filter_content'], ['team', 'adm.t.filter_team'], ['sched', 'adm.t.filter_sched']] as const).map(([k, key]) =>
                <button key={k} type="button" className={`azu-admin-chip${f === k ? ' is-on' : ''}`} onClick={() => setF(k)}>{k === 'content' ? pickLang('Content and notifications', 'المحتوى والإشعارات') : tr(key)}</button>)}
        </div>
        <div className="azu-admin-bar">
            <span className="azu-admin-note">{tr('adm.t.actions_shown').replace('{n}', String(shown.length))}</span>
            {shown.length > 0 && <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={exportCsv}>{tr('adm.t.export_csv')}</button>}
        </div>
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        {!rows && !err && <p className="azu-admin-note">{tr('adm.t.one_moment')}</p>}
        {rows && shown.length === 0 && <p className="azu-admin-note">{needle || f !== 'all' ? pickLang('No actions match the search.', 'مفيش إجراءات مطابقة للبحث.') : pickLang('No activity recorded yet.', 'مفيش نشاط مسجل لسه.')}</p>}
        {shown.map((r) => <div key={r.id} className="azu-admin-row">
            <div className="azu-admin-row-main">
                <span className="azu-admin-row-title">{auditAr(r.action)}</span>
                <span className="azu-admin-row-meta">{det(r)}</span>
                <span className="azu-admin-row-meta"><bdi dir="ltr">{r.actor_email || tr('adm.t.the_system')}</bdi> · {fmtWhen(r.ts)}</span>
            </div>
        </div>)}
        {rows && rows.length >= lim && lim < 1000 && <button type="button" className="azu-btn azu-btn-outline" disabled={busy} onClick={() => setLim(1000)}>{busy ? pickLang('One moment…', 'لحظة…') : pickLang('Load older (up to 1000)', 'حمّل الأقدم (لحد 1000)')}</button>}
    </div>;
}

const EMPTY_NEWS: NewsInput = { news_date: '', chip: NEWS_CHIPS[0], title: '', body: '', points: [], image_key: null, image_alt: null, source_label: null, source_href: null, status: 'live', lang: 'ar' };
const todayIso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

/* إدارة الأخبار: للسوبر أدمن فقط. الإدراج والتعديل والحذف مقيّدة في قاعدة البيانات
   وفي الـ worker، وليس في الواجهة فقط. خبر STDF المدمج ثابت ولا يُعدَّل من هنا. */
function NewsAdmin() {
    const [rows, setRows] = React.useState<NewsRow[] | null>(null);
    const [err, setErr] = React.useState('');
    const [ok, setOk] = React.useState('');
    const [editId, setEditId] = React.useState<number | null>(null);
    const [open, setOpen] = React.useState(false);
    const [v, setV] = React.useState<NewsInput>({ ...EMPTY_NEWS, news_date: todayIso() });
    const [pointsText, setPointsText] = React.useState('');
    const [img, setImg] = React.useState<File | null>(null);
    const [imgPrev, setImgPrev] = React.useState('');
    const [removeImg, setRemoveImg] = React.useState(false);
    const [busy, setBusy] = React.useState(false);
    /* أخطاء الحقول: بتظهر تحت الحقل نفسه، مش في شريط فوق بس */
    const [fErr, setFErr] = React.useState<{ title?: string; date?: string; body?: string; src?: string; points?: string }>({});
    const [confirmDel, setConfirmDel] = React.useState<number | null>(null);
    const load = React.useCallback(() => listNewsAdmin().then((r) => { setRows(r); }).catch(() => setErr(pickLang('Could not load the news. Try again.','مش قادرين نحمل الأخبار. جرّب تاني.'))), []);
    React.useEffect(() => { load(); }, [load]);
    React.useEffect(() => { if (!img) { setImgPrev(''); return; } const u = URL.createObjectURL(img); setImgPrev(u); return () => URL.revokeObjectURL(u); }, [img]);

    const reset = () => { setEditId(null); setOpen(false); setV({ ...EMPTY_NEWS, news_date: todayIso() }); setPointsText(''); setImg(null); setRemoveImg(false); };
    const startNew = () => { reset(); setOpen(true); setErr(''); setOk(''); };
    const startEdit = (r: NewsRow) => {
        setEditId(r.id); setOpen(true); setErr(''); setOk('');
        setV({ news_date: r.news_date, chip: r.chip, title: r.title, body: r.body, points: r.points || [], image_key: r.image_key, image_alt: r.image_alt, source_label: r.source_label, source_href: r.source_href, status: r.status });
        setPointsText((r.points || []).join('\n')); setImg(null); setRemoveImg(false);
        if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    const pickImg = async (picked: File | null) => {
        if (!picked) { setImg(null); return; }
        /* A phone photo may be HEIC, which no browser can draw: convert it here first. */
        let f = picked;
        if (isHeic(picked)) {
            try { f = await toDisplayable(picked); }
            catch { setErr(pickLang(HEIC_FAIL_EN, HEIC_FAIL_AR)); setImg(null); return; }
        }
        const m = validateNewsImage(f);
        if (m) { setErr(m); setImg(null); return; }
        setErr(''); setImg(f); setRemoveImg(false);
    };
    const submit = async () => {
        setErr(''); setOk(''); setFErr({});
        const title = v.title.trim(), body = v.body.trim();
        const sl = (v.source_label || '').trim(), sh = (v.source_href || '').trim();
        const points = pointsText.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 12);
        const e: { title?: string; date?: string; body?: string; src?: string; points?: string } = {};
        if (title.length < 4 || title.length > 200) e.title = pickLang('The title must be 4 to 200 characters.', 'العنوان لازم يكون من ٤ لـ٢٠٠ حرف.');
        if (body.length < 10 || body.length > 4000) e.body = pickLang('The news text must be 10 to 4000 characters.', 'نص الخبر لازم يكون من ١٠ لـ٤٠٠٠ حرف.');
        if (!/^\d{4}-\d{2}-\d{2}$/.test(v.news_date)) e.date = pickLang('Choose the news date.', 'اختار تاريخ الخبر.');
        if (sl && !sh) e.src = pickLang('You wrote a source name but no link. Add the link, or clear the name.', 'كتبت اسم مصدر من غير لينك. حط اللينك، أو امسح الاسم.');
        else if (!sl && sh) e.src = pickLang('You wrote a source link but no name. Add the name, or clear the link.', 'حطيت لينك مصدر من غير اسم. حط الاسم، أو امسح اللينك.');
        else if (sh && !/^https:\/\/[^\s]{4,300}$/i.test(sh)) e.src = pickLang('The link must be a full address starting with https:// like https://example.com/page', 'اللينك لازم يكون عنوان كامل يبدأ بـhttps:// زي https://example.com/page');
        if (points.some((x) => x.length > 300)) e.points = pickLang('Each point is at most 300 characters.', 'كل نقطة ٣٠٠ حرف بالكتير.');
        if (Object.keys(e).length) {
            setFErr(e);
            setErr(pickLang('Check the highlighted fields.', 'راجع الحقول المعلّمة.'));
            return;
        }
        setBusy(true);
        let newKey: string | null = null;
        const oldKey = v.image_key;
        try {
            let key = removeImg ? null : v.image_key;
            if (img) { newKey = await uploadNewsImage(img); key = newKey; }
            const payload: NewsInput = { ...v, title, body, points, image_key: key, image_alt: key ? (v.image_alt || '').trim() || title : null, source_label: sl || null, source_href: sh || null };
            await saveNews(editId, payload);
            if (oldKey && oldKey !== key) await deleteNewsImage(oldKey);
            setOk(editId === null ? pickLang('The news item is published.', 'الخبر اتنشر.') : pickLang('The edit was saved.', 'التعديل اتحفظ.'));
            reset(); await load();
        } catch (e) {
            if (newKey) await deleteNewsImage(newKey);
            setErr(e instanceof Error && e.message && !/[A-Za-z]{6,}.*(violates|policy|constraint|row-level)/i.test(e.message) ? e.message : 'Could not save the news. Check the data and try again.');
        } finally { setBusy(false); }
    };
    const remove = async (r: NewsRow) => {
        setBusy(true); setErr(''); setOk('');
        try {
            await deleteNews(r.id);
            setOk(pickLang('The news item moved to the trash. You can restore it from there.','الخبر راح سلة المحذوفات. تقدر ترجعه من هناك.')); setConfirmDel(null); if (editId === r.id) reset(); await load();
        } catch { setErr(pickLang('Could not delete the news. Try again.','مش قادرين نمسح الخبر. جرّب تاني.')); } finally { setBusy(false); }
    };
    const curImg = img ? imgPrev : (!removeImg && v.image_key ? newsImageUrl(v.image_key) : '');

    return <div className="azu-admin-card" dir="auto">
        <h3 className="azu-admin-h">{tr('adm.t.news')}</h3>
        <p className="azu-admin-note">{pickLang('News published here appears on the home page and the news page. The built-in STDF item is fixed, stays visible and is not edited here. This page is for the super admin only.', 'الأخبار اللي بتتنشر هنا بتظهر في الصفحة الرئيسية وصفحة الأخبار. خبر STDF المدمج ثابت وبيفضل ظاهر ومش بيتعدل من هنا. الصفحة دي للسوبر أدمن بس.')}</p>
        {ok && <p className="azu-admin-ok" role="status">{ok}</p>}
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        {!open && <button type="button" className="azu-btn azu-btn-primary" onClick={startNew}>{tr('adm.t.new_news_item')}</button>}
        {open && <div className="azu-admin-newsform">
            <h4 className="azu-admin-h">{editId === null ? pickLang('New news item', 'خبر جديد') : pickLang('Edit the news item', 'تعديل الخبر')}</h4>
            <label className="azu-field">{tr('adm.t.title')}<input className="azu-input" value={v.title} maxLength={200} aria-invalid={!!fErr.title} onChange={(e) => { setV({ ...v, title: e.target.value }); if (fErr.title) setFErr({ ...fErr, title: undefined }); }} />
                {fErr.title && <span className="azu-field-err" role="alert">{fErr.title}</span>}
            </label>
            <div className="azu-admin-row2">
                <label className="azu-field">{pickLang('Type', 'النوع')}
                    <select className="azu-input" value={v.chip} onChange={(e) => setV({ ...v, chip: e.target.value })}>{NEWS_CHIPS.map((c) => <option key={c} value={c}>{pickLang(chipLabel(c), NEWS_CHIP_AR[c] || c)}</option>)}</select>
                </label>
                <label className="azu-field">{pickLang('Date', 'التاريخ')}
                    <input className="azu-input" type="date" value={v.news_date} aria-invalid={!!fErr.date} onChange={(e) => { setV({ ...v, news_date: e.target.value }); if (fErr.date) setFErr({ ...fErr, date: undefined }); }} />
                    {fErr.date && <span className="azu-field-err" role="alert">{fErr.date}</span>}
                    {!fErr.date && v.news_date && v.news_date > todayIso() && <span className="azu-field-note">{pickLang(`Scheduled: it will not appear on the site before ${v.news_date}.`, `مجدول: مش هيظهر على الموقع قبل ${v.news_date}.`)}</span>}
                </label>
                <label className="azu-field">{pickLang('Language', 'اللغة')}
                    <select className="azu-input" value={v.lang || 'ar'} onChange={(e) => setV({ ...v, lang: e.target.value })}>
                        <option value="ar">{pickLang('Arabic', 'عربي')}</option><option value="en">{pickLang('English', 'إنجليزي')}</option>
                    </select>
                    <span className="azu-field-note">{pickLang('A news item appears in the version of the language you pick.', 'الخبر بيظهر في نسخة اللغة اللي تختارها.')}</span>
                </label>
                <label className="azu-field">{pickLang('Status', 'الحالة')}
                    <select className="azu-input" value={v.status} onChange={(e) => setV({ ...v, status: e.target.value as 'live' | 'hidden' })}>
                        <option value="live">{tr('adm.t.published')}</option><option value="hidden">{tr('adm.t.hidden_draft')}</option>
                    </select>
                </label>
            </div>
            <label className="azu-field">{pickLang('News text', 'نص الخبر')}
                <textarea className="azu-input" rows={5} value={v.body} maxLength={4000} aria-invalid={!!fErr.body} onChange={(e) => { setV({ ...v, body: e.target.value }); if (fErr.body) setFErr({ ...fErr, body: undefined }); }} />
                {fErr.body && <span className="azu-field-err" role="alert">{fErr.body}</span>}
            </label>
            <label className="azu-field">{pickLang('Points (optional, one per line)', 'نقاط (اختياري، نقطة في كل سطر)')}
                <textarea className="azu-input" rows={3} value={pointsText} aria-invalid={!!fErr.points} onChange={(e) => { setPointsText(e.target.value); if (fErr.points) setFErr({ ...fErr, points: undefined }); }} />
                {fErr.points && <span className="azu-field-err" role="alert">{fErr.points}</span>}
            </label>
            <div className="azu-admin-row2">
                <label className="azu-field">{pickLang('Source name (optional)', 'اسم المصدر (اختياري)')}
                    <input className="azu-input" value={v.source_label || ''} maxLength={80} onChange={(e) => setV({ ...v, source_label: e.target.value })} />
                </label>
                <label className="azu-field">{pickLang('Source link (https, optional)', 'رابط المصدر (https، اختياري)')}
                    <input className="azu-input" dir="ltr" inputMode="url" value={v.source_href || ''} aria-invalid={!!fErr.src} onChange={(e) => { setV({ ...v, source_href: e.target.value }); if (fErr.src) setFErr({ ...fErr, src: undefined }); }} placeholder="https://example.com" />
                    {fErr.src && <span className="azu-field-err" role="alert">{fErr.src}</span>}
                </label>
            </div>
            <div className="azu-field">{pickLang('Image (optional, JPG, PNG or WebP up to 3 MB)', 'صورة (اختياري، JPG أو PNG أو WebP لحد ٣ ميجا)')}
                {curImg && <img className="azu-admin-newsimg" src={curImg} alt={tr('adm.t.image_preview')} />}
                <input className="azu-input" type="file" accept="image/jpeg,image/png,image/webp,.heic,.heif" onChange={(e) => void pickImg(e.target.files && e.target.files[0] || null)} aria-label={tr('adm.t.choose_the_news_image')} />
                {(v.image_key || img) && !removeImg && <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => { setImg(null); setRemoveImg(true); }}>{tr('adm.t.remove_the_image')}</button>}
                {curImg && <input className="azu-input" value={v.image_alt || ''} maxLength={200} placeholder={tr('adm.t.image_description_for_screen_readers')} onChange={(e) => setV({ ...v, image_alt: e.target.value })} aria-label={tr('adm.t.image_description')} />}
            </div>
            <div className="azu-admin-bar">
                <button type="button" className="azu-btn azu-btn-primary" disabled={busy} onClick={submit}>{busy ? pickLang('One moment…', 'لحظة…') : editId === null ? pickLang('Publish', 'انشر') : pickLang('Save changes', 'احفظ التعديل')}</button>
                <button type="button" className="azu-btn azu-btn-outline" disabled={busy} onClick={reset}>{tr('adm.t.cancel')}</button>
            </div>
        </div>}
        <h4 className="azu-admin-h">{tr('adm.t.current_news')}</h4>
        {!rows && !err && <p className="azu-admin-note">{tr('adm.t.one_moment')}</p>}
        {rows && rows.length === 0 && <p className="azu-admin-note">{tr('adm.t.no_news_published_from_the_panel_yet')}</p>}
        {(rows || []).map((r) => <div key={r.id} className="azu-admin-row">
            <div className="azu-admin-row-main">
                <span className="azu-admin-row-title">{r.title}</span>
                <span className="azu-admin-row-meta">{pickLang(chipLabel(r.chip), NEWS_CHIP_AR[r.chip] || r.chip)} · {newsDate(r.news_date)} · {r.status === 'live' ? pickLang('Published', 'منشور') : pickLang('Hidden', 'مخفي')} · {r.lang === 'en' ? pickLang('English', 'إنجليزي') : pickLang('Arabic', 'عربي')}{r.news_date > todayIso() ? pickLang(' · scheduled, not visible yet', ' · مجدول، مش ظاهر لسه') : ''}{r.image_key ? pickLang(' · with image', ' · مع صورة') : ''}</span>
            </div>
            <div className="azu-admin-row-actions">
                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => startEdit(r)}>{tr('adm.t.edit')}</button>
                {confirmDel === r.id
                    ? <><button type="button" className="azu-btn azu-btn-danger azu-btn-sm" disabled={busy} onClick={() => remove(r)}>{tr('adm.t.confirm_deletion')}</button>
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setConfirmDel(null)}>{tr('adm.t.cancel')}</button></>
                    : <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => setConfirmDel(r.id)}>{tr('adm.t.delete')}</button>}
            </div>
        </div>)}
    </div>;
}

/* إدارة الفرص: للسوبر أدمن فقط (RLS في قاعدة البيانات). لا تُنشر فرصة إلا بعد التحقق من مصدرها الرسمي. */
const emptyOpp = (): OppInput => ({ section: 'scholarships_training', title: '', org: '', kind: null, description: '', specialties: [], audience: null, conditions: null, opens_at: null, closes_at: null, apply_url: null, source_url: '', last_verified: todayCairo(), status: 'hidden' });
function OppAdmin() {
    const [rows, setRows] = React.useState<OppRow[] | null>(null);
    const [err, setErr] = React.useState('');
    const [ok, setOk] = React.useState('');
    const [open, setOpen] = React.useState(false);
    const [editId, setEditId] = React.useState<number | null>(null);
    const [v, setV] = React.useState<OppInput>(emptyOpp());
    const [specText, setSpecText] = React.useState('');
    const [busy, setBusy] = React.useState(false);
    const [confirmDel, setConfirmDel] = React.useState<number | null>(null);
    const load = React.useCallback(() => listOppsAdmin().then(setRows).catch(() => setErr(pickLang('Could not load the opportunities. Try again.','مش قادرين نحمل الفرص. جرّب تاني.'))), []);
    React.useEffect(() => { load(); }, [load]);
    const reset = () => { setOpen(false); setEditId(null); setV(emptyOpp()); setSpecText(''); };
    const startEdit = (r: OppRow) => { setEditId(r.id); setOpen(true); setOk(''); setErr(''); setV({ section: r.section, title: r.title, org: r.org, kind: r.kind, description: r.description, specialties: r.specialties || [], audience: r.audience, conditions: r.conditions, opens_at: r.opens_at, closes_at: r.closes_at, apply_url: r.apply_url, source_url: r.source_url, last_verified: r.last_verified, status: r.status }); setSpecText((r.specialties || []).join('، ')); };
    const clean = (x: string | null) => { const t = (x || '').trim(); return t ? t : null; };
    const submit = async () => {
        setErr(''); setOk('');
        const title = v.title.trim(), org = v.org.trim(), description = v.description.trim();
        if (title.length < 4 || title.length > 200) { setErr(pickLang('The title must be 4 to 200 characters.','العنوان لازم يكون من ٤ لـ٢٠٠ حرف.')); return; }
        if (org.length < 2 || org.length > 160) { setErr(pickLang('The organisation name must be 2 to 160 characters.','اسم الجهة لازم يكون من ٢ لـ١٦٠ حرف.')); return; }
        if (description.length < 10 || description.length > 4000) { setErr(pickLang('The description must be 10 to 4000 characters.','الوصف لازم يكون من ١٠ لـ٤٠٠٠ حرف.')); return; }
        const apply = clean(v.apply_url), source = (v.source_url || '').trim();
        if (!isHttps(source)) { setErr(pickLang('The official source link is required and must start with https://','لينك المصدر الرسمي مطلوب ولازم يبدأ بـhttps://')); return; }
        if (apply && !isHttps(apply)) { setErr(pickLang('The application link must start with https://','لينك التقديم لازم يبدأ بـhttps://')); return; }
        if (v.opens_at && v.closes_at && v.closes_at < v.opens_at) { setErr(pickLang('The closing date is before the start date.','تاريخ الإغلاق قبل تاريخ البداية.')); return; }
        if (!/^\d{4}-\d{2}-\d{2}$/.test(v.last_verified)) { setErr(pickLang('Choose the last verification date.','اختار تاريخ آخر تحقق.')); return; }
        const specialties = specText.split(/[,،\n]/).map((x) => x.trim()).filter(Boolean).slice(0, 20);
        const payload: OppInput = { ...v, title, org, description, specialties, kind: clean(v.kind), audience: clean(v.audience), conditions: clean(v.conditions), opens_at: v.opens_at || null, closes_at: v.closes_at || null, apply_url: apply, source_url: source };
        setBusy(true);
        try { await saveOpp(editId, payload); setOk(editId === null ? pickLang('The opportunity was added.', 'الفرصة اتضافت.') : pickLang('The edit was saved.', 'التعديل اتحفظ.')); reset(); await load(); }
        catch { setErr(pickLang('Could not save the opportunity. Check the data and try again.','مش قادرين نحفظ الفرصة. راجع البيانات وجرّب تاني.')); } finally { setBusy(false); }
    };
    const remove = async (r: OppRow) => {
        setBusy(true); setErr(''); setOk('');
        try { await deleteOpp(r.id); setOk(pickLang('The opportunity was deleted.','الفرصة اتمسحت.')); setConfirmDel(null); if (editId === r.id) reset(); await load(); }
        catch { setErr(pickLang('Could not delete the opportunity. Try again.','مش قادرين نمسح الفرصة. جرّب تاني.')); } finally { setBusy(false); }
    };
    const preview = oppState(v);
    return <div className="azu-admin-panel">
        <h3 className="azu-admin-h">{tr('adm.t.opportunities')}</h3>
        <p className="azu-admin-note">{pickLang('Do not publish an opportunity until you have verified its official source. The status (open, closing soon, closed, soon) is computed automatically from the dates. An opportunity with no documented closing date shows "Check the source".', 'ماتنشرش فرصة قبل ما تتأكد من مصدرها الرسمي. الحالة (مفتوح، بيقفل قريب، مقفول، قريب) بتتحسب تلقائي من التواريخ. الفرصة اللي مفيهاش تاريخ إغلاق موثّق بتظهر «راجع المصدر».')}</p>
        {ok && <p className="azu-admin-ok" role="status">{ok}</p>}
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        {!open && <button type="button" className="azu-btn azu-btn-primary" onClick={() => { setOpen(true); setOk(''); setErr(''); setV(emptyOpp()); setSpecText(''); setEditId(null); }}>{tr('adm.t.new_opportunity')}</button>}
        {open && <div className="azu-admin-newsform">
            <h4 className="azu-admin-h">{editId === null ? 'New opportunity' : 'Edit the opportunity'}</h4>
            <div className="azu-admin-row2">
                <label className="azu-field">Section
                    <select className="azu-input" value={v.section} onChange={(e) => setV({ ...v, section: e.target.value as OppRow['section'] })}>{OPP_SECTIONS.map((s) => <option key={s.id} value={s.id}>{s.ar}</option>)}</select>
                </label>
                <label className="azu-field">Publication
                    <select className="azu-input" value={v.status} onChange={(e) => setV({ ...v, status: e.target.value as OppRow['status'] })}><option value="published">{tr('adm.t.published')}</option><option value="hidden">{tr('adm.t.hidden_draft')}</option><option value="pending">{pickLang('Waiting for approval', 'بانتظار الموافقة')}</option></select>
                </label>
            </div>
            <label className="azu-field">{tr('adm.t.title')}<input className="azu-input" value={v.title} maxLength={200} onChange={(e) => setV({ ...v, title: e.target.value })} /></label>
            <div className="azu-admin-row2">
                <label className="azu-field">{tr('adm.t.organisation')}<input className="azu-input" value={v.org} maxLength={160} onChange={(e) => setV({ ...v, org: e.target.value })} /></label>
                <label className="azu-field">{tr('adm.t.type_optional')}<input className="azu-input" value={v.kind || ''} maxLength={60} onChange={(e) => setV({ ...v, kind: e.target.value })} placeholder={tr('adm.t.scholarship_training_competition')} /></label>
            </div>
            <label className="azu-field">{tr('adm.t.description')}<textarea className="azu-input" rows={4} value={v.description} maxLength={4000} onChange={(e) => setV({ ...v, description: e.target.value })} /></label>
            <label className="azu-field">{tr('adm.t.target_specialisations_comma_separated')}<input className="azu-input" value={specText} onChange={(e) => setSpecText(e.target.value)} /></label>
            <div className="azu-admin-row2">
                <label className="azu-field">{tr('adm.t.target_group')}<input className="azu-input" value={v.audience || ''} maxLength={200} onChange={(e) => setV({ ...v, audience: e.target.value })} /></label>
            </div>
            <label className="azu-field">{tr('adm.t.conditions')}<textarea className="azu-input" rows={3} value={v.conditions || ''} maxLength={2000} onChange={(e) => setV({ ...v, conditions: e.target.value })} /></label>
            <div className="azu-admin-row2">
                <label className="azu-field">{tr('adm.t.applications_open_optional')}<input className="azu-input" type="date" value={v.opens_at || ''} onChange={(e) => setV({ ...v, opens_at: e.target.value || null })} /></label>
                <label className="azu-field">{tr('adm.t.deadline_leave_empty_if_not_documented')}<input className="azu-input" type="date" value={v.closes_at || ''} onChange={(e) => setV({ ...v, closes_at: e.target.value || null })} /></label>
                <label className="azu-field">{tr('adm.t.last_verification_of_the_source')}<input className="azu-input" type="date" value={v.last_verified} onChange={(e) => setV({ ...v, last_verified: e.target.value })} /></label>
            </div>
            <label className="azu-field">{tr('adm.t.application_link_https_optional')}<input className="azu-input" dir="ltr" inputMode="url" value={v.apply_url || ''} onChange={(e) => setV({ ...v, apply_url: e.target.value })} placeholder="https://" /></label>
            <label className="azu-field">{tr('adm.t.official_source_link_https_required')}<input className="azu-input" dir="ltr" inputMode="url" value={v.source_url} onChange={(e) => setV({ ...v, source_url: e.target.value })} placeholder="https://" /></label>
            <p className="azu-admin-note" role="status">{tr('adm.t.status_computed_now')}<b>{pickLang(OPP_STATE_AR[preview], OPP_STATE_AR2[preview])}</b></p>
            <div className="azu-admin-bar">
                <button type="button" className="azu-btn azu-btn-primary" disabled={busy} onClick={submit}>{busy ? pickLang('One moment…', 'لحظة…') : editId === null ? pickLang('Add', 'أضف') : pickLang('Save changes', 'احفظ التعديل')}</button>
                <button type="button" className="azu-btn azu-btn-outline" disabled={busy} onClick={reset}>{tr('adm.t.cancel')}</button>
            </div>
        </div>}
        <h4 className="azu-admin-h">{tr('adm.t.current_opportunities')}</h4>
        {!rows && !err && <p className="azu-admin-note">{tr('adm.t.one_moment')}</p>}
        {rows && rows.length === 0 && <p className="azu-admin-note">{tr('adm.t.no_opportunities_yet')}</p>}
        {(rows || []).map((r) => <div key={r.id} className="azu-admin-row">
            <div className="azu-admin-row-main">
                <span className="azu-admin-row-title">{r.title}</span>
                <span className="azu-admin-row-meta">{pickLang(OPP_SECTIONS.find((s) => s.id === r.section)?.en || '', OPP_SECTION_AR[r.section] || '')} · {r.org} · {pickLang(OPP_STATE_AR[oppState(r)], OPP_STATE_AR2[oppState(r)])} · {r.status === 'published' ? pickLang('Published', 'منشور') : r.status === 'pending' ? pickLang('Waiting for approval (posted by a graduate)', 'بانتظار الموافقة (من خريج)') : pickLang('Hidden', 'مخفي')}</span>
            </div>
            <div className="azu-admin-row-actions">
                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => startEdit(r)}>{tr('adm.t.edit')}</button>
                {confirmDel === r.id
                    ? <><button type="button" className="azu-btn azu-btn-danger azu-btn-sm" disabled={busy} onClick={() => remove(r)}>{tr('adm.t.confirm_deletion')}</button>
                        <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => setConfirmDel(null)}>{tr('adm.t.cancel')}</button></>
                    : <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busy} onClick={() => setConfirmDel(r.id)}>{tr('adm.t.delete')}</button>}
            </div>
        </div>)}
    </div>;
}


/* لوحة الأرقام: الكليات الأربعة بالترتيب، وأقسام كل كلية، والثمان برامج، وعدد
   الطلبة من جوه ومن بره، والخريجين والأساتذة وأولياء الأمور — كلها من profiles. */
const IDENTITY_AR: { id: string; ar: string; en: string }[] = [
    { id: 'student_azhar', ar: 'طالب في علوم الأزهر', en: 'Al-Azhar science student' },
    { id: 'student_other', ar: 'طالب في علوم من بره الأزهر', en: 'Science student elsewhere' },
    { id: 'alumni_azhar', ar: 'خريج أزهري', en: 'Al-Azhar graduate' },
    { id: 'alumni_other', ar: 'خريج مش أزهري', en: 'Graduate elsewhere' },
    { id: 'parent', ar: 'ولي أمر', en: 'Parent' },
    { id: 'professor', ar: 'أستاذ جامعي', en: 'University professor' },
];


function StatsBoard() {
    useLang();
    const L = pickLang;
    const [rows, setRows] = React.useState<StatRow[] | null>(null);
    const [err, setErr] = React.useState('');
    React.useEffect(() => { adminStats().then(setRows).catch(() => setErr(L('The numbers could not be loaded. Try again.', 'مش قادر أحمّل الأرقام. جرّب تاني.'))); }, []);
    if (err) return <p className="azu-admin-err" role="alert">{err}</p>;
    if (!rows) return <p className="azu-admin-note">{L('Loading…', 'بيحمّل…')}</p>;
    /* الحسابات القديمة اتسجلت بـ'student' قبل ما الماهية الستة تتحدد — بتتحسب طالب أزهري. */
    const typeOf = (r: { account_type?: string | null }) => (!r.account_type || r.account_type === 'student' ? 'student_azhar' : r.account_type);
    const byType = (id: string) => rows.filter((r) => typeOf(r) === id).length;
    const inside = rows.filter((r) => typeOf(r) === 'student_azhar');
    const facRows = (fid: string) => rows.filter((r) => r.faculty === fid);
    const deptCount = (fid: string, did: string) => rows.filter((r) => r.faculty === fid && r.department === did).length;
    return <>
        <div className="azu-admin-card">
            <h3 className="azu-admin-h">{L('Accounts by identity', 'الحسابات حسب الماهية')}</h3>
            <div className="azu-admin-bars">
                {IDENTITY_AR.map((k) => {
                    const n = byType(k.id);
                    const pct = rows.length ? Math.round((n / rows.length) * 100) : 0;
                    return <React.Fragment key={k.id}>
                    <div className="azu-admin-bar-row">
                        <span className="azu-admin-bar-label">{L(k.en, k.ar)}</span>
                        <span className="azu-admin-bar-track"><span className="azu-admin-bar-fill" style={{ width: `${pct}%` }} /></span>
                        <b className="azu-admin-badge">{n}</b>
                    </div>
                    </React.Fragment>;
                })}
                <div className="azu-admin-bar-row">
                    <span className="azu-admin-bar-label">{L('Total accounts', 'إجمالي الحسابات')}</span>
                    <span className="azu-admin-bar-track"><span className="azu-admin-bar-fill" style={{ width: '100%' }} /></span>
                    <b className="azu-admin-badge">{rows.length}</b>
                </div>
            </div>
        </div>
        {FACULTIES.map((f) => {
            const inFac = facRows(f.id);
            return <div className="azu-admin-card" key={f.id}>
                <h3 className="azu-admin-h">{pickLang(f.en, f.ar)} - {cityLabel(f.city)}</h3>
                <p className="azu-admin-note">{L(`${inFac.length} accounts`, `${inFac.length} حساب`)}{inFac.length ? ` · ${L(`${inFac.filter((r) => typeOf(r) === 'student_azhar').length} Al-Azhar students`, `${inFac.filter((r) => typeOf(r) === 'student_azhar').length} طالب أزهري`)}` : ''}</p>
                <div className="azu-admin-bars">
                    {DEPARTMENTS.filter((d) => !d.onlyFaculties || d.onlyFaculties.includes(f.id)).map((d) => {
                        const n = deptCount(f.id, d.id);
                        const pct = inFac.length ? Math.round((n / inFac.length) * 100) : 0;
                        return <div className="azu-admin-bar-row" key={d.id}>
                            <span className="azu-admin-bar-label">{L(d.en, d.ar)}</span>
                            <span className="azu-admin-bar-track"><span className="azu-admin-bar-fill" style={{ width: `${pct}%` }} /></span>
                            <b className="azu-admin-badge">{n}</b>
                        </div>;
                    })}
                    {programsFor(f.id).map((pr) => {
                        const n = deptCount(f.id, pr.id);
                        const pct = inFac.length ? Math.round((n / inFac.length) * 100) : 0;
                        return <div className="azu-admin-bar-row" key={pr.id}>
                            <span className="azu-admin-bar-label">{L(pr.en, pr.ar)}</span>
                            <span className="azu-admin-bar-track"><span className="azu-admin-bar-fill" style={{ width: `${pct}%` }} /></span>
                            <b className="azu-admin-badge">{n}</b>
                        </div>;
                    })}
                </div>
            </div>;
        })}
        <p className="azu-admin-note">{L('Counts come from the accounts table (profiles). A student who has not picked a faculty yet counts in the identity totals only.', 'الأرقام من جدول الحسابات (profiles). الطالب اللي لسه مختارش كلية بيتحسب في إجمالي الماهية بس.')}</p>
    </>;
}


/* مقياس التقديرات: السوبر أدمن بيعدّل النسبة الدنيا ونقاط كل تقدير، والحاسبة بتقرا
   من الجدول على طول. الترتيب من الأعلى للأقل، والحفظ بيتم صف صف. */
function GradeScaleAdmin() {
    useLang();
    const L = pickLang;
    const [rows, setRows] = React.useState<GradeRow[] | null>(null);
    const [err, setErr] = React.useState('');
    const [ok, setOk] = React.useState('');
    const [busy, setBusy] = React.useState(false);
    const load = React.useCallback(() => { listGradeScale().then(setRows).catch(() => setErr(L('The grade scale could not be loaded.', 'مش قادر أحمّل مقياس التقديرات.'))); }, []);
    React.useEffect(() => { load(); }, [load]);
    const setRow = (letter: string, patch: Partial<GradeRow>) => setRows((rs) => (rs || []).map((r) => (r.letter === letter ? { ...r, ...patch } : r)));
    const save = async () => {
        if (!rows || busy) return;
        const bad = rows.find((r) => !Number.isFinite(Number(r.pts)) || Number(r.pts) < 0 || Number(r.pts) > 4 || !Number.isFinite(Number(r.min_pct)) || Number(r.min_pct) < 0 || Number(r.min_pct) > 100);
        if (bad) { setOk(''); setErr(L('Every grade needs points between 0 and 4 and a percentage between 0 and 100.', 'كل تقدير محتاج نقاط بين 0 و4 ونسبة بين 0 و100.')); return; }
        setBusy(true); setErr(''); setOk('');
        try {
            await saveGradeScale(rows.map((r) => ({ letter: r.letter, pts: Number(r.pts), min_pct: Number(r.min_pct) })));
            setOk(L('Saved. The calculator now reads these numbers.', 'اتحفظ. الحاسبة بقت بتقرا الأرقام دي.'));
            load();
        } catch { setErr(L('Could not save. Try again.', 'مش قادر أحفظ. جرّب تاني.')); }
        finally { setBusy(false); }
    };
    if (err && !rows) return <p className="azu-admin-err" role="alert">{err}</p>;
    if (!rows) return <p className="azu-admin-note">{L('Loading…', 'بيحمّل…')}</p>;
    return <div className="azu-admin-card">
        <h3 className="azu-admin-h">{L('Grade scale', 'مقياس التقديرات')}</h3>
        <p className="azu-admin-note">{L('The lowest percentage for each grade and its points. The academic calculator reads this table; saving here changes it for every student.', 'أقل نسبة لكل تقدير ونقاطه. الحاسبة الأكاديمية بتقرا الجدول ده، والحفظ هنا بيغيّره لكل الطلبة.')}</p>
        <div className="azu-admin-grid">
            {rows.map((r) => <div key={r.letter} style={{ display: 'grid', gridTemplateColumns: '56px 1fr 1fr', gap: 8, alignItems: 'center', marginBottom: 6 }}>
                <b>{r.letter}</b>
                <label className="azu-field" style={{ margin: 0 }}>{L('Points', 'النقاط')}
                    <input className="azu-input" type="number" min="0" max="4" step="0.1" value={r.pts} onChange={(e) => setRow(r.letter, { pts: e.target.value as unknown as number })} />
                </label>
                <label className="azu-field" style={{ margin: 0 }}>{L('From %', 'من %')}
                    <input className="azu-input" type="number" min="0" max="100" step="1" value={r.min_pct} onChange={(e) => setRow(r.letter, { min_pct: e.target.value as unknown as number })} />
                </label>
            </div>)}
        </div>
        {err && <NoteLine kind="err" text={err} onClose={() => setErr('')} />}
        {ok && <NoteLine kind="ok" text={ok} onClose={() => setOk('')} />}
        <button type="button" className="azu-btn azu-btn-primary" disabled={busy} onClick={save}>{busy ? L('Saving…', 'بيحفظ…') : L('Save the scale', 'احفظ المقياس')}</button>
    </div>;
}


/* تقرير البحث من غير نتيجة: أكتر الكلمات اللي الطلبة دوّروا عليها ومالقوش حاجة. */

function OverviewPanel({ role, g, files, mineFiles, isSuper, isFacultyAdmin, facultyIds, requests, reload, go, canTab }: {
    role: string; g: Grant[]; files: FileRow[]; mineFiles: FileRow[]; isSuper: boolean; isFacultyAdmin: boolean; facultyIds: string[];
    requests: AdminRequest[]; reload: () => Promise<void>; go: (t: Tab) => void;
    /* تاب مسموح للمشرف ده؟ التابات الممنوعة مش بتتعرض، حتى الاختصارات. */
    canTab: (t: string) => boolean;
}) {
    const [audit, setAudit] = React.useState<AuditRow[] | null>(null);
    const [spin, setSpin] = React.useState(false);
    const [stamp, setStamp] = React.useState(() => Date.now());
    const [ov, setOv] = React.useState<OverviewCounts | null>(null);
    React.useEffect(() => { if (isSuper) listAudit(6).then(setAudit).catch(() => setAudit([])); }, [isSuper, stamp]);
    /* بند ٩: الأرقام من القاعدة؛ لو الدالة مش موجودة بنرجع لحساب المتصفح. */
    React.useEffect(() => { adminOverview().then(setOv).catch(() => setOv(null)); }, [stamp]);
    const refresh = async () => { setSpin(true); try { await reload(); } finally { setStamp(Date.now()); setSpin(false); } };
    const pendingList = requests.filter((r) => r.status === 'pending');
    const pending = pendingList.length;
    const oldest = pendingList.reduce((m, r) => Math.min(m, new Date(r.created_at).getTime() || m), Date.now());
    const oldDays = pending ? Math.floor((Date.now() - oldest) / 86400000) : 0;
    const week = ov ? ov.files_week : mineFiles.filter((f) => f.created_at && Date.now() - new Date(f.created_at).getTime() < 7 * 86400000).length;
    const teamCount = ov ? ov.team : (isSuper ? g.length : g.filter((x) => facultyIds.includes(x.faculty) && x.scope !== 'faculty').length);
    const scopeCount = ov ? ov.files_scope : mineFiles.length;
    const showFileStats = canTab('files') || canTab('upload') || canTab('schedule');
    const byKind = ov
        ? ov.by_kind.map((k) => ({ label: kindName(k.kind), n: k.n }))
        : FILE_KINDS.map((k) => ({ label: kindName(k.id), n: mineFiles.filter((f) => f.kind === k.id).length })).filter((x) => x.n > 0);
    const facMap = new Map<string, number>();
    mineFiles.forEach((f) => facMap.set(f.faculty, (facMap.get(f.faculty) || 0) + 1));
    const byFac = ov
        ? ov.by_faculty.map((x) => ({ label: facultyName(x.faculty), n: x.n }))
        : [...facMap.entries()].map(([id, n]) => ({ label: facultyName(id), n })).sort((a, b) => b.n - a.n);
    const maxK = Math.max(1, ...byKind.map((x) => x.n));
    const maxF = Math.max(1, ...byFac.map((x) => x.n));
    const recent = [...mineFiles].sort((a, b) => (b.created_at || '').localeCompare(a.created_at || '')).slice(0, 5);
    const Bars = ({ rows, max }: { rows: { label: string; n: number }[]; max: number }) => <div className="azu-admin-bars">
        {rows.map((r) => <div key={r.label} className="azu-admin-bar-row">
            <span className="azu-admin-bar-label">{r.label}</span>
            <span className="azu-admin-bar-track" aria-hidden="true"><span className="azu-admin-bar-fill" style={{ width: `${Math.max(4, (r.n / max) * 100)}%` }} /></span>
            <strong>{r.n}</strong>
        </div>)}
    </div>;
    return <>
        <div className="azu-admin-card" dir="auto">
            <div className="azu-admin-headrow">
                <h3 className="azu-admin-h">{tr('adm.t.welcome')} {role}</h3>
                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={refresh} disabled={spin}>{spin ? tr('adm.t.updating') : tr('adm.t.update_data')}</button>
            </div>
            {/* بند ١١: الأرقام تتبع نطاق الجرانت. صاحب منصب أنشطة مالوش ملفات مقررات،
                فمايشوفش «٣ ملف جوه نطاقك» و«٠ مرفوع في آخر ٧ أيام» وهي أرقام مالهاش معنى له. */}
            {/* بند ٤+٥: كل رقم مكتوب جنبه بيعدّ إيه، وبنفس قواعد الجمع المركزية (plural.ts)،
                ومن نفس المصدر اللي التاب اللي جنبه بيقرأ منه. */}
            <div className="azu-admin-stats">
                {showFileStats && <div className="azu-admin-stat"><strong>{plural(scopeCount,
                    { one: '{n} file', other: '{n} files' }, { zero: 'مفيش ملفات', one: 'ملف واحد', two: 'ملفين', few: '{n} ملفات', many: '{n} ملف' })}</strong><span>{pickLang('within your scope', 'جوه نطاقك')}</span></div>}
                {showFileStats && <div className="azu-admin-stat"><strong>{plural(week,
                    { one: '{n} file', other: '{n} files' }, { zero: 'مفيش ملفات', one: 'ملف واحد', two: 'ملفين', few: '{n} ملفات', many: '{n} ملف' })}</strong><span>{pickLang('uploaded in the last 7 days', 'اترفعت في آخر 7 أيام')}</span></div>}
                {(isSuper || isFacultyAdmin) && <div className="azu-admin-stat"><strong>{plural(teamCount,
                    { one: '{n} supervisor', other: '{n} supervisors' }, { one: 'مشرف واحد', two: 'مشرفين', few: '{n} مشرفين', many: '{n} مشرف' })}</strong><span>{pickLang('registered accounts', 'حسابات مسجّلة')}</span></div>}
                {isSuper && <div className="azu-admin-stat"><strong>{plural(pending,
                    { one: '{n} request', other: '{n} requests' }, { one: 'طلب واحد', two: 'طلبين', few: '{n} طلبات', many: '{n} طلب' })}</strong><span>{pickLang('waiting for your approval', 'مستنية موافقتك')}</span></div>}
            </div>
            {isSuper && pending > 0 && <div className="azu-admin-alert" role="status">
                <span>{plural(pending,
                    { one: '{n} request waiting for your decision', other: '{n} requests waiting for your decision' },
                    { one: 'طلب واحد مستني قرارك', two: 'طلبين مستنيين قرارك', few: '{n} طلبات مستنية قرارك', many: '{n} طلب مستني قرارك' })
                    + (oldDays >= 2
                        ? pickLang(', the oldest ', '، وأقدمهم ') + plural(oldDays,
                            { one: 'from {n} day ago.', other: 'from {n} days ago.' },
                            { one: 'من يوم واحد.', two: 'من يومين.', few: 'من {n} أيام.', many: 'من {n} يوم.' })
                        : '.')}</span>
                <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" onClick={() => go('approvals')}>{tr('adm.t.review_the_requests')}</button>
            </div>}
            {/* بند ١١: عنوان «اختصارات» بعنوان فاضي كان بيظهر لصاحب منصب أنشطة لأن كل
                الاختصارات كانت ملفات/جداول. الاختصارات بقت من التابات المتاحة، والعنوان
                نفسه مايظهرش لو مفيش ولا اختصار. */}
            {(canTab('upload') || canTab('files') || canTab('schedule') || canTab('actadm') || (isSuper && canTab('audit'))) && <>
                <div className="azu-minihead">{tr('adm.t.shortcuts')}</div>
                <div className="azu-admin-chips">
                    {canTab('upload') && <button type="button" className="azu-admin-chip" onClick={() => go('upload')}>{tr('adm.t.file_upload')}</button>}
                    {canTab('files') && <button type="button" className="azu-admin-chip" onClick={() => go('files')}>{tr('adm.t.files')}</button>}
                    {canTab('schedule') && <button type="button" className="azu-admin-chip" onClick={() => go('schedule')}>{tr('adm.t.schedule_upload')}</button>}
                    {canTab('actadm') && <button type="button" className="azu-admin-chip" onClick={() => go('actadm')}>{pickLang('Student activities', 'الأنشطة الطلابية')}</button>}
                    {isSuper && canTab('audit') && <button type="button" className="azu-admin-chip" onClick={() => go('audit')}>{tr('adm.t.activity_log')}</button>}
                </div>
            </>}
            {!isSuper && <><div className="azu-minihead">{tr('adm.t.your_permission_scope')}</div>
                <ul className="azu-ticks">{g.map((x) => <li key={x.id}>{scopeLabel(x)} · {permLabel(x.perms)}</li>)}</ul></>}
        </div>
        {mineFiles.length > 0 && <div className="azu-admin-card" dir="auto">
            <h3 className="azu-admin-h">{tr('adm.t.file_breakdown')}</h3>
            <div className="azu-admin-split">
                <div><div className="azu-minihead">{tr('adm.t.by_type')}</div><Bars rows={byKind} max={maxK} /></div>
                {byFac.length > 1 && <div><div className="azu-minihead">{tr('adm.t.by_faculty')}</div><Bars rows={byFac} max={maxF} /></div>}
            </div>
        </div>}
        {recent.length > 0 && <div className="azu-admin-card" dir="auto">
            <h3 className="azu-admin-h">{tr('adm.t.latest_uploaded_files')}</h3>
            {recent.map((f) => <div key={f.id} className="azu-admin-row">
                <div className="azu-admin-row-main">
                    <span className="azu-admin-row-title">{f.title}</span>
                    <span className="azu-admin-row-meta">{kindName(f.kind)} · {trackName(f.category || 'basic', f.department)} · {YEAR_NAMES[f.year]} · {facultyName(f.faculty)}{f.created_at ? ` · ${fmtWhen(f.created_at)}` : ''}</span>
                </div>
            </div>)}
        </div>}
        {isSuper && audit && audit.length > 0 && <div className="azu-admin-card" dir="auto">
            <div className="azu-admin-headrow">
                <h3 className="azu-admin-h">{tr('adm.t.last_activity')}</h3>
                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" onClick={() => go('audit')}>{tr('adm.t.the_whole_log')}</button>
            </div>
            {audit.map((r) => <div key={r.id} className="azu-admin-row">
                <div className="azu-admin-row-main">
                    <span className="azu-admin-row-title">{auditAr(r.action)}</span>
                    <span className="azu-admin-row-meta"><bdi dir="ltr">{r.actor_email || tr('adm.t.the_system')}</bdi> · {fmtWhen(r.ts)}</span>
                </div>
            </div>)}
        </div>}
    </>;
}

/* إضافة سوبر أدمن بصلاحيات محدودة: الحساب لازم يكون مسجّل، والتابات بتتحفظ في
   admin_grants مع الصف — من غيرها الحساب بيدخل على «مالكش نطاق متعيّن» ويعمل صفر حاجة. */
function AddScopedSuperCard({ onDone }: { onDone: () => void }) {
    const [email, setEmail] = React.useState('');
    const [tabs, setTabs] = React.useState<string[]>([]);
    const [canCreate, setCanCreate] = React.useState(true);
    const [canPublish, setCanPublish] = React.useState(false);
    const [canReview, setCanReview] = React.useState(false);
    const [canDelete, setCanDelete] = React.useState(false);
    const [busy, setBusy] = React.useState(false);
    const [msg, setMsg] = React.useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
    const toggle = (id: string) => setTabs((t) => (t.includes(id) ? t.filter((x) => x !== id) : [...t, id]));
    const submit = async () => {
        if (!email.trim() || !tabs.length || busy) return;
        setBusy(true); setMsg(null);
        try {
            await addScopedSuper({ email, tabs, canCreate, canPublish, canReview, canDelete });
            setMsg({ kind: 'ok', text: pickLang(`${email.trim()} is now a super admin with the tabs you chose.`, `${email.trim()} بقى سوبر أدمن بالتابات اللي اخترتها.`) });
            setEmail(''); setTabs([]); onDone();
        } catch (e) { setMsg({ kind: 'err', text: humanErr(e, pickLang('Could not add the super admin.', 'مش قادرين نضيف السوبر أدمن.')) }); }
        setBusy(false);
    };
    return <div className="azu-admin-card" dir="auto">
        <h3 className="azu-admin-h">{pickLang('Add a super admin with chosen tabs', 'إضافة سوبر أدمن بتابات مختارة')}</h3>
        <p className="azu-admin-note">{pickLang('The account must already be registered. Only the tabs you tick open for them; everything else stays closed.', 'الحساب لازم يكون مسجّل بالفعل. اللي هتعلّم عليه بس هو اللي هيفتح له؛ الباقي مقفول.')}</p>
        <label className="azu-field">{pickLang('Account email', 'إيميل الحساب')}
            <input className="azu-input" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" />
        </label>
        <div className="azu-minihead">{pickLang('Tabs', 'التابات')}</div>
        {TAB_DEFS.map((g) => <div key={g.group} style={{ marginBottom: 8 }}>
            <div className="azu-admin-row-meta">{pickLang(g.groupEn, g.group)}</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {g.tabs.map((t) => <label key={t.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
                    <input type="checkbox" checked={tabs.includes(t.id)} onChange={() => toggle(t.id)} /> {pickLang(t.en, t.ar)}
                </label>)}
            </div>
        </div>)}
        <div className="azu-minihead">{pickLang('Permissions', 'الصلاحيات')}</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 8 }}>
            <label style={{ display: 'inline-flex', gap: 6, alignItems: 'center', fontSize: 13 }}><input type="checkbox" checked={canCreate} onChange={(e) => setCanCreate(e.target.checked)} /> {pickLang('Create and edit', 'إضافة وتعديل')}</label>
            <label style={{ display: 'inline-flex', gap: 6, alignItems: 'center', fontSize: 13 }}><input type="checkbox" checked={canPublish} onChange={(e) => setCanPublish(e.target.checked)} /> {pickLang('Publish', 'نشر')}</label>
            <label style={{ display: 'inline-flex', gap: 6, alignItems: 'center', fontSize: 13 }}><input type="checkbox" checked={canReview} onChange={(e) => setCanReview(e.target.checked)} /> {pickLang('Review', 'مراجعة')}</label>
            <label style={{ display: 'inline-flex', gap: 6, alignItems: 'center', fontSize: 13 }}><input type="checkbox" checked={canDelete} onChange={(e) => setCanDelete(e.target.checked)} /> {pickLang('Delete', 'حذف')}</label>
        </div>
        {msg && (msg.kind === 'ok' ? <p className="azu-admin-note" role="status">{msg.text}</p> : <p className="azu-admin-err" role="alert">{msg.text}</p>)}
        <button type="button" className="azu-btn azu-btn-primary" disabled={busy || !email.trim() || !tabs.length} onClick={() => void submit()}>
            {busy ? pickLang('Adding…', 'بيضيف…') : pickLang('Add super admin', 'ضيف سوبر أدمن')}
        </button>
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
    const [superAsk, setSuperAsk] = React.useState<AccountRow | null>(null);
    const toggleSuper = async (a: AccountRow) => {
        const on = a.role !== 'admin';
        setSuperAsk(null);
        setBusyId(a.id); setErr('');
        try { await setSuper(a.email, on); setAccounts(await listAccounts()); }
        catch (ex) { setErr(humanErr(ex, 'Could not complete.')); }
        finally { setBusyId(''); }
    };
    /* The list comes one page at a time. It used to stop at 1000 rows with no sign
       that anything was missing, so an account past the cut simply was not there. */
    const [more, setMore] = React.useState(true);
    const [moreBusy, setMoreBusy] = React.useState(false);
    React.useEffect(() => {
        listAccounts().then((rows) => { setAccounts(rows); setMore(rows.length >= ACCOUNTS_PAGE); })
            .catch((ex) => setErr(humanErr(ex, 'Could not load the accounts.')));
    }, []);
    const loadMore = async () => {
        if (!accounts || moreBusy) return;
        setMoreBusy(true); setErr('');
        try {
            const rows = await listAccounts(accounts.length);
            setAccounts((cur) => {
                const seen = new Set((cur || []).map((x) => x.id));
                return [...(cur || []), ...rows.filter((x) => !seen.has(x.id))];
            });
            setMore(rows.length >= ACCOUNTS_PAGE);
        } catch (ex) { setErr(humanErr(ex, 'Could not load more accounts.')); }
        finally { setMoreBusy(false); }
    };

    const needle = q.trim().toLowerCase();
    const shown = (accounts || []).filter((a: AccountRow) => !needle
        || (a.full_name || '').toLowerCase().includes(needle)
        || (a.email || '').toLowerCase().includes(needle));

    const academic = (a: AccountRow) => {
        const parts: string[] = [];
        if (a.department) parts.push(deptName(a.department));
        if (a.year) parts.push(YEAR_NAMES[a.year] || pickLang(`Year ${a.year}`, `السنة ${a.year}`));
        if (a.faculty) parts.push(facultyName(a.faculty));
        return parts.length ? parts.join(' · ') : '';
    };
    const fmtDate = (iso: string) => {
        try { return new Date(iso).toLocaleDateString(dateLoc(), { year: 'numeric', month: 'long', day: 'numeric' }); }
        catch { return ''; }
    };

    /* UI grouping only: the group comes from the existing grants and role; nothing here changes either. */
    type Grp = 'super' | 'faculty' | 'track' | 'cohort' | 'student';
    const GROUPS: { id: Grp; en: string; ar: string; icon: string; descEn: string; descAr: string }[] = [
        { id: 'super', en: 'super admin', ar: 'سوبر أدمن', icon: 'shield', descEn: 'All permissions on the platform', descAr: 'كل الصلاحيات على المنصة' },
        { id: 'faculty', en: 'Faculty admin', ar: 'مشرف كلية', icon: 'target', descEn: 'Supervises the whole faculty', descAr: 'بيشرف على الكلية كلها' },
        { id: 'track', en: 'Department admin', ar: 'مشرف قسم', icon: 'briefcase', descEn: 'Supervises one department', descAr: 'بيشرف على قسم واحد' },
        { id: 'cohort', en: 'Cohort admin', ar: 'مشرف دفعة', icon: 'users', descEn: 'Supervises one cohort', descAr: 'بيشرف على دفعة واحدة' },
        { id: 'student', en: 'Regular students', ar: 'طلاب عاديون', icon: 'user', descEn: 'Accounts with no admin permissions', descAr: 'حسابات من غير أي صلاحيات إشراف' },
    ];
    const [grp, setGrp] = React.useState<Grp | 'all'>('all');
    const myGrants = (a: AccountRow) => grants.filter((g) => (g.email || '').toLowerCase() === (a.email || '').toLowerCase());
    const groupOf = (a: AccountRow): Grp => {
        if (a.role === 'admin') return 'super';
        const gs = myGrants(a);
        if (gs.some((g) => g.scope === 'faculty')) return 'faculty';
        if (gs.some((g) => g.scope === 'track')) return 'track';
        if (gs.some((g) => g.scope === 'cohort')) return 'cohort';
        return 'student';
    };
    const buckets: Record<Grp, AccountRow[]> = { super: [], faculty: [], track: [], cohort: [], student: [] };
    shown.forEach((a: AccountRow) => buckets[groupOf(a)].push(a));
    const visible = GROUPS.filter((g) => (grp === 'all' || grp === g.id) && (buckets[g.id].length > 0 || grp === g.id));

    /* بند ٧: صلاحيات مربوطة بإيميل من غير حساب مسجّل — تتعرض للعرض بس، ومفيش أي
       تعديل عليها من هنا (المصدر admin_grants، والحسابات من profiles). */
    const orphanGrants = React.useMemo(() => {
        if (!accounts) return [] as { email: string; count: number }[];
        const have = new Set(accounts.map((a) => (a.email || '').toLowerCase()));
        const map = new Map<string, number>();
        for (const g of grants) {
            const e = (g.email || '').toLowerCase();
            if (!e || have.has(e)) continue;
            map.set(e, (map.get(e) || 0) + 1);
        }
        return [...map.entries()].map(([email, count]) => ({ email, count })).sort((a, b) => a.email.localeCompare(b.email));
    }, [accounts, grants]);

    const renderRow = (a: AccountRow) => {
        const gs = myGrants(a);
        return <div key={a.id} className="azu-admin-row">
            <div className="azu-admin-row-main">
                <span className="azu-admin-row-title">
                    {a.full_name || pickLang('No name', 'بدون اسم')}
                    {a.role === 'admin' && <span className="azu-tag">{tr('adm.t.supervisor')}</span>}
                </span>
                <span className="azu-admin-row-meta" dir="ltr">{a.email}</span>
                {academic(a) && <span className="azu-admin-row-meta">{academic(a)}</span>}
                {gs.map((g) => <span key={g.id} className="azu-admin-row-meta">{pickLang('Supervisor permission: ', 'صلاحية الإشراف: ')}{scopeLabel(g)}</span>)}
                <span className="azu-admin-row-meta">{pickLang('Registered: ', 'مسجّل: ')}{fmtDate(a.created_at)}</span>
            </div>
            {root && a.email !== me && <div className="azu-admin-row-actions">
                <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busyId === a.id} onClick={() => setSuperAsk(a)}>
                    {a.role === 'admin' ? pickLang('Remove super admin', 'إزالة سوبر أدمن') : pickLang('Promote to super admin', 'ترقية لسوبر أدمن')}
                </button>
            </div>}
        </div>;
    };

    return <div className="azu-admin-card" dir="auto">
        <h3 className="azu-admin-h">{pickLang('Registered accounts', 'الحسابات المسجلة')}{accounts ? ` (${accounts.length})` : ''}</h3>
        {superAsk && <ConfirmDialog title={superAsk.role === 'admin' ? pickLang('Remove super admin', 'إزالة سوبر أدمن') : pickLang('Promote to super admin', 'ترقية لسوبر أدمن')}
            text={superAsk.role === 'admin' ? pickLang(`Super admin permission will be withdrawn from ${superAsk.email}.`, `هيتم سحب صلاحية السوبر أدمن من ${superAsk.email}.`) : pickLang(`${superAsk.email} will become super admin with all permissions.`, `${superAsk.email} هيبقى سوبر أدمن بكل الصلاحيات.`)}
            confirmLabel={superAsk.role === 'admin' ? pickLang('Confirm removal', 'تأكيد الإزالة') : pickLang('Confirm promotion', 'تأكيد الترقية')} busy={busyId === superAsk.id}
            onConfirm={() => void toggleSuper(superAsk)} onCancel={() => setSuperAsk(null)} />}
        <p className="azu-admin-note">{pickLang('All accounts registered on the platform, grouped by account type. The grouping is for display only and changes no permission.', 'كل الحسابات المسجلة على المنصة، مجمّعة حسب نوع الحساب. التجميع للعرض بس ومش بيغيّر أي صلاحية.')}</p>
        <input className="azu-input" type="search" dir="auto" placeholder={tr('adm.t.search_by_name_or_email')}
            value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="azu-admin-row-actions azu-acc-chips" role="tablist" aria-label={tr('adm.t.account_type')}>
            <button type="button" role="tab" aria-selected={grp === 'all'} className={`azu-btn azu-btn-sm ${grp === 'all' ? 'azu-btn-primary' : 'azu-btn-outline'}`} onClick={() => setGrp('all')}>{pickLang('All', 'الكل')} ({shown.length})</button>
            {GROUPS.map((g) => <button key={g.id} type="button" role="tab" aria-selected={grp === g.id} className={`azu-btn azu-btn-sm ${grp === g.id ? 'azu-btn-primary' : 'azu-btn-outline'}`} onClick={() => setGrp(g.id)}>{pickLang(g.en, g.ar)} ({buckets[g.id].length})</button>)}
        </div>
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        {!accounts && !err && <p className="azu-admin-note">{tr('adm.t.one_moment')}</p>}
        {orphanGrants.length > 0 && <section className="azu-acc-group" aria-label={pickLang('Permissions without an account', 'صلاحيات من غير حساب')}>
            <header className="azu-acc-head">
                <span className="azu-acc-ico" aria-hidden="true"><Icon name="shield" size={18} /></span>
                <span className="azu-acc-ttl">
                    <h4 className="azu-admin-h">{pickLang('Permissions without an account', 'صلاحيات من غير حساب')}</h4>
                    <small>{pickLang('These emails hold a supervisor permission but no account has registered with them. Nothing here is changed: the row stays until someone removes it.', 'الإيميلات دي عليها صلاحية إشراف بس مفيش حساب مسجّل بيها. مفيش حاجة بتتغير هنا: الصف بيفضل لحد ما حد يشيله.')}</small>
                </span>
                <span className="azu-acc-count">{orphanGrants.length}</span>
            </header>
            {orphanGrants.map((o) => <div className="azu-admin-row" key={o.email}>
                <div className="azu-admin-row-main">
                    <span className="azu-admin-row-title" dir="ltr">{o.email}</span>
                    <span className="azu-admin-row-meta">{plural(o.count, { one: '{n} permission row', other: '{n} permission rows' }, { one: 'صف صلاحية واحد', two: 'صفين صلاحية', few: '{n} صفوف صلاحية', many: '{n} صف صلاحية' })}</span>
                </div>
            </div>)}
        </section>}
        {accounts && visible.map((g) => <section key={g.id} className="azu-acc-group" aria-label={pickLang(g.en, g.ar)}>
            <header className="azu-acc-head">
                <span className="azu-acc-ico" aria-hidden="true"><Icon name={g.icon} size={18} /></span>
                <span className="azu-acc-ttl"><h4 className="azu-admin-h">{pickLang(g.en, g.ar)}</h4><small>{pickLang(g.descEn, g.descAr)}</small></span>
                <span className="azu-acc-count" aria-label={`${pickLang('Count', 'العدد')} ${buckets[g.id].length}`}>{buckets[g.id].length}</span>
            </header>
            <div className="azu-admin-grants">
                {buckets[g.id].map(renderRow)}
                {buckets[g.id].length === 0 && <p className="azu-admin-note">{tr('adm.t.no_accounts_in_this_group')}</p>}
            </div>
        </section>)}
        {accounts && shown.length === 0 && <p className="azu-admin-note">{tr('adm.t.no_matching_results')}</p>}
        {accounts && more && accounts.length >= ACCOUNTS_PAGE && <button type="button" className="azu-btn azu-btn-outline" disabled={moreBusy} onClick={() => void loadMore()}>
            {moreBusy ? pickLang('One moment…', 'لحظة…') : pickLang(`Load more accounts (${accounts.length} shown)`, `حمّل حسابات أكتر (معروض ${accounts.length})`)}
        </button>}
    </div>;
}

/* بند ٧: سلة المحذوفات — كل نوع بيتعرض لوحده، والاسترجاع بيرجّع الصف زي ما كان. */
function TrashPanel() {
    const KINDS: { id: TrashKind; ar: string }[] = [
        { id: 'news', ar: pickLang('News', 'أخبار') },
        { id: 'opportunity', ar: pickLang('Opportunities', 'فرص') },
        { id: 'scholarship', ar: pickLang('Scholarships', 'منح') },
        { id: 'experience', ar: pickLang('Experiences', 'تجارب') },
        { id: 'suggestion', ar: pickLang('Suggestions', 'مقترحات') },
        { id: 'file', ar: pickLang('Files', 'ملفات') },
    ];
    const [kind, setKind] = React.useState<TrashKind>('news');
    const [rows, setRows] = React.useState<TrashRow[] | null>(null);
    const [err, setErr] = React.useState('');
    const [ok, setOk] = React.useState('');
    const [busy, setBusy] = React.useState(false);
    const load = React.useCallback(() => {
        setRows(null); setErr('');
        trashList(kind).then(setRows).catch(() => setErr(pickLang('Could not load the trash. Try again.', 'مش قادرين نحمل السلة. جرّب تاني.')));
    }, [kind]);
    React.useEffect(() => { load(); }, [load]);
    const restore = async (r: TrashRow) => {
        setBusy(true); setErr(''); setOk('');
        try { await trashRestore(kind, r.id); setOk(pickLang(`Restored: ${r.label}`, `ات رجع: ${r.label}`)); load(); }
        catch { setErr(pickLang('Could not restore. Try again.', 'مش قادرين نرجّعه. جرّب تاني.')); }
        finally { setBusy(false); }
    };
    return <div className="azu-admin-card" dir="auto">
        <h3 className="azu-admin-h">{pickLang('Trash', 'سلة المحذوفات')}</h3>
        <p className="azu-admin-note">{pickLang('Anything deleted from the panel waits here instead of disappearing. Restoring puts it back exactly as it was.', 'أي حاجة بتتمسح من اللوحة بتستنى هنا بدل ما تختفي. الاسترجاع بيرجّعها زي ما كانت.')}</p>
        <div className="azu-admin-row-actions" style={{ flexWrap: 'wrap', gap: 6 }}>
            {KINDS.map((k) => <button key={k.id} type="button" className={`azu-btn azu-btn-sm ${kind === k.id ? 'azu-btn-primary' : 'azu-btn-outline'}`} onClick={() => { setOk(''); setKind(k.id); }}>{k.ar}</button>)}
        </div>
        {ok && <p className="azu-admin-ok" role="status">{ok}</p>}
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
        {!rows && !err && <p className="azu-admin-note">{tr('adm.t.one_moment')}</p>}
        {rows && rows.length === 0 && <p className="azu-admin-note">{pickLang('Nothing deleted here.', 'مفيش حاجة متمسوحة هنا.')}</p>}
        {(rows || []).map((r) => <div key={r.id} className="azu-admin-row">
            <div className="azu-admin-row-main">
                <span className="azu-admin-row-title">{r.label || r.id}</span>
                <span className="azu-admin-row-meta">{new Date(r.deleted_at).toLocaleString(dateLoc())}</span>
            </div>
            <div className="azu-admin-row-actions">
                <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busy} onClick={() => void restore(r)}>{pickLang('Restore', 'استرجاع')}</button>
            </div>
        </div>)}
    </div>;
}

function FeedbackPanel() {
    const [rows, setRows] = React.useState<AgentFeedbackRow[] | null>(null);
    const [counts, setCounts] = React.useState<{ up: number; down: number; openUp: number; openDown: number } | null>(null);
    const [flt, setFlt] = React.useState<'down' | 'up' | null>('down');
    const [openOnly, setOpenOnly] = React.useState(false);
    const [draft, setDraft] = React.useState<Record<number, string>>({});
    const [busyId, setBusyId] = React.useState(0);
    const [err, setErr] = React.useState('');
    const reload = React.useCallback(() => {
        setRows(null);
        listAgentFeedback(flt, 50).then(setRows).catch(() => setErr(pickLang('Could not load the ratings.', 'مش قادرين نحمل التقييمات.')));
    }, [flt]);
    React.useEffect(() => { agentFeedbackCounts().then(setCounts).catch(() => setErr(pickLang('Could not load the ratings.', 'مش قادرين نحمل التقييمات.'))); }, []);
    React.useEffect(() => { reload(); }, [reload]);
    const mark = async (r: AgentFeedbackRow, handled: boolean) => {
        setBusyId(r.id); setErr('');
        try { await handleAgentFeedback(r.id, (draft[r.id] ?? r.note ?? '').trim() || null, handled); setDraft((d) => { const c = { ...d }; delete c[r.id]; return c; }); reload(); agentFeedbackCounts().then(setCounts).catch(() => {}); }
        catch { setErr(pickLang('The change was not saved. Try again.', 'التغيير ما اتحفظش. جرّب تاني.')); }
        finally { setBusyId(0); }
    };
    const shown = (rows || []).filter((r) => !openOnly || !r.handled_at);
    return <div className="azu-admin-card" dir="auto">
        <h3 className="azu-admin-h">{tr('adm.t.assistant_ratings')}</h3>
        <p className="azu-admin-note">{pickLang('Ratings are anonymous (no name or account). The question and reply text is stored with the rating so we can improve answers.', 'التقييمات بدون أسماء (مفيش اسم ولا حساب). نص السؤال والرد بيتحفظ مع التقييم عشان نحسّن الإجابات.')}</p>
        {counts && <div className="azu-admin-stats"><div className="azu-admin-stat"><strong>{counts.up}</strong><span>{tr('adm.t.helpful')}</span></div><div className="azu-admin-stat"><strong>{counts.down}</strong><span>{tr('adm.t.not_helpful_or_a_report')}</span></div></div>}
        {counts && <p className="azu-admin-note">{pickLang('Waiting for follow-up:', 'مستني متابعة:')} {counts.openUp + counts.openDown}</p>}
        <div className="azu-admin-row-actions">
            <button type="button" className={`azu-btn ${flt === 'down' ? 'azu-btn-primary' : 'azu-btn-outline'}`} onClick={() => setFlt('down')}>{tr('adm.t.not_useful')}</button>
            <button type="button" className={`azu-btn ${flt === 'up' ? 'azu-btn-primary' : 'azu-btn-outline'}`} onClick={() => setFlt('up')}>{tr('adm.t.useful')}</button>
        </div>
        {err && <p className="azu-admin-note" role="alert">{err}</p>}
        {!rows && !err && <p className="azu-admin-note">{tr('adm.t.one_moment')}</p>}
        <div className="azu-admin-row-actions" style={{ marginTop: 8 }}>
            <button type="button" className={`azu-btn azu-btn-sm ${openOnly ? 'azu-btn-primary' : 'azu-btn-outline'}`} onClick={() => setOpenOnly((v) => !v)}>
                {openOnly ? pickLang('Only what is not handled', 'غير المتابَع بس') : pickLang('Show everything', 'اعرض الكل')}
            </button>
            <span className="azu-admin-note">{pickLang('Not handled in this list:', 'غير متابَع في القائمة:')} {(rows || []).filter((r) => !r.handled_at).length}</span>
        </div>
        {rows && rows.length === 0 && <p className="azu-admin-note">{tr('adm.t.no_ratings_here_yet')}</p>}
        {rows && rows.length > 0 && shown.length === 0 && <p className="azu-admin-note">{pickLang('Everything here is handled.', 'كل التقييمات هنا اتعملت متابعتها.')}</p>}
        {shown.map((r) => <div key={r.id} className="azu-admin-req" style={{ borderTop: '1px solid #dddecd', padding: '10px 0' }}>
            <div className="azu-admin-note">
                {new Date(r.created_at).toLocaleString(dateLoc())}{r.comment ? ` · ${r.comment}` : ''}
                {r.handled_at ? ` · ${pickLang('handled', 'اتعملت متابعته')}` : ''}
            </div>
            <div><strong>{tr('adm.t.question')}</strong> {r.question}</div>
            <div style={{ whiteSpace: 'pre-wrap' }}><strong>{tr('adm.t.reply')}</strong> {r.answer.slice(0, 600)}</div>
            <div className="azu-admin-row-actions" style={{ marginTop: 6, alignItems: 'center', gap: 8 }}>
                <input className="azu-input" dir="auto" maxLength={1000} placeholder={pickLang('Internal note', 'ملاحظة داخلية')}
                    value={draft[r.id] ?? r.note ?? ''} onChange={(e) => setDraft((d) => ({ ...d, [r.id]: e.target.value }))} />
                <button type="button" className="azu-btn azu-btn-primary azu-btn-sm" disabled={busyId === r.id} onClick={() => void mark(r, true)}>
                    {pickLang('Mark as handled', 'تمت المتابعة')}
                </button>
                {r.handled_at ? <button type="button" className="azu-btn azu-btn-outline azu-btn-sm" disabled={busyId === r.id} onClick={() => void mark(r, false)}>
                    {pickLang('Back to open', 'إرجاع كغير متابَع')}
                </button> : null}
            </div>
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
    const start = async () => { setErr(''); setBusy(true); try { setEnr(await mfaEnroll()); } catch (x) { setErr(humanErr(x, 'Could not start. Try again.')); } setBusy(false); };
    const verify = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!enr || !/^\d{6}$/.test(code.trim())) { setErr(pickLang('Enter the six-digit code.','اكتب الكود السداسي.')); return; }
        setBusy(true); setErr('');
        try { await mfaVerify(enr.id, code); setSt('on'); setEnr(null); setCode(''); } catch (x) { setErr(humanErr(x, 'Could not verify.')); }
        setBusy(false);
    };
    return <div className="azu-admin-card" dir="auto">
        <h3 className="azu-admin-h">{tr('adm.t.two_step_verification')}</h3>
        {st === 'on' && <p className="azu-admin-ok">{tr('adm.t.twofa_on')}</p>}
        {st === 'off' && !enr && <>
            <p className="azu-admin-note">{pickLang('Optional for now: turn on an authenticator app (Google Authenticator or Microsoft Authenticator) to protect your supervisor account. Nothing changes in your sign-in or permissions.', 'اختياري دلوقت: شغّل تطبيق مصادقة (Google Authenticator أو Microsoft Authenticator) لحماية حساب الإشراف. مفيش حاجة بتتغير في تسجيل الدخول ولا في الصلاحيات.')}</p>
            <button type="button" className="azu-btn azu-btn-primary" disabled={busy} onClick={start}>{busy ? pickLang('One moment…', 'لحظة…') : pickLang('Turn on two-step verification', 'شغّل التحقق بخطوتين')}</button>
        </>}
        {enr && <form onSubmit={verify} className="azu-flow">
            <p className="azu-admin-note">{pickLang('Scan the code with the authenticator app, or type the key manually, then enter the code shown in the app.', 'امسح الكود بتطبيق المصادقة، أو اكتب المفتاح يدوي، وبعدها اكتب الكود اللي ظاهر في التطبيق.')}</p>
            {enr.qr && <img src={enr.qr} alt={tr('adm.t.qr_code_for_the_authenticator_app')} width={180} height={180} style={{ display: 'block', background: '#f9f2dd' }} />}
            <p dir="ltr" style={{ wordBreak: 'break-all', fontFamily: 'monospace' }}>{enr.secret}</p>
            <input className="azu-input" dir="ltr" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} placeholder="000000" />
            <button type="submit" className="azu-btn azu-btn-primary" disabled={busy}>{tr('adm.t.verify_and_turn_on')}</button>
        </form>}
        {err && <p className="azu-admin-err" role="alert">{err}</p>}
    </div>;
}

type Tab = 'usage' | 'misses' | 'grades' | 'stats' | 'community' | 'actadm' | 'alumadm' | 'trash' | 'overview' | 'schedule' | 'batch' | 'upload' | 'files' | 'admins' | 'team' | 'approvals' | 'accounts' | 'feedback' | 'audit' | 'logins' | 'news' | 'opps' | 'sch' | 'exp' | 'com' | 'acad' | 'sugg' | 'msgs' | 'rescats' | 'content' | 'notifs' | 'adocs' | 'changes' | 'tools' | 'observers';

/* شريط تابات لوحة الإدارة. على الموبايل بيتسكرول أفقياً، والسهم بيبان بس لما يبقى
   فيه تابات مخفية في الاتجاه ده، عشان يبان إن فيه كمان بدل ما التاب يتقص وخلاص.
   مكوّن منفصل عشان الهوكس متتصلش بعد return مبكر في لوحة الإدارة. */
type AdminTabItem = { id: Tab; ar: string; icon: string; badge?: number };
function AdminTabNav({ groups, cur, pick, label }: { groups: { ar: string; tabs: AdminTabItem[] }[]; cur: Tab; pick: (t: Tab) => void; label: string }) {
    const navRef = React.useRef<HTMLElement | null>(null);
    const [edges, setEdges] = React.useState({ start: false, end: false });
    const sync = React.useCallback(() => {
        const n = navRef.current;
        if (!n) return;
        const max = n.scrollWidth - n.clientWidth;
        if (max <= 2) { setEdges({ start: false, end: false }); return; }
        const at = Math.abs(n.scrollLeft);
        setEdges({ start: at > 2, end: at < max - 2 });
    }, []);
    React.useEffect(() => {
        sync();
        window.addEventListener('resize', sync);
        return () => window.removeEventListener('resize', sync);
    }, [sync, cur]);
    const nudge = (next: boolean) => {
        const n = navRef.current;
        if (!n) return;
        const rtl = getComputedStyle(n).direction === 'rtl';
        n.scrollBy({ left: 240 * (next ? 1 : -1) * (rtl ? -1 : 1), behavior: 'smooth' });
    };
    /* ٢ يناير: على الموبايل الشريط رول أفقي — التاب المختار لازم يبان دايمًا،
       فبنسحبه لنص الشريط أول ما يفتح أو يتغيّر. */
    React.useEffect(() => {
        const nav = navRef.current;
        if (!nav) return;
        const on = nav.querySelector('.azu-admin-tab.is-on') as HTMLElement | null;
        if (on && nav.scrollWidth > nav.clientWidth) {
            try { on.scrollIntoView({ inline: 'center', block: 'nearest' }); } catch { /* متصفح قديم */ }
        }
    }, [cur]);
    return <div className={`azu-admin-navwrap${edges.start ? ' is-start' : ''}${edges.end ? ' is-end' : ''}`}>
        <nav ref={navRef} className="azu-admin-nav" dir="auto" aria-label={label} onScroll={sync}>
            {groups.map((gr, gi) => <React.Fragment key={gi}>
                {gr.ar && <div className="azu-admin-group">{gr.ar}</div>}
                {gr.tabs.map((t) => <button key={t.id} type="button" className={`azu-admin-tab${cur === t.id ? ' is-on' : ''}`} onClick={() => pick(t.id)} aria-current={cur === t.id ? 'page' : undefined}
                    aria-label={t.ar} aria-describedby={t.badge ? `azu-tab-count-${t.id}` : undefined}>
                    <Icon name={t.icon as never} size={16} /> <span>{t.ar}</span>
                    {!!t.badge && <span className="azu-admin-badge" id={`azu-tab-count-${t.id}`} aria-label={pickLang(`${t.badge} new request`, `${t.badge} طلب جديد`)}>{t.badge}</span>}
                </button>)}
            </React.Fragment>)}
        </nav>
        {edges.end && <button type="button" className="azu-admin-navmore is-next" aria-label={pickLang('More tabs', 'تابات كمان')} onClick={() => nudge(true)}><Icon name="arrow" size={16} /></button>}
        {edges.start && <button type="button" className="azu-admin-navmore is-prev" aria-label={pickLang('Previous tabs', 'تابات قبل كده')} onClick={() => nudge(false)}><Icon name="arrow" size={16} /></button>}
    </div>;
}

export function AdminPage() {
    useLang();
    const session = useAuth();
    const [grants, setGrants] = React.useState<Grant[] | null>(null);
    /* aal2 ولا لأ، وهل الحساب عنده فاكتور أصلاً — عشان الرسالة تبقى صح مش صفحة فاضية. */
    const [aalState, setAalState] = React.useState<'ok' | 'need' | 'nofactor'>('ok');
    const [files, setFiles] = React.useState<FileRow[]>([]);
    const [requests, setRequests] = React.useState<AdminRequest[]>([]);
    const [loadErr, setLoadErr] = React.useState('');
    /* عدّاد الخريجين المستنيين موافقة، على التاب نفسه عشان يبان من غير ما تفتحه. */
    const [alumQueue, setAlumQueue] = React.useState(0);
    const loc = useLocation();
    const [tab, setTab] = React.useState<Tab>(() => {
        /* الإشعار في الهيدر بيفتح اللوحة على التاب المطلوب (?tab=...)،
           ولو مفيش، بنرجع لآخر تاب فتحه الأدمن. */
        const fromUrl = new URLSearchParams(loc.search).get('tab') as Tab | null;
        if (fromUrl) return fromUrl;
        try { return (sessionStorage.getItem('azu_admin_tab') as Tab) || 'overview'; } catch { return 'overview'; }
    });
    const pick = (t: Tab) => { setTab(t); try { sessionStorage.setItem('azu_admin_tab', t); } catch { /* storage blocked */ } if (typeof window !== 'undefined') window.scrollTo({ top: 0 }); };

    /* جرس الإشعارات بيطلب تاب معيّن من غير ما يعيد تحميل الصفحة. */
    React.useEffect(() => {
        const fromUrl = new URLSearchParams(loc.search).get('tab') as Tab | null;
        if (fromUrl) pick(fromUrl);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [loc.search]);
    React.useEffect(() => {
        const onGo = (e: Event) => {
            const d = (e as CustomEvent<{ tab?: string }>).detail;
            if (d && d.tab) pick(d.tab as Tab);
        };
        window.addEventListener('azu-admin-goto', onGo);
        return () => window.removeEventListener('azu-admin-goto', onGo);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const isSuper = session?.user.role === 'admin';
    /* المالك شايف كل التابات دايمًا؛ غير المالك بيتقيد بالتابات المحددة له. */
    const [root, setRoot] = React.useState(false);
    React.useEffect(() => { if (isSuper) isRoot().then(setRoot).catch(() => setRoot(false)); }, [isSuper]);
    /* undefined = لسه بنسأل الداتابيز؛ null = كل التابات؛ Set = التابات المتعيّنة. */
    const [dbTabs, setDbTabs] = React.useState<Set<string> | null | undefined>(undefined);
    const myId = session?.user.id;
    React.useEffect(() => {
        if (!myId) { setDbTabs(new Set<string>()); return; }
        let live = true;
        setDbTabs(undefined);
        myAdminTabs().then((v) => { if (live) setDbTabs(v); }).catch(() => { if (live) setDbTabs(undefined); });
        return () => { live = false; };
    }, [myId, grants]);

    const [filesMore, setFilesMore] = React.useState(false);
    const loadMoreFiles = async () => {
        try {
            const more = await listFiles(files.length);
            setFiles((cur) => { const seen = new Set(cur.map((x) => x.id)); return [...cur, ...more.filter((x) => !seen.has(x.id))]; });
            setFilesMore(more.length >= FILES_FETCH);
        } catch (ex) { setLoadErr(humanErr(ex, 'Could not load more.')); }
    };
    const reload = React.useCallback(async () => {
        try {
            const [g, f] = await Promise.all([myGrants(), listFiles()]);
            setGrants(g); setFiles(f); setFilesMore(f.length >= FILES_FETCH);
            /* Requests exist only after the approval migration; before it, hide the feature. */
            listRequests().then(setRequests).catch(() => setRequests([]));
        } catch (ex) {
            setLoadErr(humanErr(ex, 'Could not load the data.'));
        }
    }, []);

    /* ٢٧ ديسمبر: الاعتماد على كائن الجلسة نفسه كان بيعيد تحميل كل بيانات اللوحة
       (جرانتس + ٣٠٠ ملف + الطلبات + عدّاد الخريجين) مع كل تجديد توكن، لأن التجديد
       بيعمل كائن جلسة جديد بنفس المستخدم. الهوية بس هي اللي بتغيّر الصلاحيات. */
    const uid = session?.user.id;
    /* مستوى التأكيد جزء من الهوية بالنسبة للصلاحيات: الجرانتس اللي بتتقري في aal1 ناقصة
       (RLS بترفض is_super قبل التحقق)، فالبانل كان بيفضل على صورة aal1 بعد ما المستخدم
       يخلّص التحقق ويبان إن مفيش صفوف. بنعيد التحميل لما aal يتغيّر. */
    const aal = sessionAal();
    React.useEffect(() => {
        if (!session?.user.id) return;
        if (aal === 'aal2') { setAalState('ok'); return; }
        let live = true;
        mfaStatus().then((m) => { if (live) setAalState(m.factorId ? 'need' : 'nofactor'); })
            .catch(() => { if (live) setAalState('need'); });
        return () => { live = false; };
    }, [session?.user.id, aal]);
    React.useEffect(() => { if (uid) reload(); }, [uid, aal, reload]);
    React.useEffect(() => {
        if (!session) { setAlumQueue(0); return; }
        let dead = false;
        alumniQueueCount().then((n) => { if (!dead) setAlumQueue(n); }).catch(() => { /* الشبكة أو الصلاحية: من غير عدّاد */ });
        return () => { dead = true; };
    }, [session, tab]);
    React.useEffect(() => { void loadResCats(); }, []);
    /* سجل القراءة: التابات اللي فيها بيانات حساسة بتتسجل لما تتفتح (مش كل صف). */
    React.useEffect(() => {
        const sensitive = ['audit', 'logins', 'accounts', 'feedback', 'changes', 'msgs', 'sugg'];
        if (sensitive.includes(tab)) void logAdminRead(tab);
    }, [tab]);

    const head = <>
        <div className="azu-kicker">{tr('adm.kicker')}</div>
        <h1 className="azu-title">{tr('adm.title')}</h1>
    </>;

    /* بند ٩: البانل مايتركبش قبل aal2 (كان بيبان من تحت مودال التحقق).
       وبند «صفحة فاضية»: بدل ما نرجع null ونسب المستخدم قدام صفحة فاضية، بنقول له
       السبب بالظبط — ناقصه تأكيد بخطوتين، ولا الحساب مالوش فاكتور أصلاً. */
    if (session && sessionAal() !== 'aal2') {
        return <section className="azu-section azu-flow">{head}
            <div className="azu-admin-card" dir="auto" role="status">
                <h3 className="azu-admin-h">{aalState === 'nofactor'
                    ? pickLang('No authenticator on this account', 'مفيش فاكتور أوثنتيكيتر على الحساب ده')
                    : pickLang('Two-step verification needed', 'محتاج تأكيد بخطوتين')}</h3>
                <p>{aalState === 'nofactor'
                    ? pickLang('This account is an admin but has no authenticator factor yet. Add one from your account page, then open the panel again.', 'الحساب ده إشرافي بس مفيش عليه فاكتور أوثنتيكيتر لسه. ضيف واحد من صفحة حسابك، وبعدها افتح اللوحة تاني.')
                    : pickLang('Enter the current code from your authenticator app to open the panel.', 'اكتب الكود الحالي من تطبيق المصادقة عشان تفتح اللوحة.')}</p>
            </div>
        </section>;
    }
    if (!session) {
        return <section className="azu-section azu-flow">{head}
            <p dir="auto">{tr('adm.need_signin')}</p>
            <p><Link to="/signin" className="azu-btn azu-btn-primary">{tr('adm.signin')}</Link></p>
        </section>;
    }
    /* A failed load is not "no permission". They are two different facts and the
       panel said the wrong one: a supervisor whose grants did not arrive (weak
       connection, a 500 from the API) was told their access had been taken away,
       and the error banner lives inside the panel that never rendered. */
    if (grants === null) {
        return <section className="azu-section azu-flow">{head}
            {loadErr
                ? <div dir="auto">
                    <p className="azu-admin-err" role="alert">{pickLang('Your permissions could not be loaded. Check your connection and try again.', 'مش قادرين نحمّل صلاحياتك. اتأكد من النت وجرّب تاني.')}</p>
                    <button type="button" className="azu-btn azu-btn-primary" onClick={() => { setLoadErr(''); void reload(); }}>{pickLang('Try again', 'جرّب تاني')}</button>
                </div>
                : <p dir="auto">{tr('adm.loading')}</p>}
        </section>;
    }
    if (!isSuper && grants.length === 0) {
        return <section className="azu-section azu-flow">{head}
            <p dir="auto">{tr('adm.no_perm')}</p>
        </section>;
    }

    const g = grants || [];
    /* ٢٨ ديسمبر (بند ١٠): مقرر الأسرة عنده scope='faculty' بس هو مش مشرف كلية أكاديمي،
       فمكانش لازم يطلع في اللافتة «مشرف كلية». استثنيناه من الحساب. */
    const facultyIds = [...new Set(g.filter((x) => x.scope === 'faculty' && x.perms !== 'upload_only' && x.kind !== 'family_officer').map((x) => x.faculty))];
    const isFacultyAdmin = !isSuper && facultyIds.length > 0;
    const deptGrant = !isSuper && !isFacultyAdmin ? g.find((x) => x.scope === 'track' && x.perms !== 'upload_only') : undefined;
    const isDeptAdmin = !!deptGrant;
    const role = (isSuper && root) ? tr('adm.role.super') : isSuper ? pickLang('supervisor', 'مشرف') : isDeptAdmin ? tr('adm.role.dept') : isFacultyAdmin ? tr('adm.role.faculty') : g.some((x) => x.scope === 'cohort') ? tr('adm.role.cohort') : g.some((x) => x.scope === 'track') ? tr('adm.role.dept') : tr('adm.role.supervisor');
    const pending = requests.filter((r) => r.status === 'pending').length;
    const mineFiles = files.filter((f) => canManage(g, !!isSuper, f.faculty, f.department, f.year));
    /* مشرف القسم بيشوف تاب قسمه بس — من غير ما ياخد صلاحيات نطاق كاملة. */
    /* ٣١ ديسمبر: مناصب الأنشطة (مقرر الأسرة ومقرر مساعده وأمناء اللجان ومساعديهم)
       بتتحفظ بـ scope='faculty' أو 'committee'، مش 'section' — فكانت بتقع من الحسبة
       دي، والتاب ماكانش بيظهر أصلاً فكانوا بيشوفوا «نظرة عامة» وبس. أي صف section
       بتاعه 'activities' بيدخل دلوقتي، والتاب نفسه بيتحكم فيه allowedTabSet. */
    const sections = new Set(g.filter((x) => x.scope === 'section' || x.section === 'activities').map((x) => x.section || ''));
    /* بند ١٠: صاحب منصب أنشطة جرانته ممكن يكون بـtabs=[actadm] وبلا section، فكان التاب
       مايظهرش خالص ومالوش طريق للأنشطة. وجود actadm في تابات الجرانت كفاية. */
    const hasActTab = g.some((x) => (x.tabs || []).includes('actadm')) || g.some((x) => isActivityGrant(x));
    const mgr = isSuper || isFacultyAdmin || isDeptAdmin;
    const teamTiers: Tier[] = [
        ...(isSuper ? ['super' as Tier, 'faculty' as Tier] : []),
        ...(isSuper || isFacultyAdmin ? ['dept' as Tier] : []),
        ...(mgr ? ['cohort' as Tier] : []),
        /* مناصب الأنشطة للسوبر أدمن بس — مفيش صلاحية إدارة عليها لغيره. */
        ...(isSuper ? ['committee' as Tier] : []),
    ];
    type TabDef = { id: Tab; ar: string; icon: string; badge?: number };
    /* تاب «الأدوات» بيظهر لمالك/مدير اللوحة، ولأي مشرف متعيّن عليه في تاباتـه. */
    const showToolsTab = mgr || sections.has('tools') || g.some((x) => (x.tabs || []).includes('tools'));
    const groups: { ar: string; tabs: TabDef[] }[] = [
        ...(showToolsTab ? [{ ar: pickLang('Tools', 'الأدوات'), tabs: [{ id: 'tools' as Tab, ar: pickLang('Tools', 'الأدوات'), icon: 'spark' }] }] : []),
        { ar: '', tabs: [{ id: 'overview', ar: tr('adm.tab.overview'), icon: 'target' }, ...(isSuper ? [{ id: 'stats' as Tab, ar: pickLang('Numbers board', 'لوحة الأرقام'), icon: 'target' }] : [])] },
        ...((mgr || sections.has('community') || sections.has('activities') || sections.has('alumni')) ? [{ ar: pickLang('Community', 'المجتمع'), tabs: [
            ...((mgr || sections.has('community')) ? [{ id: 'community' as Tab, ar: pickLang('Community groups', 'جروبات المجتمع'), icon: 'users' }] : []),
            ...((mgr || sections.has('activities') || hasActTab) ? [{ id: 'actadm' as Tab, ar: pickLang('Student activities', 'الأنشطة الطلابية'), icon: 'spark' }] : []),
            ...((mgr || sections.has('alumni')) ? [{ id: 'alumadm' as Tab, ar: pickLang('Graduates', 'الخريجين'), icon: 'cap', badge: alumQueue }] : []),
        ] }] : []),
        /* مشرف القسم مالوش دعوة بالملفات والجداول: تاباته بتوهمه بصلاحيات مش عنده. */
        ...((mgr || sections.size === 0) ? [{ ar: tr('adm.group.content'), tabs: [
            { id: 'upload' as Tab, ar: tr('adm.tab.upload'), icon: 'upload' },
            { id: 'files' as Tab, ar: tr('adm.tab.files'), icon: 'books' },
            { id: 'schedule' as Tab, ar: tr('adm.tab.schedule'), icon: 'clock' },
            { id: 'batch' as Tab, ar: tr('adm.tab.batch'), icon: 'users' },
        ] }] : []),

        ...(mgr ? [{ ar: tr('adm.group.team'), tabs: [
            { id: 'admins' as Tab, ar: tr('adm.tab.admins'), icon: 'user' },
            /* ٢٩ ديسمبر: شاشة «إضافة مراقب» كانت مبنية من غير مدخل في الشريط،
               فكانت مستحيلة الفتح حتى للسوبر أدمن. سوبر أدمن بس. */
            ...(isSuper ? [{ id: 'observers' as Tab, ar: pickLang('Add an observer', 'إضافة مراقب'), icon: 'user' }] : []),
            { id: 'team' as Tab, ar: tr('adm.tab.team'), icon: 'users' },
        ] }, { ar: tr('adm.group.requests'), tabs: [
            { id: 'approvals' as Tab, ar: isSuper ? tr('adm.tab.approvals') : tr('adm.tab.my_requests'), icon: 'shield', badge: isSuper ? pending : 0 },
            { id: 'changes' as Tab, ar: pickLang('Academic change requests', 'طلبات تغيير البيانات'), icon: 'cap' },
        ] }] : []),
        ...(isSuper ? [{ ar: tr('adm.group.system'), tabs: [
            { id: 'grades' as Tab, ar: pickLang('Grade scale', 'مقياس التقديرات'), icon: 'target' },
            { id: 'misses' as Tab, ar: pickLang('Searches with no result', 'بحث بلا نتيجة'), icon: 'search' },
            { id: 'usage' as Tab, ar: pickLang('What students open', 'الاستخدام'), icon: 'target' },
            { id: 'content' as Tab, ar: tr('adm.tab.content'), icon: 'journal' },
            { id: 'news' as Tab, ar: tr('adm.tab.news'), icon: 'spark' },
            { id: 'opps' as Tab, ar: tr('adm.tab.opps'), icon: 'briefcase' },
            { id: 'sch' as Tab, ar: tr('adm.tab.sch'), icon: 'cap' },
            { id: 'exp' as Tab, ar: tr('adm.tab.exp'), icon: 'users' },
            { id: 'sugg' as Tab, ar: tr('adm.tab.sugg'), icon: 'megaphone' },
            { id: 'msgs' as Tab, ar: tr('adm.tab.msgs'), icon: 'mail' },
            { id: 'notifs' as Tab, ar: tr('adm.tab.notifs'), icon: 'bell' },
            { id: 'acad' as Tab, ar: tr('adm.tab.acad'), icon: 'cap' },
            { id: 'rescats' as Tab, ar: tr('adm.tab.rescats'), icon: 'books' },
            { id: 'com' as Tab, ar: tr('adm.tab.com'), icon: 'users' },
            { id: 'accounts' as Tab, ar: tr('adm.tab.accounts'), icon: 'users' },
            { id: 'feedback' as Tab, ar: tr('adm.tab.feedback'), icon: 'users' },
            { id: 'adocs' as Tab, ar: tr('adm.tab.adocs'), icon: 'books' },
            { id: 'trash' as Tab, ar: pickLang('Trash', 'سلة المحذوفات'), icon: 'shield' },
            { id: 'audit' as Tab, ar: tr('adm.tab.audit'), icon: 'shield' },
            { id: 'logins' as Tab, ar: tr('adm.tab.logins'), icon: 'shield' },
        ] }] : []),
    ];


    /* التابات المسموحة: null = كل التابات (الوضع القديم). «نظرة عامة» تفضل دايمًا. */
    /* التابات من الداتابيز (my_admin_tabs) مش من منطق مكرر هنا: الجذر بيرجع null = كل التابات،
       والحساب بلا جرانت بيرجع {} = مفيش تابات (SEC-009)، وغير كده التابات المتعيّنة. */
    const allowed = dbTabs === undefined ? new Set<string>() : dbTabs;
    /* حساب من غير أي تاب متعيّن: بطاقة تقول ده بالاسم، بدل ٣٣ تاب كلها بترجع 403. */
    if (allowed !== null && allowed.size === 0) {
        return <section className="azu-section azu-flow">{head}
            <div className="azu-admin-card" dir="auto" role="status">
                <h3 className="azu-admin-h">{pickLang('No scope assigned', 'مالكش نطاق متعيّن')}</h3>
                <p>{pickLang('This account can sign in, but no admin tabs have been assigned to it, so the panel stays closed. Ask the platform owner to set the tabs you may open.', 'الحساب ده يقدر يسجّل دخول، بس مفيش تابات إشراف متعيّنة له، فاللوحة مقفولة. اطلب من مالك المنصة يحددلك التابات اللي تفتحها.')}</p>
            </div>
        </section>;
    }
    const visGroups = allowed === null ? groups : groups
        .map((gr) => ({ ...gr, tabs: gr.tabs.filter((t) => t.id === 'overview' || allowed.has(t.id)) }))
        .filter((gr) => gr.tabs.length > 0);
    const canTab = (t: string) => allowed === null || t === 'overview' || allowed.has(t);
    /* بند «الأقسام» (٢٩ ديسمبر): مشرف القسم التعيين كان بيديله تاب قسمه، بس التاب
       مكانش بيظهر له أصلًا لأن (rescats/sch) كانوا متحطّطين جوه مجموعة السوبر أدمن،
       فكان بيشوف «نظرة عامة» وبس. دلوقتي تاب القسم بيتضاف من SECTION_TAB —
       نفس المصدر اللي التعيين بياخد منه — وبيعدّي على نفس بوابة canTab. */
    const SECTION_TAB_DEF: Record<string, { ar: string; en: string }> = {
        research: { ar: 'تصنيفات المصادر', en: 'Resource categories' },
        scholarships: { ar: 'المنح', en: 'Scholarships' },
    };
    const extraSectionTabs = Array.from(sections)
        .map((sec) => SECTION_TAB[sec])
        .filter((t) => !!t && !!SECTION_TAB_DEF[t])
        .filter((t) => canTab(t))
        .filter((t) => !visGroups.some((gr) => gr.tabs.some((x) => x.id === t)));
    const navGroups = extraSectionTabs.length
        ? [...visGroups, { ar: pickLang('Your section', 'قسمك'), tabs: extraSectionTabs.map((id) => ({ id: id as Tab, ar: pickLang(SECTION_TAB_DEF[id].en, SECTION_TAB_DEF[id].ar), icon: 'books' as const })) }]
        : visGroups;
    const tabVisible = navGroups.some((gr) => gr.tabs.some((t) => t.id === tab));
    const cur: Tab = tabVisible ? tab : 'overview';
    /* المشرف لو فتح تاب مش في نطاقه: منقولهوش لنظرة عامة في صمت — نقول له السبب. */
    const outOfScope = !tabVisible && tab !== 'overview';
    return <section className="azu-section azu-flow">
        {head}
        {loadErr && <p className="azu-admin-err" dir="auto" role="alert">{loadErr}</p>}
        <div className="azu-admin-shell">
            <AdminTabNav groups={navGroups} cur={cur} pick={pick} label={tr('adm.nav_label')} />
            <div className="azu-admin-main">
                {outOfScope && <p className="azu-admin-note" dir="auto" role="status">{tr('adm.t.tab_out_of_scope')}</p>}
                {cur === 'overview' && <OverviewPanel role={role} g={g} files={files} mineFiles={mineFiles} isSuper={!!isSuper} isFacultyAdmin={isFacultyAdmin} facultyIds={facultyIds} requests={requests} reload={reload} go={pick} canTab={canTab} />}
                {cur === 'stats' && !!isSuper && <StatsBoard />}
                {cur === 'grades' && !!isSuper && <GradeScaleAdmin />}
                {cur === 'misses' && !!isSuper && <SearchMissAdmin />}
                {cur === 'usage' && !!isSuper && <UsageAdmin />}
                {cur === 'overview' && !!isSuper && <YearTransfer />}
                {cur === 'overview' && !!isSuper && <AboutCommentsAdmin />}
                {cur === 'overview' && !isSuper && <TwoFactorCard />}
                {cur === 'upload' && <Uploader grants={g} isSuper={!!isSuper} onUploaded={(row) => setFiles([row, ...files])} />}
                {cur === 'schedule' && <ScheduleAdmin canEdit={(f, d, y) => canManage(g, !!isSuper, f, d, y)} />}
                {cur === 'batch' && <BatchLinksAdmin canEdit={(f, d, y) => canManage(g, !!isSuper, f, d, y)} />}
                {cur === 'files' && <FilesList grants={g} isSuper={!!isSuper} files={files} setFiles={setFiles} hasMore={filesMore} onMore={loadMoreFiles} />}
                {cur === 'admins' && isSuper && <GrantsManager grants={g} reload={reload} />}
                {cur === 'observers' && isSuper && <AdminObservers />}
                {cur === 'admins' && isDeptAdmin && <FacultyAdminsPanel dept={deptGrant} grants={g} facultyIds={[deptGrant!.faculty]} requests={requests} reloadAll={reload} />}
                {cur === 'admins' && isFacultyAdmin && <FacultyAdminsPanel grants={g} facultyIds={facultyIds} requests={requests} reloadAll={reload} />}
                {cur === 'team' && teamTiers.length > 0 && <TeamPanel tiers={teamTiers} grants={g} requests={requests} isSuper={!!isSuper} isFacultyAdmin={isFacultyAdmin} reloadAll={reload} />}
                {cur === 'approvals' && (isSuper || isFacultyAdmin || isDeptAdmin) && <RequestsPanel requests={requests} isSuper={!!isSuper} reloadAll={reload} />}
                {cur === 'changes' && mgr && <ProfileChangeAdmin />}
                {cur === 'accounts' && isSuper && <AccountsSection grants={g} />}
                {cur === 'feedback' && isSuper && <FeedbackPanel />}
                {cur === 'audit' && isSuper && <AuditPanel />}
                {cur === 'logins' && isSuper && <SignInPanel />}
                {cur === 'news' && isSuper && <NewsAdmin />}
                {cur === 'opps' && isSuper && <OppAdmin />}
                {cur === 'sch' && isSuper && <SchAdmin />}
                {cur === 'exp' && isSuper && <ExpAdmin />}
                {cur === 'sugg' && isSuper && <SuggAdmin />}
                {cur === 'msgs' && isSuper && <MessagesAdmin />}
                {cur === 'tools' && <ToolsPanel allowed={toolAccess(g)} />}
                {cur === 'community' && <AdminCommunity />}
                {cur === 'actadm' && <AdminActivities />}
                {cur === 'alumadm' && <AdminAlumni />}
                {cur === 'com' && isSuper && <ComAdmin />}
                {cur === 'acad' && isSuper && <AcadAdmin />}
                {cur === 'rescats' && isSuper && <ResCatsAdmin />}
                {cur === 'trash' && isSuper && <TrashPanel />}
                {cur === 'content' && isSuper && <SiteContentAdmin />}
                {cur === 'notifs' && isSuper && <NotifAdmin />}
                {cur === 'adocs' && isSuper && <AdminDocs />}
            </div>
        </div>
    </section>;
}
