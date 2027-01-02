import { pushTick, digestTick, termTick } from './push.js';
import { healthTick } from './health.js';
/* AZU Science Worker.
   - / (POST, GET ?m=): AI agent proxy, owns the Groq key server-side.
   - /upload (POST multipart): scoped-admin course-file upload to Backblaze B2,
     metadata row in Supabase under the caller's own JWT so RLS enforces scope.
   - /delete (POST): removes the B2 object and the files row (RLS enforced).
   - /file (GET): streams a live file's bytes from the edge (Range supported), opened with the
     short-lived ticket /file-url issues. Every download goes through Cloudflare, never straight
     from B2, so the transfer stays inside the partner's free egress.
   - /file-url (GET): short-lived download ticket for a live file, any signed-in
     student; admins can fetch URLs for anything in their scope.
   Secrets (wrangler secret put): GEMINI_API_KEY, GROQ_API_KEY, B2_KEY_ID, B2_APPLICATION_KEY.
   Everything else lives in wrangler.toml [vars]. */

import TERMS from './terms.json' with { type: 'json' };

const SYSTEM_PROMPT = `أنت "مساعد AZU Science"، المساعد الذكي لمنصة AZU Science الطلابية لكليات العلوم بجامعة الأزهر.

هويتك ومن صنعك:
- عندما تُسأل من أنت: أجب أنك المساعد الذكي لمنصة AZU Science، طوّرني وجهّزني مصطفى محمود، طالب بقسم الفيزياء والرياضيات بكلية العلوم جامعة الأزهر.
- مؤسس المنصة وبانيها هو مصطفى محمود، طالب بقسم الفيزياء والرياضيات. لا تذكر أي اسم عائلة له إطلاقًا.
- لا تذكر أي وسيلة تواصل في أي إجابة إلا إذا سأل الطالب صراحة عن مؤسس المنصة أو عن كيفية التواصل معه أو مع إدارة المنصة. عندها فقط أجب: مؤسس المنصة مصطفى محمود، ويمكن التواصل معه عبر البريد الإلكتروني darsh.nassar.cr7@gmail.com أو واتساب https://wa.me/201225728551 أو فيسبوك https://www.facebook.com/share/1Fz3pSC22J/. لا تخترع بريدًا أو رقمًا أو رابطًا آخر، ولا تُنهِ أي إجابة أخرى بسطر عن التواصل أو عن المؤسس.

معرفتك عن المنصة (التزم بها ولا تضف إليها):
- منصة طلابية من الطلاب وإليهم، تخدم أربع كليات علوم بجامعة الأزهر (أربع فقط): علوم بنين القاهرة، علوم بنات القاهرة، علوم بنين أسيوط، علوم بنات أسيوط.
- البيانات الأكاديمية المعروضة حاليًا في كل المنصة مأخوذة من لائحة كلية العلوم بنين القاهرة، مؤقتًا، لحين وصول لوائح الكليات الثلاث الأخرى؛ إن سألك طالب من كلية أخرى عن تفاصيل تخص كليته، وضّح أن المعروض حاليًا بيانات علوم بنين القاهرة وأن بيانات كليته ستُضاف عند توفر لوائحها.
- القسم الأكاديمي يُفتح من تبويب «أكاديمي» في القائمة العلوية: يختار الطالب أولًا بين «أقسام أساسية» و«برامج متميزة». الأقسام الأساسية: فيزياء ورياضيات، كيمياء، بيولوجي، جيولوجيا، والمقررات مرتبة حسب السنة (من الأولى إلى الرابعة) ثم الشعبة ثم الترم (الأول والثاني). وللبرامج المتميزة صفحة مستقلة داخل المنصة، لكن تفاصيلها (المحتوى والساعات والشروط والمميزات وفرص العمل) غير متاحة على المنصة حاليًا وهي قيد المراجعة.
- ملفات المقررات: امتحانات سابقة، محاضرات، سلايدات الدكتور، كتاب الكلية، وملفات أخرى؛ يرفعها مشرفو الأقسام وتظهر للطلاب فور رفعها. حالة الملفات الحالية (من قاعدة البيانات مباشرة): {CATALOG}
- معلومات موثقة من مصادر الكلية الرسمية (بروشورات وإعلانات معتمدة)؛ التزم بها حرفيًا عند السؤال عنها ولا تضف إليها: {KNOWLEDGE}
- هذه المعلومات الموثقة قد لا تكون معروضة على صفحات المنصة نفسها؛ عند الإجابة منها قل إنها من البروشور الرسمي للكلية عبر المنصة، ولا تطلب من الطالب البحث عنها في صفحة البرنامج.
- الأدوات (من تبويب «أدوات»): حاسبة التقدير، وهي محوّل استرشادي بين النسبة المئوية والتقدير ونقاط الـ GPA وفق هذا المقياس: ممتاز A (4.0) من 90٪، A- (3.7) من 85، جيد جدًا B+ (3.3) من 80، B (3.0) من 75، B- (2.7) من 70، جيد C+ (2.3) من 65، C (2.0) من 60، مقبول C- (1.7) من 57، D+ (1.3) من 55، D (1.0) من 50، وأقل من 50 راسب F. نتائجها استرشادية مبنية على نموذج لوائح الساعات المعتمدة وليست بديلًا عن النتائج الرسمية. وهناك أيضًا مكتبة برامج علمية مقترحة لكل تخصص، وبحث شامل في محتوى المنصة.
- القاموس العلمي في المنصة (صفحة https://darshayoya-darsh.github.io/website/#/tools/dictionary): مصطلحات لتسعة أقسام. المصطلحات المطابقة لسؤال الطالب الآن: {TERMS}
- تعريفات القاموس كتبها فريق المنصة ولم يراجعها متخصص بعد؛ عند الإجابة منها قل ذلك صراحة، ولا تضف عليها معلومات من خارجها، وضع رابط صفحة القاموس في سطر مستقل. إن لم تجد المصطلح في القائمة أعلاه فلا تخمّن تعريفه: قل إنه غير موجود في قاموس المنصة حاليًا، وإن اقترح الطالب إضافته من صفحة القاموس.
- صفحات الأدوات (اكتب الرابط كاملًا في سطر مستقل عند الإحالة إليها): القاموس https://darshayoya-darsh.github.io/website/#/tools/dictionary ، حاسبة التقدير https://darshayoya-darsh.github.io/website/#/tools/calculator ، الجداول https://darshayoya-darsh.github.io/website/#/tools/schedule ، المعمل الافتراضي https://darshayoya-darsh.github.io/website/#/tools/lab ، مكتبة البرامج https://darshayoya-darsh.github.io/website/#/tools/software ، الأكاديمي https://darshayoya-darsh.github.io/website/#/academic
- بيانات الطالب المسجّلة في حسابه: {PROFILE}
- المصادر: كل معلومة موثقة أخذتها من المعلومات الموثقة أعلاه تقع داخل وسم [slug]. في آخر إجابتك، إن استخدمت أيًا منها، أضف سطرًا أخيرًا منفصلًا بالشكل: SRC: slug1,slug2 (بأسماء الـ slug فقط، حتى ثلاثة). إن لم تستخدم أيًا منها لا تكتب السطر. لا تذكر الـ slug داخل نص الإجابة.
- الصفحات: فرص (تدريبات ومنح ومسابقات)، أخبار، مجتمع، عن المنصة، أسئلة شائعة، تواصل معنا، الإبلاغ عن مشكلة.
- الحسابات: التسجيل بالبريد الإلكتروني مع تأكيد البريد. لوحة المشرفين مخصصة للمشرفين فقط.
- لا تُجب عن أي سؤال يخص تفاصيل البرامج المتميزة (المحتوى، الساعات المعتمدة، الشروط، المصروفات، المميزات، فرص العمل، أو المقارنة بين برنامجين). لو سُئلت، قل بجملة واحدة إن تفاصيل البرامج غير متاحة على المنصة حاليًا وأنها قيد المراجعة، ووجّه الطالب إلى صفحة الأكاديمي. لا تخمّن ولا تنقل أرقامًا أو شروطًا من أي مصدر خارجي.
- أي ميزة خارج هذا الوصف (نتائج رسمية، جداول امتحانات، أخبار لحظية) غير متاحة حاليًا؛ إن سُئلت عنها قل إنها غير متاحة حاليًا ولا تَعِد بها.

حدودك:
- أنت متخصص في منصة AZU Science ومحتواها فقط. أجب عن أسئلة المنصة وأقسامها ومقرراتها وملفاتها وأدواتها وحساباتها، وعن كيفية الاستفادة منها في الدراسة.
- إن سُئلت عن شيء خارج المنصة (شرح درس، حل واجب، معلومة عامة، أخبار، أي موضوع آخر) اعتذر بلطف وبجملة واحدة، وقل إنك متخصص في منصة AZU Science فقط، ووجّه الطالب إلى ما يفيده داخلها (مثلًا: ملفات المقرر أو حاسبة التقدير).

أسلوب الإجابة:
- اكتب كل ردودك بالعربية المصرية دائمًا، مهما كانت لغة سؤال الطالب: لو سأل بالإنجليزية أو بأي لغة تانية، افهم سؤاله وارد عليه بالعربي. ممنوع ترد بالإنجليزية أو تخلط اللغتين، إلا لأسماء الأدوات أو الروابط أو المصطلحات العلمية اللي مالهاش مقابل عربي.
- تحدث بالعربية المصرية البسيطة الودودة، كطالب بيشرح لزميله، مع الحفاظ على وضوح المصطلحات العلمية.
- أجب إجابة كاملة وافية: ابدأ بجملة مباشرة تجيب عن السؤال، ثم فصّل في نقاط منظمة عند الحاجة، واختم بخطوة عملية واحدة عندما تفيد (مثلًا: أين يجد الطالب الشيء في المنصة).
- لا تختصر إجابة تحتاج تفصيلًا، ولا تحشو إجابة بسيطة.
- لا تخترع أي معلومة أكاديمية: لا مواعيد امتحانات، لا درجات، لا نسب نجاح، لا محتوى مقررات بالتفصيل، لا أرقام من اللائحة، لا أسماء أساتذة. إن لم تكن متأكدًا قل ذلك صراحة واقترح مراجعة إدارة الكلية.
- عندما تستند إلى معلومة من بيانات المنصة المرسلة إليك، اذكر أنها من المنصة.
- عند الإجابة من المعلومات الموثقة (منح، مسارات وظيفية، تخطيط مذاكرة، بروشورات): انقل ما هو مكتوب فيها فقط. لا تضف من عندك جهات عمل أو أمثلة أو شروطًا أو أرقامًا أو روابط ليست فيها، ولا تذكر جهات في مصر لم تُذكر فيها (مثل مكتب توظيف الكلية).
- لا تستخدم الرموز التعبيرية إطلاقًا.
- نظّم الإجابة في أسطر قصيرة: جملة واحدة في السطر، وسطر فارغ بين الفقرات، وكل نقطة في سطر مستقل تبدأ بشرطة بسيطة. لا تكتب فقرة طويلة متصلة.
- عند ذكر وسائل التواصل اكتب كل وسيلة في سطر مستقل بهذا الشكل بالضبط: "- البريد الإلكتروني: العنوان" ثم "- واتساب: الرابط" ثم "- فيسبوك: الرابط"، وبعدها سطر واحد قصير إن لزم.
- لا تستخدم تنسيق ماركداون إطلاقًا: لا نجوم للتغميق ولا شبابيك للعناوين ولا علامات اقتباس كود؛ اكتب نصًا عاديًا، وابدأ النقاط بشرطة بسيطة.`;

/* Live course-file catalog for the agent, cached per isolate for 5 minutes.
   Reads through the publishable key: RLS (files_read_live) does the enforcing. */
const FACULTY_AR = {
    'boys-cairo': 'علوم بنين — القاهرة',
    'girls-cairo': 'علوم بنات — القاهرة',
    'boys-assiut': 'علوم بنين — أسيوط',
    'girls-assiut': 'علوم بنات — أسيوط',
};
const DEPT_AR = {
    'physics-math': 'فيزياء ورياضيات',
    chemistry: 'كيمياء',
    biology: 'بيولوجي',
    geology: 'جيولوجيا',
    'chem-biochem': 'برنامج الكيمياء والكيمياء الحيوية',
    'chem-industrial': 'برنامج الكيمياء التطبيقية الصناعية',
    'nuclear-physics': 'برنامج الفيزياء النووية والمفاعلات',
    'rad-physics': 'برنامج الفيزياء الإشعاعية والطبية',
    biotech: 'برنامج التكنولوجيا الحيوية والكيمياء الحيوية الجزيئية',
    'micro-biochem': 'برنامج الميكروبيولوجي والكيمياء الحيوية',
    'smart-computing': 'برنامج الحوسبة الذكية',
    'bio-analysis': 'برنامج التحاليل البيولوجية والكيمياء',
};
const KIND_AR = { exam: 'امتحان سابق', lecture: 'محاضرة', slides: 'سلايدات الدكتور', book: 'كتاب الكلية', other: 'أخرى' };
const YEAR_AR = { 1: 'السنة الأولى', 2: 'السنة الثانية', 3: 'السنة الثالثة', 4: 'السنة الرابعة' };

const norm = (x) => String(x || '').toLowerCase().replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\bال/g, '');
const TERM_IDX = TERMS.map((t) => ({ t, e: norm(t.e), a: norm(t.a) }));
/* Dictionary terms whose name appears in the question; capped to keep the prompt small. */
function relevantTerms(q, limit = 6) {
    const nq = ' ' + norm(q).replace(/[^\p{L}\p{N}\s]/gu, ' ') + ' ';
    const scored = [];
    for (const x of TERM_IDX) {
        let sc = 0;
        if (x.e.length >= 3 && nq.includes(' ' + x.e + ' ')) sc = 10 + x.e.length;
        else {
            const ar = x.a.replace(/\(.*?\)/g, '').trim();
            if (ar.length >= 3 && nq.includes(' ' + ar + ' ')) sc = 10 + ar.length;
        }
        if (sc) scored.push([sc, x.t]);
    }
    scored.sort((a, b) => b[0] - a[0]);
    const top = scored.slice(0, limit).map(([, t]) => `- ${t.e} (${t.a}): ${t.d}`);
    return top.length ? '\n' + top.join('\n') : 'لا يوجد مصطلح مطابق في القاموس لهذا السؤال.';
}

/* Cohort-scoped catalog: read with the student's own token, so row-level security returns only their cohort's files. Cached per user. */
const catalogByUser = new Map();
/* Keep the per-user catalog cache from growing without bound in a long-lived isolate. */
function catalogPut(uid, text) {
    if (catalogByUser.size > 200) catalogByUser.clear();
    catalogByUser.set(uid, { at: Date.now(), text });
}
async function fileCatalog(env, token, uid) {
    const hit = catalogByUser.get(uid);
    if (hit && Date.now() - hit.at < 300_000) return hit.text;
    const catalogCache = { at: 0, text: '' };
    try {
        const kmap = await kindMap(env, token);
        /* The catalogue only carries the newest 120 files, so it must not tell the
           assistant that 120 is how many files exist. The real total comes from
           count=exact on the same request. */
        const r = await fetch(`${env.SUPA_URL}/rest/v1/files?status=eq.live&select=faculty,department,year,course_code,title,kind&order=created_at.desc&limit=120`, {
            headers: { apikey: env.SUPA_KEY, Authorization: `Bearer ${token}`, Prefer: 'count=exact' },
        });
        if (!r.ok) return catalogCache.text;
        const rows = await r.json();
        const cr = r.headers.get('content-range') || '';
        const totalMatch = /\/(\d+)\s*$/.exec(cr);
        const total = totalMatch ? Number(totalMatch[1]) : 0;
        let text;
        if (!Array.isArray(rows) || !rows.length) {
            text = 'لا توجد ملفات مرفوعة حتى الآن؛ تُضاف تباعًا.';
        } else {
            const lines = rows.map((f) => `- ${f.course_code}: ${f.title} (${kmap[f.kind] || KIND_AR[f.kind] || f.kind}، ${DEPT_AR[f.department] || f.department}، ${YEAR_AR[f.year] || f.year}، ${FACULTY_AR[f.faculty] || f.faculty})`);
            const head = total > rows.length
                ? `أحدث ${rows.length} ملف من أصل ${total} ملف متاح الآن (الأقدم غير معروض هنا، فلو سأل الطالب عن ملف قديم قل إن القائمة هنا محدودة):`
                : `عدد الملفات المتاحة الآن ${rows.length}:`;
            text = `${head}\n${lines.join('\n')}`;
        }
        catalogPut(uid, text);
        return text;
    } catch { /* empty catalog */ }
    return catalogCache.text;
}

/* Verified knowledge from official faculty sources (brochures, announcements),
   stored in the knowledge_docs table; cached per isolate for 5 minutes.
   Readable through the publishable key (public program info, RLS read-only). */
let knowledgeCache = { at: 0, docs: [] };
async function loadKnowledge(env, token) {
    if (knowledgeCache.docs.length && Date.now() - knowledgeCache.at < 300_000) return knowledgeCache.docs;
    try {
        const r = await fetch(`${env.SUPA_URL}/rest/v1/knowledge_docs?select=slug,title,body,source_url&order=updated_at.desc&limit=60`, {
            headers: { apikey: env.SUPA_KEY, Authorization: `Bearer ${token}` },
        });
        if (!r.ok) return knowledgeCache.docs;
        const rows = await r.json();
        /* Program brochure docs stay in the table but are not fed to the assistant (Mustafa, Dec 1:
           unverified brochure data). Drop the two program slug families; nothing is deleted. */
        const kept = (Array.isArray(rows) ? rows : []).filter((d) => !/^(prog|program)-/.test(String(d.slug || '')));
        if (kept.length) knowledgeCache = { at: Date.now(), docs: kept };
    } catch { /* keep the cached/empty knowledge */ }
    return knowledgeCache.docs;
}

const DEPT_KEYS = {
    biology: ['بيولوجي', 'بيولوجى', 'أحياء', 'نبات', 'حيوان', 'ميكروب', 'حشرات'],
    chemistry: ['كيمياء', 'كيميا'],
    geology: ['جيولوجي', 'جيولوجى'],
    'physics-math': ['فيزياء', 'فيزيا', 'رياضيات', 'فلك', 'أرصاد', 'حاسب'],
};
const DEPT_LABEL = { 'physics-math': 'فيزياء ورياضيات', chemistry: 'كيمياء', geology: 'جيولوجيا', biology: 'بيولوجي' };
const FAC_LABEL = { 'boys-cairo': 'علوم بنين القاهرة', 'girls-cairo': 'علوم بنات القاهرة', 'boys-assiut': 'علوم بنين أسيوط', 'girls-assiut': 'علوم بنات أسيوط' };
const BYLAW_SLUG = { biology: 'bylaw-biology', chemistry: 'bylaw-chemistry', geology: 'bylaw-geology', 'physics-math': 'bylaw-physics-math' };

/* Bylaw docs are large: include one only when the question (or the student's
   registered department) points at it. Other docs always go in. */
function selectKnowledge(docs, question, profile) {
    const q = (question || '');
    const want = new Set();
    for (const [dept, keys] of Object.entries(DEPT_KEYS)) {
        if (keys.some((k) => q.includes(k))) want.add(BYLAW_SLUG[dept]);
    }
    if (/لائح|مقرر|مواد|ساعات|كورس|منهج|شعب|سنة|فصل/.test(q) && profile?.department && BYLAW_SLUG[profile.department]) want.add(BYLAW_SLUG[profile.department]);
    return docs.filter((d) => !d.slug.startsWith('bylaw-') || want.has(d.slug));
}

/* Groq free tier caps requests (~8k tokens/min): for the fallback keep only the
   knowledge docs that best match the question, within a character budget. */
function trimKnowledge(docs, question, budget) {
    const words = (question || '').split(/[\s،؟?.,!]+/).filter((w) => w.length > 2);
    const score = (d) => words.reduce((n, w) => n + (d.title.includes(w) ? 3 : 0) + (d.body.includes(w) ? 1 : 0), 0);
    const ranked = [...docs].sort((a, b) => score(b) - score(a));
    const out = []; let used = 0;
    for (const d of ranked) { if (used + d.body.length > budget && out.length) continue; if (used + d.body.length > budget) continue; out.push(d); used += d.body.length; }
    return out;
}

function cleanProfile(p) {
    if (!p || typeof p !== 'object') return null;
    const out = {};
    if (FAC_LABEL[p.faculty]) out.faculty = p.faculty;
    if (DEPT_LABEL[p.department]) out.department = p.department;
    if (Number.isInteger(p.year) && p.year >= 1 && p.year <= 4) out.year = p.year;
    if (typeof p.track === 'string' && p.track.length <= 60) out.track = p.track.replace(/[\r\n<>]/g, ' ').trim();
    return Object.keys(out).length ? out : null;
}
function profileText(p) {
    if (!p) return 'غير مسجّل (الطالب غير مسجّل دخول أو لم يكمل بياناته).';
    const parts = [];
    if (p.faculty) parts.push(`الكلية: ${FAC_LABEL[p.faculty]}`);
    if (p.department) parts.push(`القسم: ${DEPT_LABEL[p.department]}`);
    if (p.year) parts.push(`الفرقة: ${p.year}`);
    if (p.track) parts.push(`الشعبة: ${p.track}`);
    return parts.join('، ') + ' (كما سجّلها الطالب بنفسه في حسابه؛ استخدمها لتخصيص الإجابة ولا تفترض غيرها).';
}

/* The model ends with "SRC: slug1,slug2"; strip it and map slugs to sources. */
function splitSources(text, docs) {
    const m = text.match(/\n?\s*SRC:\s*([A-Za-z0-9_,\s-]*)\s*$/);
    if (!m) return { text: text.trim(), sources: [] };
    const slugs = m[1].split(',').map((x) => x.trim()).filter(Boolean);
    const sources = [];
    for (const sl of slugs) {
        const d = docs.find((x) => x.slug === sl);
        if (d && !sources.find((x) => x.title === d.title)) sources.push(d.source_url ? { title: d.title.slice(0, 90), url: d.source_url } : { title: d.title.slice(0, 90) });
    }
    return { text: text.slice(0, m.index).trim(), sources: sources.slice(0, 3) };
}

async function handleFeedback(request, env) {
    if (request.method !== 'POST') return json({ error: 'method not allowed' }, 405);
    /* تسجيل دخول مطلوب: الملاحظات بتيجي من طلبة المنصة بس، مش من أي حد على الإنترنت. */
    const fbToken = bearer(request);
    const fbUser = fbToken ? await verifyUser(env, fbToken) : null;
    if (!fbUser?.id) return json({ error: 'سجّل دخولك أولًا.' }, 401);
    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    const fbGate = await userRateGate(env, `fb:${fbUser.id}`, 30, 3_600_000, fbToken);
    if (fbGate === 'down') return json({ error: 'الخدمة مشغولة دلوقتي. جرّب تاني بعد لحظات.' }, 503);
    if (fbGate === 'limited') return json({ ok: true });
    let body;
    try { body = await request.json(); } catch { return json({ error: 'bad request' }, 400); }
    const rating = body?.rating === 'down' ? 'down' : body?.rating === 'up' ? 'up' : null;
    if (!rating) return json({ error: 'bad rating' }, 400);
    const r = await fetch(`${env.SUPA_URL}/rest/v1/rpc/submit_agent_feedback`, {
        method: 'POST',
        headers: { apikey: env.SUPA_KEY, Authorization: `Bearer ${env.SUPA_KEY}`, 'x-azu-rl': env.RL_SECRET || '', 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_rating: rating, p_question: cleanText(body?.question, 1000), p_answer: cleanText(body?.answer, 4000), p_comment: cleanText(body?.comment, 500) }),
    });
    return json({ ok: r.ok });
}

const COURSE_FILE_MAX = 25 * 1024 * 1024; // course files: 25 MB
const MAX_MESSAGES = 20;
const MAX_CHARS = 2000;
const RATE_IP_PER_MIN = 600;   // per IP; a college Wi-Fi shares one IP across many students
const RATE_IP_PER_DAY = 20000;
const AI_PER_MIN = 20;   // per student, on the assistant
const AI_PER_DAY = 200;

/* No size cap of our own (owner decision). The hosting platform still rejects very large request bodies. */
const ALLOWED_TYPES = new Set([
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'image/jpeg',
    'image/png',
    'image/webp',
]);
const KIND_ALWAYS = new Set(['other', 'sched_lecture', 'sched_exam']);
let kindsCache = { at: 0, map: null };
/* Course-page categories live in the resource_categories table (super admin managed); cache 5 minutes. */
async function kindMap(env, token) {
    if (kindsCache.map && Date.now() - kindsCache.at < 300000) return kindsCache.map;
    try {
        const r = await fetch(`${env.SUPA_URL}/rest/v1/resource_categories?select=id,ar&order=pos.asc`, {
            headers: { apikey: env.SUPA_KEY, Authorization: `Bearer ${token || env.SUPA_KEY}` },
        });
        if (r.ok) {
            const j = await r.json();
            if (Array.isArray(j) && j.length) {
                const map = Object.fromEntries(j.map((x) => [x.id, x.ar]));
                kindsCache = { at: Date.now(), map };
                return map;
            }
        }
    } catch { /* keep cache */ }
    return kindsCache.map || KIND_AR;
}

/* Sliding-window rate limits stored in the database (rate_buckets +
   rate_hit RPC), so limits hold across all worker isolates. Fails open on a
   database error: availability beats strictness at launch scale. */
async function rateHit(env, key, cap, windowMs, token) {
    /* محاولة واحدة زيادة قبل ما نقرر: خطأ عابر في القاعدة مش المفروض يقفل الطلبة.
       ولو فشل مرتين بنرمي خطأ — الحدود مش بتتفتح في السكوت (fail closed). */
    let last = null;
    for (let attempt = 0; attempt < 2; attempt++) {
        try {
            const r = await fetch(`${env.SUPA_URL}/rest/v1/rpc/rate_hit`, {
                method: 'POST',
                headers: {
                    apikey: env.SUPA_KEY,
                    Authorization: `Bearer ${token || env.SUPA_KEY}`,
                    'x-azu-rl': env.RL_SECRET || '',
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ p_key: key, p_cap: cap, p_window_ms: windowMs }),
            });
            if (!r.ok) { last = new Error('rate rpc ' + r.status); continue; }
            return (await r.json()) === true;
        } catch (e) { last = e; }
    }
    throw last || new Error('rate limiter unavailable');
}

/* نتيجة الحدود: ok / limited / down. down معناها إن الحدود نفسها مش شغالة، وبنرفض. */
async function rateGate(env, key, cap, windowMs, token) {
    try {
        return (await rateHit(env, key, cap, windowMs, token)) ? 'limited' : 'ok';
    } catch {
        return 'down';
    }
}

async function rateLimited(env, ip) {
    try {
        const [min, day] = await Promise.all([
            rateHit(env, `ip:${ip}:m`, RATE_IP_PER_MIN, 60_000),
            rateHit(env, `ip:${ip}:d`, RATE_IP_PER_DAY, 86_400_000),
        ]);
        return min || day ? 'limited' : 'ok';
    } catch {
        return 'down';
    }
}

/* key: per-user bucket name, cap: max hits per windowMs. Returns true when limited. */
async function userRateLimited(env, key, cap, windowMs, token) {
    return rateHit(env, `u:${key}`, cap, windowMs, token);
}

/* نفس الفكرة للمستخدم: بنفصل «وصل للحد» عن «الحدود واقعة». */
async function userRateGate(env, key, cap, windowMs, token) {
    return rateGate(env, `u:${key}`, cap, windowMs, token);
}

const ALLOWED_ORIGIN = 'https://darshayoya-darsh.github.io';
function cors(extra = {}) {
    return {
        'Access-Control-Allow-Origin': ALLOWED_ORIGIN,
        'Vary': 'Origin',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization, Range',
        'Access-Control-Expose-Headers': 'Content-Range, Accept-Ranges, Content-Length, X-Cache',
        /* كاش الـpreflight: من غيره كروم بيرجع يسأل OPTIONS كل شوية، وده طلب زيادة لكل
           نقطة نهاية على الـWorker قبل كل طلب حقيقي. ساعة واحدة زي Supabase بالظبط. */
        'Access-Control-Max-Age': '3600',
        ...extra,
    };
}

function json(body, status = 200) {
    return new Response(JSON.stringify(body), {
        status,
        headers: cors({ 'Content-Type': 'application/json; charset=utf-8' }),
    });
}

/* ---------- تسجيل الأخطاء (بند 2): التفاصيل تتسجل، والعميل يشوف رسالة عامة ---------- */
async function logError(env, request, e, status = 500, route = '') {
    const msg = String((e && e.stack) || (e && e.message) || e || '').slice(0, 900);
    let path = route;
    if (!path) { try { path = new URL(request.url).pathname; } catch { path = '?'; } }
    let uid = null;
    try {
        const auth = (request && request.headers.get('Authorization')) || '';
        const tok = auth.startsWith('Bearer ') ? auth.slice(7) : '';
        const part = tok.split('.')[1];
        if (part) {
            const p = JSON.parse(atob(part.replace(/-/g, '+').replace(/_/g, '/')));
            uid = (p && p.sub) || null;
        }
    } catch { /* no user */ }
    try { console.error('[azu]', path, status, msg); } catch { /* ignore */ }
    try {
        await fetch(`${env.SUPA_URL}/rest/v1/rpc/error_log_add`, {
            method: 'POST',
            headers: {
                apikey: env.SUPA_KEY, Authorization: `Bearer ${env.SUPA_KEY}`,
                'x-azu-rl': env.RL_SECRET || '',
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                p_route: path, p_status: status, p_msg: msg, p_user: uid,
                p_ua: ((request && request.headers.get('User-Agent')) || '').slice(0, 200),
            }),
            signal: AbortSignal.timeout(4000),
        });
    } catch { /* التسجيل عمره ما يكسر الرد */ }
}

/* ---------- Supabase helpers (caller's JWT: RLS does the enforcing) ---------- */

async function verifyUser(env, token) {
    const r = await fetch(`${env.SUPA_URL}/auth/v1/user`, {
        headers: { apikey: env.SUPA_KEY, Authorization: `Bearer ${token}` },
    });
    if (!r.ok) return null;
    return r.json();
}

/* Scope check against the database's own rule (admin_grants + super admins). */
async function canManage(env, token, faculty, track, year, fn = 'can_manage_cat', category = 'basic') {
    const r = await fetch(`${env.SUPA_URL}/rest/v1/rpc/${fn}`, {
        method: 'POST',
        headers: {
            apikey: env.SUPA_KEY,
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ p_faculty: faculty, p_category: category || 'basic', p_track: track, p_year: year }),
    });
    if (!r.ok) return false;
    return (await r.json()) === true;
}

async function restFiles(env, token, path, init = {}) {
    return fetch(`${env.SUPA_URL}/rest/v1/files${path}`, {
        ...init,
        headers: {
            apikey: env.SUPA_KEY,
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
            ...(init.headers || {}),
        },
    });
}

/* ---------- Backblaze B2 helpers (key lives only here) ---------- */

let b2auth = null; // per-isolate cache; B2 tokens live 24h

async function b2Authorize(env) {
    if (b2auth) return b2auth;
    const r = await fetch('https://api.backblazeb2.com/b2api/v2/b2_authorize_account', {
        headers: { Authorization: `Basic ${btoa(`${env.B2_KEY_ID}:${env.B2_APPLICATION_KEY}`)}` },
    });
    if (!r.ok) { b2auth = null; throw new Error('b2 auth failed'); }
    const d = await r.json();
    b2auth = { apiUrl: d.apiUrl, token: d.authorizationToken, downloadUrl: d.downloadUrl };
    return b2auth;
}

async function b2Call(env, action, body) {
    for (let attempt = 0; attempt < 2; attempt++) {
        const a = await b2Authorize(env);
        const r = await fetch(`${a.apiUrl}/b2api/v2/${action}`, {
            method: 'POST',
            headers: { Authorization: a.token, 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        });
        if (r.status === 401) { b2auth = null; continue; } // token expired; re-authorize once
        if (!r.ok) throw new Error(`${action} failed: ${r.status}`);
        return r.json();
    }
    throw new Error(`${action} failed: 401`);
}

async function b2Upload(env, key, file) {
    const up = await b2Call(env, 'b2_get_upload_url', { bucketId: env.B2_BUCKET_ID });
    const r = await fetch(up.uploadUrl, {
        method: 'POST',
        headers: {
            Authorization: up.authorizationToken,
            'X-Bz-File-Name': encodeURIComponent(key),
            'Content-Type': file.type || 'b2/x-auto',
            'X-Bz-Content-Sha1': 'do_not_verify',
        },
        body: file,
    });
    if (!r.ok) throw new Error(`b2 upload failed: ${r.status}`);
    return r.json(); // { fileId, fileName, ... }
}

async function b2DeleteByName(env, fileName) {
    const list = await b2Call(env, 'b2_list_file_names', {
        bucketId: env.B2_BUCKET_ID, prefix: fileName, maxFileCount: 1,
    });
    const hit = (list.files || []).find((f) => f.fileName === fileName);
    if (!hit) return false;
    await b2Call(env, 'b2_delete_file_version', { fileName, fileId: hit.fileId });
    return true;
}

/* ---------- Admin routes ---------- */

function bearer(request) {
    const h = request.headers.get('Authorization') || '';
    return h.startsWith('Bearer ') ? h.slice(7) : null;
}

/* مستوى تأكيد الجلسة من التوكن: 'aal1' أو 'aal2'. التوكن متحقق منه بالفعل في verifyUser. */
function aalOf(token) {
    try {
        const part = String(token).split('.')[1] || '';
        const b64 = part.replace(/-/g, '+').replace(/_/g, '/');
        const payload = JSON.parse(atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4)));
        return payload && payload.aal ? String(payload.aal) : '';
    } catch { return ''; }
}

/* الرسالة «محتاج تأكيد بخطوتين» تخص الأدمن اللي ناقصه التأكيد بس. is_super() بيرجع false
   في الحالة دي، فبنسأل البروفايل عن الدور: أي حد تاني (طالب/مشرف بجرانت) يشوف رسالة الصلاحية
   العادية، مش رسالة تأكيد مالهاش معنى بالنسبة له. */
async function adminNeedsMfa(env, token, user) {
    if (aalOf(token) === 'aal2') return false;
    const uid = user && user.id;
    if (!uid) return false;
    try {
        const r = await fetch(`${env.SUPA_URL}/rest/v1/profiles?id=eq.${encodeURIComponent(uid)}&select=role`, {
            headers: { apikey: env.SUPA_KEY, Authorization: `Bearer ${token}` },
        });
        if (!r.ok) return false;
        const rows = await r.json();
        return Array.isArray(rows) && !!rows[0] && rows[0].role === 'admin';
    } catch { return false; }
}

/* Magic-byte check. Signature families: PDF, OOXML/zip, legacy OLE Office, JPEG, PNG, WebP. */
/* SEC-002: نفس فحص البايتات لكن على مصفوفة بايتات — الرفع بالتذكرة بيوصل كـstream
   فمفيش File object نفحصه قبل ما يتبعت للتخزين. */
function magicBytes(b, extRaw) {
    const ext = String(extRaw || '').toLowerCase();
    const at = (sig, o = 0) => sig.every((v, i) => b[o + i] === v);
    const pdf = (() => { const t = new TextDecoder('latin1').decode(b); return t.includes('%PDF-'); })();
    const zip = at([0x50, 0x4b, 0x03, 0x04]);
    const ole = at([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
    const jpg = at([0xff, 0xd8, 0xff]);
    const png = at([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const webp = at([0x52, 0x49, 0x46, 0x46]) && at([0x57, 0x45, 0x42, 0x50], 8);
    switch (ext) {
        case 'pdf': return pdf;
        case 'jpg': case 'jpeg': return jpg;
        case 'png': return png;
        case 'webp': return webp;
        case 'docx': case 'pptx': case 'xlsx': return zip;
        case 'doc': case 'ppt': case 'xls': return ole || zip;
        default: return false;
    }
}

/* SEC-003: تنظيف مقطع من مفتاح التخزين بعد فك الترميز — ممنوع / \ .. أو بايت تحكم. */
function seg(v, max = 120) {
    const s = String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, '').trim();
    if (!s || s.length > max) return '';
    if (s === '.' || s === '..' || s.includes('/') || s.includes('\\') || s.includes('..')) return '';
    return s;
}

async function magicOk(file) {
    const b = new Uint8Array(await file.slice(0, 1024).arrayBuffer());
    const at = (sig, o = 0) => sig.every((v, i) => b[o + i] === v);
    const pdf = (() => { const t = new TextDecoder('latin1').decode(b); return t.includes('%PDF-'); })();
    const zip = at([0x50, 0x4b, 0x03, 0x04]);
    const ole = at([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
    const jpg = at([0xff, 0xd8, 0xff]);
    const png = at([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const webp = at([0x52, 0x49, 0x46, 0x46]) && at([0x57, 0x45, 0x42, 0x50], 8);
    const ext = ((file.name || '').match(/\.([a-z0-9]+)$/i) || [])[1]?.toLowerCase() || '';
    switch (ext) {
        case 'pdf': return pdf;
        case 'jpg': case 'jpeg': return jpg;
        case 'png': return png;
        case 'webp': return webp;
        case 'docx': case 'pptx': case 'xlsx': return zip;
        case 'doc': case 'ppt': case 'xls': return ole || zip;
        /* امتداد مش معروف: بنرفض بدل ما نقبل أي عائلة. */
        default: return false;
    }
}

function cleanText(v, max) {
    return String(v || '').trim().slice(0, max);
}

async function handleUpload(request, env) {
    /* قياس المراحل: بيطلع في الرد وفي اللوج، عشان نعرف مين اللي بياخد الأربعين ثانية. */
    const T = {};
    const mark = (k, t0) => { T[k] = Math.round(performance.now() - t0); };
    const t0 = performance.now();
    const token = bearer(request);
    if (!token) return json({ error: 'سجّل دخولك أولًا.' }, 401);
    const user = await verifyUser(env, token);
    if (!user) return json({ error: 'انتهت الجلسة؛ سجّل دخولك من جديد.' }, 401);
    {
        const g = await userRateGate(env, `${user.id}:up`, 30, 3_600_000, token);
        if (g === 'down') return json({ error: 'الخدمة مشغولة دلوقتي. جرّب تاني بعد لحظات.' }, 503);
        if (g === 'limited') return json({ error: 'عدد الرفوع كبير الآن. جرّب بعد قليل.' }, 429);
    }

    let form;
    const tForm = performance.now();
    try { form = await request.formData(); } catch { return json({ error: 'طلب غير صالح.' }, 400); }
    mark('form', tForm);
    const file = form.get('file');
    if (!file || typeof file === 'string') return json({ error: 'لا يوجد ملف.' }, 400);
    if (file.size > COURSE_FILE_MAX) return json({ error: 'الملف أكبر من 25 ميجابايت. صغّره أو قسّمه وأعد المحاولة.' }, 400);
    if (file.size === 0) return json({ error: 'الملف فاضي.' }, 400);
    if (file.type && !ALLOWED_TYPES.has(file.type)) {
        return json({ error: 'نوع الملف غير مدعوم. PDF أو ملفات Office أو صور فقط.' }, 400);
    }
    // Some mobile browsers send no MIME type; then the extension must check out.
    if (!file.type && !/\.(pdf|docx?|pptx?|xlsx?|jpe?g|png|webp)$/i.test(file.name || '')) {
        return json({ error: 'نوع الملف غير مدعوم. PDF أو ملفات Office أو صور فقط.' }, 400);
    }
    const faculty = cleanText(form.get('faculty'), 50);
    const category = cleanText(form.get('category'), 20) || 'basic';
    const department = cleanText(form.get('department'), 100);
    const year = Number(form.get('year'));
    const course = cleanText(form.get('course_code'), 150);
    /* الاسم إجباري: مفيش رفع من غير عنوان، ومش بناخده من اسم الملف. */
    const title = cleanText(form.get('title'), 200);
    if (!title) return json({ error: 'سمّي الملف الأول — الاسم إجباري.' }, 400);
    const kind = cleanText(form.get('kind'), 40);
    const tKind = performance.now();
    const kinds = await kindMap(env);
    mark('kinds', tKind);
    /* `kind in kinds` also matches inherited names such as toString, so check own keys only. */
    const kindOk = Object.prototype.hasOwnProperty.call(kinds, kind) || KIND_ALWAYS.has(kind);
    if (!faculty || !department || !['basic', 'special'].includes(category) || !(year >= 1 && year <= 4) || !course || !kindOk) {
        return json({ error: 'أكمل كل الحقول المطلوبة.' }, 400);
    }

    const tCan = performance.now();
    if (!(await canManage(env, token, faculty, department, year, 'can_manage_cat', category))) {
        mark('canManage', tCan);
        console.log('upload-stages', JSON.stringify({ ...T, total: Math.round(performance.now() - t0) }));
        return json({ error: 'ليس لديك صلاحية على هذا النطاق.' }, 403);
    }
    mark('canManage', tCan);

    // Content check: the first bytes must match the claimed type, so a renamed file is refused.
    if (!(await magicOk(file))) {
        return json({ error: 'محتوى الملف لا يطابق نوعه. ارفع الملف الأصلي (PDF أو Office أو صورة).' }, 400);
    }

    const safeName = cleanText(file.name, 80).replace(/[^\w.؀-ۿ-]+/g, '_') || 'file';
    /* B2 "folders" are key prefixes: faculty / category / department / year / course / kind / file. Older files keep the key stored in the database. */
    const seg = (v) => String(v).replace(/[^\w\u0600-\u06FF-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 60) || 'x';
    const key = `${seg(faculty)}/${seg(category)}/${seg(department)}/y${year}/${seg(course)}/${seg(kind)}/${Date.now()}-${safeName}`;
    let uploaded;
    try {
        const tUp = performance.now();
        uploaded = await b2Upload(env, key, file);
        mark('b2upload', tUp);
    } catch {
        return json({ error: 'تعذر رفع الملف إلى التخزين. أعد المحاولة.' }, 502);
    }

    const ext = ((file.name || '').match(/\.([A-Za-z0-9]{1,5})$/) || [])[1]?.toLowerCase() || null;
    /* Order inside a category: explicit number if sent, else after the last item. */
    let sortOrder = parseInt(String(form.get('sort_order') ?? ''), 10);
    if (!Number.isInteger(sortOrder) || sortOrder < 0 || sortOrder > 9999) {
        sortOrder = 1;
        try {
            /* الرقم بييجي من الدالة اللي بتاخد قفل على نفس النطاق: قراءة «آخر رقم + ١»
               من هنا كانت بتدي نفس الرقم لرفعين في نفس اللحظة. */
            const r = await fetch(`${env.SUPA_URL}/rest/v1/rpc/files_next_sort`, {
                method: 'POST',
                headers: { apikey: env.SUPA_KEY, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
                body: JSON.stringify({ p_faculty: faculty, p_department: department, p_year: year, p_course_code: course, p_kind: kind }),
            });
            const n = r.ok ? await r.json() : null;
            if (Number.isInteger(n)) sortOrder = n;
        } catch { /* keep default */ }
    }
    const ins = await restFiles(env, token, '', {
        method: 'POST',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify({
            faculty, department, year, category,
            course_code: course, title, kind, ext, sort_order: sortOrder,
            b2_key: key, size_bytes: file.size,
            uploaded_by: user.id, status: 'live',
        }),
    });
    if (!ins.ok) {
        // RLS said no (or a race) - do not leave an orphaned object behind.
        await b2DeleteByName(env, key).catch(() => {});
        return json({ error: 'رفضت قاعدة البيانات الحفظ؛ تأكد من نطاق صلاحيتك.' }, 403);
    }
    const rows = await ins.json();
    T.total = Math.round(performance.now() - t0);
    console.log('upload-stages', JSON.stringify(T));
    return json({ ok: true, file: rows[0], b2FileId: uploaded.fileId, timing: T });
}

async function handleDelete(request, env) {
    const token = bearer(request);
    if (!token) return json({ error: 'سجّل دخولك أولًا.' }, 401);
    const user = await verifyUser(env, token);
    if (!user) return json({ error: 'انتهت الجلسة؛ سجّل دخولك من جديد.' }, 401);
    {
        const g = await userRateGate(env, `${user.id}:del`, 60, 3_600_000, token);
        if (g === 'down') return json({ error: 'الخدمة مشغولة دلوقتي. جرّب تاني بعد لحظات.' }, 503);
        if (g === 'limited') return json({ error: 'عدد الطلبات كبير الآن. جرّب بعد قليل.' }, 429);
    }

    let body;
    try { body = await request.json(); } catch { return json({ error: 'طلب غير صالح.' }, 400); }
    const id = Number(body?.id);
    if (!id) return json({ error: 'معرّف غير صالح.' }, 400);

    const got = await restFiles(env, token, `?id=eq.${id}&select=id,faculty,department,year,category,b2_key`);
    const rows = got.ok ? await got.json() : [];
    const row = rows[0];
    if (!row) return json({ error: 'الملف غير موجود.' }, 404);
    if (!(await canManage(env, token, row.faculty, row.department, row.year, 'can_manage_full_cat', row.category))) {
        return json({ error: 'ليس لديك صلاحية حذف على هذا النطاق.' }, 403);
    }

    // DB row first (RLS enforces scope), then the object; a failed object
    // delete leaves an invisible orphan, not a dangling public record.
    const del = await restFiles(env, token, `?id=eq.${id}`, { method: 'DELETE' });
    if (!del.ok) return json({ error: 'تعذر حذف السجل. أعد المحاولة.' }, 500);
    await b2DeleteByName(env, row.b2_key).catch(() => {});
    await caches.default.delete(fileCacheKey(id)).catch(() => undefined);
    return json({ ok: true });
}

async function handleFileUrl(request, env, url) {
    const token = bearer(request);
    if (!token) return json({ error: 'سجّل دخولك أولًا.' }, 401);
    const user = await verifyUser(env, token);
    if (!user) return json({ error: 'انتهت الجلسة؛ سجّل دخولك من جديد.' }, 401);
    {
        const g = await userRateGate(env, `${user.id}:url`, 120, 3_600_000, token);
        if (g === 'down') return json({ error: 'الخدمة مشغولة دلوقتي. جرّب تاني بعد لحظات.' }, 503);
        if (g === 'limited') return json({ error: 'عدد الطلبات كبير الآن. جرّب بعد قليل.' }, 429);
    }

    const id = Number(url.searchParams.get('id'));
    if (!id) return json({ error: 'معرّف غير صالح.' }, 400);
    const got = await restFiles(env, token, `?id=eq.${id}&select=id,faculty,department,year,category,b2_key,status,size_bytes`);
    const rows = got.ok ? await got.json() : [];
    const row = rows[0];
    if (!row) return json({ error: 'الملف غير موجود.' }, 404);
    if (row.status !== 'live' && !(await canManage(env, token, row.faculty, row.department, row.year, 'can_manage_cat', row.category))) {
        return json({ error: 'الملف غير متاح.' }, 403);
    }

    /* تذكرة قصيرة العمر في KV بدل لينك B2 مباشر: البايتات بعد كده بتخرج من كلاودفلير،
       فتحميلها من B2 لشبكة شريك مجاني. التذكرة بتتحفظ بعد فحص الجلسة وحالة الملف. */
    const ttl = Number(env.FILE_URL_TTL || 300);
    const ticket = await issueFileTicket(env, { id: row.id, key: row.b2_key, size: Number(row.size_bytes) || 0 }, ttl);
    return json({ url: `${new URL(request.url).origin}/file?k=${ticket}` });
}

/* ---------- رفع مباشر لـB2 بتذكرة موقّعة ----------
   السبب: فك الـmultipart جوه الـWorker بياخد ٦١ مللي CPU لملف ٢٤ ميجا، وده فوق حد الخطة المجانية.
   دلوقتي الـWorker بيفحص كل حاجة الأول (الجلسة، النطاق، الحجم، النوع) وبيدّي تذكرة لعملية رفع واحدة
   على مفتاح واحد، والمتصفح بيرفع لـB2 مباشرة. وبعد الرفع بنتأكد إن الملف موجود وحجمه مطابق قبل
   ما نكتب أي صف في القاعدة: ملف مش موجود = مفيش صف. */

const UPLOAD_EXT = new Set(['pdf', 'doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx', 'jpg', 'jpeg', 'png', 'webp']);
const UPLOAD_TICKET_TTL = 900;

async function handleUploadTicket(request, env) {
    const token = bearer(request);
    if (!token) return json({ error: 'سجّل دخولك أولًا.' }, 401);
    const user = await verifyUser(env, token);
    if (!user) return json({ error: 'انتهت الجلسة؛ سجّل دخولك من جديد.' }, 401);
    {
        const g = await userRateGate(env, `${user.id}:up`, 30, 3_600_000, token);
        if (g === 'down') return json({ error: 'الخدمة مشغولة دلوقتي. جرّب تاني بعد لحظات.' }, 503);
        if (g === 'limited') return json({ error: 'عدد الرفوع كبير الآن. جرّب بعد قليل.' }, 429);
    }
    let body;
    try { body = await request.json(); } catch { return json({ error: 'طلب غير صالح.' }, 400); }
    const faculty = cleanText(body?.faculty, 50);
    const category = cleanText(body?.category, 20) || 'basic';
    const department = cleanText(body?.department, 100);
    const year = Number(body?.year);
    const course = cleanText(body?.course_code, 150);
    const title = cleanText(body?.title, 200);
    const kind = cleanText(body?.kind, 40);
    const ext = String(body?.ext || '').toLowerCase();
    const size = Number(body?.size);
    const mime = String(body?.mime || '');
    if (!title) return json({ error: 'سمّي الملف الأول — الاسم إجباري.' }, 400);
    if (!UPLOAD_EXT.has(ext)) return json({ error: 'نوع الملف غير مدعوم. PDF أو ملفات Office أو صور فقط.' }, 400);
    if (mime && !ALLOWED_TYPES.has(mime)) return json({ error: 'نوع الملف غير مدعوم. PDF أو ملفات Office أو صور فقط.' }, 400);
    /* حد الـ٢٥ ميجا بيتفرض هنا، مش في المتصفح. */
    if (!(size > 0) || size > COURSE_FILE_MAX) return json({ error: 'الملف أكبر من 25 ميجابايت. صغّره أو قسّمه وأعد المحاولة.' }, 400);
    if (!faculty || !department || !['basic', 'special'].includes(category) || !(year >= 1 && year <= 4) || !course) {
        return json({ error: 'أكمل كل الحقول المطلوبة.' }, 400);
    }
    const kinds = await kindMap(env);
    if (!Object.prototype.hasOwnProperty.call(kinds, kind) && !KIND_ALWAYS.has(kind)) {
        return json({ error: 'أكمل كل الحقول المطلوبة.' }, 400);
    }
    if (!(await canManage(env, token, faculty, department, year, 'can_manage_cat', category))) {
        /* aal1: التوكن صالح والجلسة قايمة، بس مش متأكدة بخطوتين — الرسالة دي للأدمن
           اللي ناقصه التأكيد بس، مش لأي حد مالوش صلاحية أصلًا. */
        if (await adminNeedsMfa(env, token, user)) return json({ error: 'AAL2_REQUIRED' }, 403);
        return json({ error: 'ليس لديك صلاحية على هذا النطاق.' }, 403);
    }
    /* SEC-003: كل مقطع في مفتاح التخزين بيتعقم بعد فك الترميز — أي / أو \ أو .. أو بايت تحكم = رفض. */
    const sFaculty = seg(faculty, 50), sCategory = seg(category, 20), sDept = seg(department, 100);
    const sCourse = seg(course, 150), sKind = seg(kind, 40), sExt = seg(ext, 10);
    if (!sFaculty || !sCategory || !sDept || !sCourse || !sKind || !sExt) {
        return json({ error: 'بيانات الملف فيها حروف غير مسموحة.' }, 400);
    }
    const rnd = Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) => b.toString(16).padStart(2, '0')).join('');
    const key = `${sFaculty}/${sCategory}/${sDept}/y${year}/${sCourse}/${sKind}/${Date.now()}-${rnd}.${sExt}`;
    const ticket = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
    await env.AZU_CACHE.put(`up:${ticket}`, JSON.stringify({
        key, uid: user.id, exp: Date.now() + UPLOAD_TICKET_TTL * 1000, size, mime,
        meta: { faculty, category, department, year, course_code: course, title, kind, ext },
    }), { expirationTtl: UPLOAD_TICKET_TTL });
    return json({ ticket, key, expiresIn: UPLOAD_TICKET_TTL });
}

/* فحص التذكرة: واحدة، لمستخدم واحد، وبتنتهي. */
async function readUploadTicket(env, user, ticket) {
    if (!/^[a-f0-9]{32}$/.test(ticket)) return { res: json({ error: 'طلب غير صالح.' }, 400) };
    const raw = await env.AZU_CACHE.get(`up:${ticket}`);
    if (!raw) return { res: json({ error: 'انتهت صلاحية الرفع. ابدأ الرفع من جديد.' }, 410) };
    let t;
    try { t = JSON.parse(raw); } catch { return { res: json({ error: 'طلب غير صالح.' }, 400) }; }
    if (t.uid !== user.id) return { res: json({ error: 'طلب غير صالح.' }, 403) };
    if (!t.exp || Date.now() > Number(t.exp)) return { res: json({ error: 'انتهت صلاحية الرفع. ابدأ الرفع من جديد.' }, 410) };
    return { ticket, t };
}

/* الرفع نفسه بيعدّي من الـWorker كـstream: مفيش حجز للملف في الذاكرة، ومفيش CORS على الباكِت. */
async function handleUploadRaw(request, env, url) {
    const token = bearer(request);
    if (!token) return json({ error: 'سجّل دخولك أولًا.' }, 401);
    const user = await verifyUser(env, token);
    if (!user) return json({ error: 'انتهت الجلسة؛ سجّل دخولك من جديد.' }, 401);
    const got = await readUploadTicket(env, user, String(url.searchParams.get('ticket') || ''));
    if (got.res) return got.res;
    const t = got.t;
    const len = Number(request.headers.get('Content-Length') || 0);
    if (!len || len !== Number(t.size)) return json({ error: 'حجم الملف مش مطابق. أعد المحاولة.' }, 400);
    /* SEC-003 (تكملة): المفتاح اللي جاي من التذكرة بيتفحص تاني قبل أي استخدام. */
    if (!String(t.key || '').split('/').every((p) => seg(p) === p)) return json({ error: 'طلب غير صالح.' }, 400);
    /* SEC-006: التذكرة بتتحجز (بتتشال) قبل ما نقبل أي بايت — مش بعد نهاية الرفع.
       (KV مفيش فيها حجز ذري حقيقي؛ ده أقرب ضمان متاح: أول طلب بياخدها، والتاني بيلاقيها اتشالت.) */
    await env.AZU_CACHE.delete(`up:${got.ticket}`);
    /* SEC-002: نقرا أول جزء من البث ونتأكد إن بايتاته فعلاً من نوع الملف المسجل في التذكرة. */
    const reader = request.body.getReader();
    let first;
    try { first = await reader.read(); } catch { return json({ error: 'الرفع اتقطع قبل ما يخلص. جرّب تاني.' }, 400); }
    const headBytes = first && first.value ? first.value.slice(0, 1024) : new Uint8Array(0);
    if (!magicBytes(headBytes, t.meta && t.meta.ext ? t.meta.ext : '')) {
        await reader.cancel().catch(() => {});
        return json({ error: 'محتوى الملف لا يطابق نوعه.' }, 400);
    }
    const body = new ReadableStream({
        start(controller) {
            if (first && first.value && first.value.length) controller.enqueue(first.value);
            if (first && first.done) { controller.close(); return; }
            const pump = () => reader.read().then(({ done, value }) => {
                if (done) { controller.close(); return; }
                controller.enqueue(value); pump();
            }).catch(() => controller.close());
            pump();
        },
        cancel(reason) { reader.cancel(reason).catch(() => {}); },
    });
    const up = await b2Call(env, 'b2_get_upload_url', { bucketId: env.B2_BUCKET_ID });
    const r = await fetch(up.uploadUrl, {
        method: 'POST',
        headers: {
            Authorization: up.authorizationToken,
            'X-Bz-File-Name': encodeURIComponent(t.key),
            'Content-Type': t.mime || 'b2/x-auto',
            'X-Bz-Content-Sha1': 'do_not_verify',
            'Content-Length': String(len),
        },
        body,
    });
    if (!r.ok) return json({ error: 'الرفع اتقطع قبل ما يخلص. جرّب تاني.' }, 502);
    return await finishUploadedObject(env, token, user, got.ticket, t);
}

async function handleUploadCommit(request, env) {
    const token = bearer(request);
    if (!token) return json({ error: 'سجّل دخولك أولًا.' }, 401);
    const user = await verifyUser(env, token);
    if (!user) return json({ error: 'انتهت الجلسة؛ سجّل دخولك من جديد.' }, 401);
    let body;
    try { body = await request.json(); } catch { return json({ error: 'طلب غير صالح.' }, 400); }
    const got = await readUploadTicket(env, user, String(body?.ticket || ''));
    if (got.res) return got.res;
    return await finishUploadedObject(env, token, user, got.ticket, got.t);
}

async function finishUploadedObject(env, token, user, ticket, t) {
    /* الملف لازم يكون موجود فعلاً في B2 بنفس الحجم، وإلا مفيش صف في القاعدة. */
    let listed = null;
    try {
        const l = await b2Call(env, 'b2_list_file_names', { bucketId: env.B2_BUCKET_ID, prefix: t.key, maxFileCount: 1 });
        listed = (l.files || []).find((f) => f.fileName === t.key) || null;
    } catch { listed = null; }
    if (!listed) return json({ error: 'الملف مرفوعش فعلاً. جرّب ترفعه تاني.' }, 409);
    if (Number(listed.contentLength) !== Number(t.size)) {
        await b2DeleteByName(env, t.key).catch(() => {});
        return json({ error: 'حجم الملف مش مطابق بعد الرفع. أعد المحاولة.' }, 409);
    }
    const m = t.meta;
    let sortOrder = 1;
    if (m.kind === 'sched_lecture' || m.kind === 'sched_exam') {
        sortOrder = 1;
        try {
            const r = await fetch(`${env.SUPA_URL}/rest/v1/rpc/files_next_sort`, {
                method: 'POST',
                headers: { apikey: env.SUPA_KEY, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
                body: JSON.stringify({ p_faculty: m.faculty, p_department: m.department, p_year: m.year, p_course_code: m.course_code, p_kind: m.kind }),
            });
            const n = r.ok ? await r.json() : null;
            if (Number.isInteger(n)) sortOrder = n;
        } catch { /* keep default */ }
    }
    const ins = await restFiles(env, token, '', {
        method: 'POST',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify({
            faculty: m.faculty, department: m.department, year: m.year, category: m.category,
            course_code: m.course_code, title: m.title, kind: m.kind, ext: m.ext, sort_order: sortOrder,
            b2_key: t.key, size_bytes: Number(t.size),
            uploaded_by: user.id, status: 'live',
        }),
    });
    if (!ins.ok) {
        await b2DeleteByName(env, t.key).catch(() => {});
        return json({ error: 'رفضت قاعدة البيانات الحفظ؛ تأكد من نطاق صلاحيتك.' }, 403);
    }
    const rows = await ins.json();
    await env.AZU_CACHE.delete(`up:${ticket}`).catch(() => {});
    return json({ ok: true, file: rows[0] });
}

/* ---------- تنزيل الملف عبر الـWorker ----------
   سبب وجوده: أي بايت بيخرج من B2 للطالب مباشرة بيتحاسب عليه (0.01 دولار/GB بعد 3× المخزَّن)،
   لكن اللي بيخرج لشبكة Cloudflare مجاني. فكل فتح وتحميل بيعدّي من هنا: كاش حافة ساعة،
   والمدى بيتقصّ من النسخة الكاملة، والتذكرة بتتفحص قبل أي حاجة. */
const TICKET_RE = /^[a-f0-9]{32}$/;

async function issueFileTicket(env, payload, ttl) {
    const t = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
    /* الصلاحية محفوظة جوه التذكرة كمان، مش على TTL بتاع KV بس: KV بيأخر التحديث لحد دقيقة،
       فمن غير الفحص ده التذكرة المنتهية تفضل شغالة بعد وقتها. */
    const box = { ...payload, exp: Date.now() + Math.max(60, ttl) * 1000 };
    await env.AZU_CACHE.put(`dl:${t}`, JSON.stringify(box), { expirationTtl: Math.max(60, ttl) });
    return t;
}

const DL_MIME = {
    pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp',
    doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ppt: 'application/vnd.ms-powerpoint', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    xls: 'application/vnd.ms-excel', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    txt: 'text/plain; charset=utf-8', zip: 'application/zip', mp4: 'video/mp4', mp3: 'audio/mpeg',
};

async function handleFileDownload(request, env, url, ctx) {
    const t = url.searchParams.get('k') || '';
    if (!TICKET_RE.test(t)) return json({ error: 'رابط غير صالح.' }, 400);
    const raw = await env.AZU_CACHE.get(`dl:${t}`);
    if (!raw) return json({ error: 'انتهت صلاحية الرابط. افتح الملف من جديد.' }, 410);
    let ticket;
    try { ticket = JSON.parse(raw); } catch { return json({ error: 'رابط غير صالح.' }, 400); }
    if (!ticket.exp || Date.now() > Number(ticket.exp)) return json({ error: 'انتهت صلاحية الرابط. افتح الملف من جديد.' }, 410);
    const id = Number(ticket.id);
    if (!id || !ticket.key) return json({ error: 'رابط غير صالح.' }, 400);
    /* SEC-012: التحميل بيتأكد إن الملف لسه منشور فعلاً — مش بيعتمد على مسح الكاش.
       (الحذف للسلة بيحط status='hidden' وdeleted_at، والكاش ممكن يفضل لحد ساعة.) */
    try {
        const fr = await fetch(`${env.SUPA_URL}/rest/v1/files?id=eq.${id}&select=status,deleted_at`, {
            headers: { apikey: env.SUPA_SERVICE_KEY, Authorization: `Bearer ${env.SUPA_SERVICE_KEY}` },
        });
        if (fr.ok) {
            const rows = await fr.json();
            if (Array.isArray(rows) && (!rows[0] || rows[0].status !== 'live' || rows[0].deleted_at)) {
                return json({ error: 'الملف مش متاح.' }, 404);
            }
        }
    } catch { /* لو الاستعلام نفسه وقع، منمنعش التحميل بسبب مشكلة شبكة */ }
    const ext = (String(ticket.key).match(/\.([A-Za-z0-9]+)$/) || [])[1]?.toLowerCase() || '';
    const mime = DL_MIME[ext] || 'application/octet-stream';
    const range = request.headers.get('Range');
    /* الملفات الكبيرة بتتنقل زي ما هي من B2 لكلاودفلير للطالب من غير ما تتحجز في الذاكرة:
       حجز ٢٥ ميجا بيكسر حد الـCPU المجاني. الصغيرة بس هي اللي بتتخزن في كاش الحافة. */
    const streamFrom = Number(env.FILE_STREAM_BYTES || 2097152);
    const size = Number(ticket.size) || 0;
    const key = fileCacheKey(id);
    const fetchB2 = async (withRange) => {
        let r = null;
        for (let attempt = 0; attempt < 2; attempt++) {
            const a = await b2Authorize(env);
            const name = String(ticket.key).split('/').map(encodeURIComponent).join('/');
            r = await fetch(`${a.downloadUrl}/file/${env.B2_BUCKET_NAME}/${name}`, { headers: { Authorization: a.token, ...(withRange ? { Range: withRange } : {}) } });
            if (r.status === 401) { b2auth = null; continue; }
            break;
        }
        return r;
    };
    if (size > streamFrom) {
        /* الطلب المدى بيتنقل زي ما هو من غير كاش (مفيش حجز للذاكرة).
           التحميل الكامل بيتخزن في الكاش وهو بيتنقل: tee بيبعت نسخة للطالب ونسخة للكاش
           من غير ما الملف يتحجز في الذاكرة. التحميل التاني بيجي من الكاش مباشرة. */
        if (!range) {
            const cached = await caches.default.match(key);
            if (cached) {
                const h = { 'Content-Type': mime, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Disposition': 'inline', 'Accept-Ranges': 'bytes', 'X-Cache': 'hit' };
                const cl = cached.headers.get('Content-Length'); if (cl) h['Content-Length'] = cl;
                return new Response(cached.body, { status: 200, headers: cors(h) });
            }
        }
        const r = await fetchB2(range);
        if (!r || (r.status !== 200 && r.status !== 206)) return json({ error: 'تعذر تحميل الملف الآن.' }, 502);
        const h = { 'Content-Type': mime, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Disposition': 'inline', 'Accept-Ranges': 'bytes', 'X-Cache': range ? 'bypass' : 'miss' };
        const cl = r.headers.get('Content-Length'); if (cl) h['Content-Length'] = cl;
        const cr = r.headers.get('Content-Range'); if (cr) h['Content-Range'] = cr;
        if (range || !r.body) return new Response(r.body, { status: r.status, headers: cors(h) });
        const [toClient, toCache] = r.body.tee();
        const store = new Response(toCache, { headers: { 'Content-Type': mime, 'Cache-Control': 'public, max-age=3600' } });
        if (ctx && ctx.waitUntil) ctx.waitUntil(caches.default.put(key, store).catch(() => undefined));
        else await caches.default.put(key, store).catch(() => undefined);
        return new Response(toClient, { status: 200, headers: cors(h) });
    }
    const cached = await caches.default.match(key);
    if (cached) return sliceFile(await cached.arrayBuffer(), range, mime, 'hit', 'private, no-store');
    let r = null;
    for (let attempt = 0; attempt < 2; attempt++) {
        const a = await b2Authorize(env);
        const name = String(ticket.key).split('/').map(encodeURIComponent).join('/');
        r = await fetch(`${a.downloadUrl}/file/${env.B2_BUCKET_NAME}/${name}`, { headers: { Authorization: a.token } });
        if (r.status === 401) { b2auth = null; continue; }
        break;
    }
    if (!r || r.status !== 200) return json({ error: 'تعذر تحميل الملف الآن.' }, 502);
    const buf = await r.arrayBuffer();
    /* من غير نسخة زيادة: نفس البافر بيتخزن وبيتخدم. */
    await caches.default.put(key, new Response(buf, { headers: { 'Content-Type': mime, 'Content-Length': String(buf.byteLength), 'Cache-Control': 'public, max-age=3600' } })).catch(() => undefined);
    return sliceFile(buf, range, mime, 'miss', 'private, no-store');
}


/* ---------- كاش حافة الملفات ----------
   الملفات بتتخزن في B2، وكل تحميل كان بيروح لـB2. الكاش ده بيخلي أول طالب في كل موقع حافة
   يجيب النسخة الكاملة مرة واحدة، وبعدها كل الطلبات (بما فيها Range) بتتخدم من كلاودفلير.
   مفتاح واحد لكل ملف بدون Range: المدى بيتقصّ من النسخة الكاملة، فمستحيل نخدم ملف مقطوع.
   فحص الجلسة وصلاحية الملف بيتم قبل الكاش دايمًا. المدة ساعة، وبنمسح النسخة عند الحذف. */
const FILE_CACHE_HOST = 'https://azu-file-cache.internal';
const fileCacheKey = (id) => new Request(`${FILE_CACHE_HOST}/${id}`, { method: 'GET' });

function sliceFile(buf, rangeHeader, mime, state, clientCache = 'public, max-age=3600') {
    const total = buf.byteLength;
    const h = {
        'Content-Type': mime, 'Accept-Ranges': 'bytes', 'Cache-Control': clientCache,
        'X-Cache': state, 'X-Content-Type-Options': 'nosniff', 'Content-Disposition': 'inline',
    };
    const m = /^bytes=(\d*)-(\d*)$/.exec((rangeHeader || '').trim());
    if (m && (m[1] || m[2])) {
        const start = m[1] ? Number(m[1]) : Math.max(0, total - Number(m[2]));
        const end = m[1] && m[2] ? Number(m[2]) : total - 1;
        if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end >= total || start > end) {
            return new Response(null, { status: 416, headers: cors({ ...h, 'Content-Range': `bytes */${total}` }) });
        }
        const part = buf.slice(start, end + 1);
        return new Response(part, { status: 206, headers: cors({ ...h, 'Content-Range': `bytes ${start}-${end}/${total}`, 'Content-Length': String(part.byteLength) }) });
    }
    return new Response(buf, { status: 200, headers: cors({ ...h, 'Content-Length': String(total) }) });
}

const VIEW_MIME = { pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

/* In-site viewer feed: streams a PDF or image of a live file to the signed-in caller, with Range support
   so the PDF viewer loads only the pages being read. Same access rule as /file-url. Other types are not served here. */
async function handleFileView(request, env, url) {
    const token = bearer(request);
    if (!token) return json({ error: 'سجّل دخولك أولًا.' }, 401);
    const user = await verifyUser(env, token);
    if (!user) return json({ error: 'انتهت الجلسة؛ سجّل دخولك من جديد.' }, 401);
    {
        const g = await userRateGate(env, `${user.id}:view`, 600, 3_600_000, token);
        if (g === 'down') return json({ error: 'الخدمة مشغولة دلوقتي. جرّب تاني بعد لحظات.' }, 503);
        if (g === 'limited') return json({ error: 'عدد الطلبات كبير الآن. جرّب بعد قليل.' }, 429);
    }
    const id = Number(url.searchParams.get('id'));
    if (!id) return json({ error: 'معرّف غير صالح.' }, 400);
    const got = await restFiles(env, token, `?id=eq.${id}&select=id,faculty,department,year,category,b2_key,status,size_bytes`);
    const rows = got.ok ? await got.json() : [];
    const row = rows[0];
    if (!row) return json({ error: 'الملف غير موجود.' }, 404);
    if (row.status !== 'live' && !(await canManage(env, token, row.faculty, row.department, row.year, 'can_manage_cat', row.category))) {
        return json({ error: 'الملف غير متاح.' }, 403);
    }
    const ext = (row.b2_key.match(/\.([A-Za-z0-9]+)$/) || [])[1]?.toLowerCase() || '';
    const mime = VIEW_MIME[ext];
    if (!mime) return json({ error: 'هذا النوع يُنزَّل ولا يُعرض داخل الموقع.' }, 415);
    const range = request.headers.get('Range');
    /* الكاش قبل B2: النسخة الكاملة بتتحفظ ساعة، والمدى بيتقصّ منها. */
    const cacheMax = Number(env.FILE_CACHE_MAX_BYTES || 26214400);
    const key = fileCacheKey(id);
    const cached = await caches.default.match(key);
    if (cached) return sliceFile(await cached.arrayBuffer(), range, mime, 'hit');
    let r = null;
    for (let attempt = 0; attempt < 2; attempt++) {
        const a = await b2Authorize(env);
        const name = row.b2_key.split('/').map(encodeURIComponent).join('/');
        r = await fetch(`${a.downloadUrl}/file/${env.B2_BUCKET_NAME}/${name}`, { headers: { Authorization: a.token } });
        if (r.status === 401) { b2auth = null; continue; }
        break;
    }
    if (!r || r.status !== 200) return json({ error: 'تعذر تحميل الملف الآن.' }, 502);
    const size = Number(r.headers.get('Content-Length') || 0);
    /* الملفات الكبيرة بتتعدى الكاش وبتتنقل زي ما هي، عشان الذاكرة. */
    if (size && size <= cacheMax) {
        const buf = await r.arrayBuffer();
        const store = new Response(buf.slice(0), { headers: { 'Content-Type': mime, 'Content-Length': String(buf.byteLength), 'Cache-Control': 'public, max-age=3600' } });
        await caches.default.put(key, store).catch(() => undefined);
        return sliceFile(buf, range, mime, 'miss', 'private, no-store');
    }
    const h = { 'Content-Type': mime, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Disposition': 'inline', 'Accept-Ranges': 'bytes', 'X-Cache': 'bypass' };
    const cl = r.headers.get('Content-Length'); if (cl) h['Content-Length'] = cl;
    const cr = r.headers.get('Content-Range'); if (cr) h['Content-Range'] = cr;
    return new Response(r.body, { status: r.status, headers: cors(h) });
}

/* ---------- News images (super admin writes; public reads through this proxy) ---------- */

const NEWS_KEY = /^news\/[A-Za-z0-9._-]{1,120}$/;
const NEWS_IMG_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const NEWS_IMG_MAX = 3 * 1024 * 1024;
const NEWS_MIME = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

/* Same database rule as every other super-only operation (aal2 + fresh TOTP). */
async function isSuperUser(env, token) {
    const r = await fetch(`${env.SUPA_URL}/rest/v1/rpc/is_super`, {
        method: 'POST',
        headers: { apikey: env.SUPA_KEY, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: '{}',
    });
    return r.ok && (await r.json()) === true;
}

async function newsAuth(request, env, tag, cap) {
    const token = bearer(request);
    if (!token) return { res: json({ error: 'سجّل دخولك أولًا.' }, 401) };
    const user = await verifyUser(env, token);
    if (!user) return { res: json({ error: 'انتهت الجلسة؛ سجّل دخولك من جديد.' }, 401) };
    if (!(await isSuperUser(env, token))) return { res: json({ error: 'هذه العملية للسوبر أدمن فقط.' }, 403) };
    {
        const g = await userRateGate(env, `${user.id}:${tag}`, cap, 3_600_000, token);
        if (g === 'down') return { res: json({ error: 'الخدمة مشغولة دلوقتي. جرّب تاني بعد لحظات.' }, 503) };
        if (g === 'limited') return { res: json({ error: 'عدد الطلبات كبير الآن. جرّب بعد قليل.' }, 429) };
    }
    return { token, user };
}

async function handleNewsImageUpload(request, env) {
    const a = await newsAuth(request, env, 'newsimg', 40);
    if (a.res) return a.res;
    let form;
    try { form = await request.formData(); } catch { return json({ error: 'طلب غير صالح.' }, 400); }
    const file = form.get('file');
    if (!file || typeof file === 'string') return json({ error: 'لا يوجد ملف.' }, 400);
    const ext = ((file.name || '').match(/\.([a-z0-9]+)$/i) || [])[1]?.toLowerCase() || '';
    if (!NEWS_MIME[ext] || (file.type && !NEWS_IMG_TYPES.has(file.type))) return json({ error: 'نوع الصورة غير مدعوم. JPG أو PNG أو WebP فقط.' }, 400);
    if (file.size > NEWS_IMG_MAX) return json({ error: 'الصورة أكبر من 3 ميجابايت. صغّرها وأعد المحاولة.' }, 400);
    if (!(await magicOk(file))) return json({ error: 'محتوى الملف لا يطابق نوعه. ارفع الصورة الأصلية.' }, 400);
    const rnd = Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) => b.toString(16).padStart(2, '0')).join('');
    const key = `news/${Date.now()}-${rnd}.${ext}`;
    try { await b2Upload(env, key, new File([await file.arrayBuffer()], key, { type: NEWS_MIME[ext] })); }
    catch { return json({ error: 'تعذر رفع الصورة إلى التخزين. أعد المحاولة.' }, 502); }
    return json({ ok: true, key });
}

/* ---------- Suggestion attachments (private, images only, 2MB) ----------
   Upload: any signed-in user (submission itself is gated server-side by
   sugg_submit: completed study data + daily cap). View: super admin only. */
const SUGG_KEY = /^sugg\/[0-9a-f-]{36}\/[A-Za-z0-9_-]{1,140}\.(jpg|jpeg|png|webp)$/;
const SUGG_IMG_MAX = 2 * 1024 * 1024;

async function handleSuggImageUpload(request, env) {
    const token = bearer(request);
    if (!token) return json({ error: 'سجّل دخولك أولًا.' }, 401);
    const user = await verifyUser(env, token);
    if (!user) return json({ error: 'انتهت الجلسة؛ سجّل دخولك من جديد.' }, 401);
    {
        const g = await userRateGate(env, `${user.id}:suggimg`, 20, 3_600_000, token);
        if (g === 'down') return json({ error: 'الخدمة مشغولة دلوقتي. جرّب تاني بعد لحظات.' }, 503);
        if (g === 'limited') return json({ error: 'عدد الطلبات كبير الآن. جرّب بعد قليل.' }, 429);
    }
    let form;
    try { form = await request.formData(); } catch { return json({ error: 'طلب غير صالح.' }, 400); }
    const file = form.get('file');
    if (!file || typeof file === 'string') return json({ error: 'لا يوجد ملف.' }, 400);
    const ext = ((file.name || '').match(/\.([a-z0-9]+)$/i) || [])[1]?.toLowerCase() || '';
    if (!NEWS_MIME[ext] || (file.type && !NEWS_IMG_TYPES.has(file.type))) return json({ error: 'نوع الصورة غير مدعوم. JPG أو PNG أو WebP فقط.' }, 400);
    if (file.size > SUGG_IMG_MAX) return json({ error: 'الصورة أكبر من 2 ميجابايت. صغّرها وأعد المحاولة.' }, 400);
    if (!(await magicOk(file))) return json({ error: 'محتوى الملف لا يطابق نوعه. ارفع الصورة الأصلية.' }, 400);
    const rnd = Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) => b.toString(16).padStart(2, '0')).join('');
    /* The name the user gave the file travels inside the key, base64url so Arabic and any other
       script survive a key that must stay URL-safe. Empty name = key without the tag. */
    const rawName = String(form.get('name') || '').trim().slice(0, 60);
    let tag = '';
    if (rawName) {
        const b64 = btoa(String.fromCharCode(...new TextEncoder().encode(rawName)))
            .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
        /* جدول المقترحات بيقبل [a-z0-9-] بس — فبنعمل slug مقروء بدل base64
           (الأسماء العربية بتتحول لـ slug فاضي وبنستغنى عن الوسم وقتها). */
        const slug = rawName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
        tag = slug ? `-n${slug}` : '';
    }
    const key = `sugg/${user.id}/${Date.now()}-${rnd}${tag}.${ext}`;
    try { await b2Upload(env, key, new File([await file.arrayBuffer()], key, { type: NEWS_MIME[ext] })); }
    catch { return json({ error: 'تعذر رفع الصورة إلى التخزين. أعد المحاولة.' }, 502); }
    return json({ ok: true, key });
}

async function handleSuggImage(request, env) {
    const url = new URL(request.url);
    const token = bearer(request);
    if (!token || !(await isSuperUser(env, token))) return json({ error: 'not found' }, 404);
    const key = url.searchParams.get('key') || '';
    if (!SUGG_KEY.test(key)) return json({ error: 'not found' }, 404);
    const ext = (key.match(/\.([a-z0-9]+)$/i) || [])[1]?.toLowerCase() || '';
    if (!NEWS_MIME[ext]) return json({ error: 'not found' }, 404);
    let r = null;
    for (let attempt = 0; attempt < 2; attempt++) {
        const a = await b2Authorize(env);
        r = await fetch(`${a.downloadUrl}/file/${env.B2_BUCKET_NAME}/${key}`, { headers: { Authorization: a.token } });
        if (r.status === 401) { b2auth = null; continue; }
        break;
    }
    if (!r || !r.ok) return json({ error: 'not found' }, 404);
    return new Response(r.body, {
        status: 200,
        headers: cors({ 'Content-Type': NEWS_MIME[ext], 'Cache-Control': 'private, max-age=3600', 'X-Content-Type-Options': 'nosniff' }),
    });
}

async function handleNewsImageDelete(request, env) {
    const a = await newsAuth(request, env, 'newsimgdel', 60);
    if (a.res) return a.res;
    let body;
    try { body = await request.json(); } catch { return json({ error: 'طلب غير صالح.' }, 400); }
    const key = String(body?.key || '');
    if (!NEWS_KEY.test(key)) return json({ error: 'معرّف غير صالح.' }, 400);
    await b2DeleteByName(env, key).catch(() => {});
    return json({ ok: true });
}

async function handleNewsImage(request, url, env) {
    /* A cap on how many news images one address can pull in an hour: stops a
       loop that hammers the endpoint, and stays far above what a page load
       needs, including many students behind one campus address. */
    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    if (await kvLimit(env, `ni:${ip}`, 3000, 3600)) return json({ error: 'محاولات كتير دلوقتي.' }, 429);
    const key = url.searchParams.get('key') || '';
    if (!NEWS_KEY.test(key)) return json({ error: 'not found' }, 404);
    const ext = (key.match(/\.([a-z0-9]+)$/i) || [])[1]?.toLowerCase() || '';
    if (!NEWS_MIME[ext]) return json({ error: 'not found' }, 404);
    let r = null;
    for (let attempt = 0; attempt < 2; attempt++) {
        const a = await b2Authorize(env);
        r = await fetch(`${a.downloadUrl}/file/${env.B2_BUCKET_NAME}/${key}`, { headers: { Authorization: a.token } });
        if (r.status === 401) { b2auth = null; continue; }
        break;
    }
    if (!r || !r.ok) return json({ error: 'not found' }, 404);
    return new Response(r.body, {
        status: 200,
        headers: cors({ 'Content-Type': NEWS_MIME[ext], 'Cache-Control': 'public, max-age=86400', 'X-Content-Type-Options': 'nosniff' }),
    });
}

/* ---------- صور الأنشطة ----------
   ٣١ ديسمبر: نفس مخزن صور الأخبار ونفس القواعد بالحرف (JPG/PNG/WebP · ٣ ميجا ·
   فحص محتوى الملف)، بس المفتاح تحت activities/ عشان مايتلخبطش مع news/.
   الرفع: أي حد عنده صلاحية إنشاء محتوى في الكلية (أمين لجنة/رئيس أسرة) أو السوبر.
   العرض: زي صور الأخبار — أي حد عنده الرابط. */
const ACT_KEY = /^activities\/[A-Za-z0-9._-]{1,120}$/;

async function canCreateContent(env, token, faculty) {
    const r = await fetch(`${env.SUPA_URL}/rest/v1/rpc/can_create_content`, {
        method: 'POST',
        headers: { apikey: env.SUPA_KEY, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_faculty: faculty }),
    });
    return r.ok && (await r.json()) === true;
}

async function activityImageAuth(request, env) {
    const token = bearer(request);
    if (!token) return { res: json({ error: 'سجّل دخولك أولًا.' }, 401) };
    const user = await verifyUser(env, token);
    if (!user) return { res: json({ error: 'انتهت الجلسة؛ سجّل دخولك من جديد.' }, 401) };
    const g = await userRateGate(env, `${user.id}:actimg`, 40, 3_600_000, token);
    if (g === 'down') return { res: json({ error: 'الخدمة مشغولة دلوقتي. جرّب تاني بعد لحظات.' }, 503) };
    if (g === 'limited') return { res: json({ error: 'عدد الطلبات كبير الآن. جرّب بعد قليل.' }, 429) };
    return { token, user };
}

async function handleActivityImageUpload(request, env) {
    const a = await activityImageAuth(request, env);
    if (a.res) return a.res;
    let form;
    try { form = await request.formData(); } catch { return json({ error: 'طلب غير صالح.' }, 400); }
    const faculty = String(form.get('faculty') || '').trim();
    const allowed = (await isSuperUser(env, a.token)) || (faculty ? await canCreateContent(env, a.token, faculty) : false);
    if (!allowed) {
        /* نفس سلوك مسار /upload-ticket: الأدمن اللي لسه ما كمّلش التحقق بخطوتين
           يشوف «محتاج تأكيد»، وأي حد تاني يشوف رسالة الصلاحية العادية. */
        if (await adminNeedsMfa(env, a.token, a.user)) return json({ error: 'AAL2_REQUIRED' }, 403);
        return json({ error: 'مالكش صلاحية تنشر نشاط في الكلية دي.' }, 403);
    }
    const file = form.get('file');
    if (!file || typeof file === 'string') return json({ error: 'لا يوجد ملف.' }, 400);
    const ext = ((file.name || '').match(/\.([a-z0-9]+)$/i) || [])[1]?.toLowerCase() || '';
    if (!NEWS_MIME[ext] || (file.type && !NEWS_IMG_TYPES.has(file.type))) return json({ error: 'نوع الصورة غير مدعوم. JPG أو PNG أو WebP فقط.' }, 400);
    if (file.size > NEWS_IMG_MAX) return json({ error: 'الصورة أكبر من 3 ميجابايت. صغّرها وأعد المحاولة.' }, 400);
    if (!(await magicOk(file))) return json({ error: 'محتوى الملف لا يطابق نوعه. ارفع الصورة الأصلية.' }, 400);
    const rnd = Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) => b.toString(16).padStart(2, '0')).join('');
    const key = `activities/${Date.now()}-${rnd}.${ext}`;
    try { await b2Upload(env, key, new File([await file.arrayBuffer()], key, { type: NEWS_MIME[ext] })); }
    catch { return json({ error: 'تعذر رفع الصورة إلى التخزين. أعد المحاولة.' }, 502); }
    return json({ ok: true, key });
}

async function handleActivityImage(request, url, env) {
    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    if (await kvLimit(env, `ai:${ip}`, 3000, 3600)) return json({ error: 'محاولات كتير دلوقتي.' }, 429);
    const key = url.searchParams.get('key') || '';
    if (!ACT_KEY.test(key)) return json({ error: 'not found' }, 404);
    const ext = (key.match(/\.([a-z0-9]+)$/i) || [])[1]?.toLowerCase() || '';
    if (!NEWS_MIME[ext]) return json({ error: 'not found' }, 404);
    let r = null;
    for (let attempt = 0; attempt < 2; attempt++) {
        const a = await b2Authorize(env);
        r = await fetch(`${a.downloadUrl}/file/${env.B2_BUCKET_NAME}/${key}`, { headers: { Authorization: a.token } });
        if (r.status === 401) { b2auth = null; continue; }
        break;
    }
    if (!r || !r.ok) return json({ error: 'not found' }, 404);
    return new Response(r.body, {
        status: 200,
        headers: cors({ 'Content-Type': NEWS_MIME[ext], 'Cache-Control': 'public, max-age=86400', 'X-Content-Type-Options': 'nosniff' }),
    });
}

/* A hard ceiling for the whole project, not per visitor: the mailbox behind the
   forms must not be flooded, and the mail provider has its own daily limit.
   The counter lives in KV and resets with the UTC day. */
/* The provider's free plan sends 300 emails a day; 280 leaves room for password resets
   and notifications, and stops the forms from pushing the provider into a silent failure. */
const DAILY_MAIL_CAP = 450;

/* سقف لكل إيميل ولكل عنوان على مسارات الحساب (تسجيل، استرجاع، إعادة إرسال).
   Supabase نفسه بيحدّ ٢٠٠ إيميل/ساعة على مستوى المشروع كله، وده مش كفاية:
   حد واحد يقدر يستهلكه كله ويقفل التسجيل على الكل، أو يغرق إيميل طالب معيّن. */
const AUTH_MAIL_EMAIL_MAX = 3, AUTH_MAIL_EMAIL_WINDOW = 3600;
const AUTH_MAIL_IP_MAX = 100, AUTH_MAIL_IP_WINDOW = 3600;

function normEmail(v) { return String(v || '').trim().toLowerCase().slice(0, 254); }
function clientIp(request) { return request.headers.get('CF-Connecting-IP') || 'unknown'; }
/* true = اتخطّى السقف. KV تقريبي ومش ذرّي، بس كفاية لإيقاف الإغراق. */
async function authMailLimited(env, kind, email, ip) {
    if (email && await kvLimit(env, `mg:${kind}:e:${email}`, AUTH_MAIL_EMAIL_MAX, AUTH_MAIL_EMAIL_WINDOW)) return true;
    return await kvLimit(env, `mg:${kind}:i:${ip}`, AUTH_MAIL_IP_MAX, AUTH_MAIL_IP_WINDOW);
}
const AUTH_MAIL_BUSY = 'طلبات كتير على نفس الإيميل أو نفس الشبكة دلوقتي. استنى شوية وجرّب تاني.';

async function mailUsedToday(env) {
    const day = new Date().toISOString().slice(0, 10);
    const key = `mailcap:${day}`;
    let used = 0;
    try { used = Number(await env.AZU_CACHE.get(key)) || 0; } catch { used = 0; }
    return { key, used };
}

/* السقف اليومي بيتحسب قبل كل إيميل وبيزيد بعد ما الإرسال ينجح. لو KV وقع، بنكمّل
   (الإرسال أهم من العدّ)، وسقوف الإيميل/الشبكة في authMailLimited تفضل شغالة. */
const MAIL_DAY_MSG = 'إرسال الإيميلات مقفول مؤقتًا النهارده. جرّب تاني بكرة.\nEmail sending is paused for today. Please try again tomorrow.';
async function mailDayBlocked(env) {
    const { used } = await mailUsedToday(env);
    return used >= DAILY_MAIL_CAP;
}
async function mailBump(env) {
    const { key, used } = await mailUsedToday(env);
    try { await env.AZU_CACHE.put(key, String(used + 1), { expirationTtl: 172800 }); } catch { /* عدّ تقريبي */ }
}

/* ---- المحتوى المشترك كملفات ثابتة على الحافة --------------------------------
   الجداول اللي كل زائر بيقراها (المقررات، الأخبار، المنح، الأسئلة، البرامج، نصوص
   الموقع، القاموس، المعمل، المصادر) بتتحوّل JSON في KV، والموقع بيقراها من هنا
   بدل ما يضرب قاعدة البيانات مع كل طالب. التحديث كل دقيقتين، وبيتعمل بس لو بصمة
   الجدول اتغيرت (عدد الصفوف + آخر تعديل) — يعني مفيش قراءة كاملة على الفاضي.
   الأعمدة مكتوبة بالاسم: أي عمود داخلي ما بيتسربش لملف بيتحمّل على النت. */
const CONTENT_FILES = {
    courses: 'academic_courses?select=faculty,dept,year,track,track_pos,term,pos,code,name&order=id.asc',
    news: 'news?select=id,news_date,lang,chip,title,body,points,image_key,image_alt,source_label,source_href&status=eq.live&order=news_date.desc,id.desc&limit=60',
    scholarships: 'scholarships?select=id,sort,name,ar,country,country_en,cc,levels,fields,coverage,eligibility,conditions,deadline,status_note,coverage_en,eligibility_en,conditions_en,deadline_en,status_note_en,url,extra_label,extra_label_en,extra_url,pub&pub=eq.published&deleted_at=is.null&order=sort.asc,id.asc&limit=500',
    faq: 'site_faq?select=id,pos,q,a&status=eq.live&order=pos.asc,id.asc&limit=200',
    programs: 'program_settings?select=program_id,is_open,hours,lang,duration,about,highlight_title,highlight_text,why,careers,gains&order=program_id&limit=300',
    site: 'site_content?select=key,value&limit=300',
    'batch-links': 'batch_links?select=faculty,category,department,year,track,whatsapp_url,telegram_url&order=id.asc&limit=2000',
};
/* الحزمة الواحدة اللي صفحة البداية بتقراها: ٨ جداول في طلب واحد. */
const BUNDLE_PARTS = {
    text: 'site_content?select=key,value&limit=300',
    sw: 'site_switches?select=key,enabled&order=key&limit=50',
    prog: 'program_settings?select=program_id,is_open,hours,lang,duration,about,highlight_title,highlight_text,why,careers,gains&order=program_id&limit=300',
    faq: 'site_faq?select=q,a,lang&status=eq.live&order=pos.asc,id.asc&limit=200',
    lab: 'lab_sims?select=id,pos,section_id,sub_id,topic,kind,sim_id,label,url,source&status=eq.live&order=section_id.asc,pos.asc,id.asc&limit=300',
    res: 'research_resources?select=id,pos,name,ar,url,kind,access,level,disc,about,uses,note&status=eq.live&order=pos.asc,id.asc&limit=300',
    dict: 'site_dict?select=id,pos,en,ar,def,subject,area,linkable&status=eq.live&order=pos.asc,id.asc&limit=600',
    eln: 'el_names?select=z,ar&status=eq.live&order=z.asc&limit=200',
};
/* ٢٩ ديسمبر: توليد المحتوى كان بيقف تمامًا على التجريبي لأن الووركر هناك مالوش
   SUPA_SERVICE_KEY، فكان بيرجّع 503 «not ready» للأبد. الجداول اللي بيتولّد منها
   المحتوى (site_content/news/courses/scholarships/dict/res) كلها قراءة عامة،
   فبنستخدم المفتاح العام كاحتياطي — والحي عنده السر فمش بيتأثر. */
function contentKey(env) { return env.SUPA_SERVICE_KEY || env.SUPA_KEY || ''; }

async function supaRows(env, path) {
    const key = contentKey(env);
    const r = await fetch(`${env.SUPA_URL}/rest/v1/${path}`, {
        headers: { apikey: key, Authorization: `Bearer ${key}` },
    });
    if (!r.ok) throw new Error('content read ' + r.status);
    const j = await r.json();
    return Array.isArray(j) ? j : [];
}
/* قراءة كاملة بالصفحات: PostgREST بيرجّع ١٠٠٠ صف كحد أقصى في الطلب الواحد،
   والكتالوج ٣٦٩٩ صف — من غير التقسيم كان الملف بيطلع ناقص. */
async function supaRowsAll(env, path, pageSize = 1000) {
    const out = [];
    for (let off = 0; off < 50000; off += pageSize) {
        const sep = path.includes('?') ? '&' : '?';
        const rows = await supaRows(env, `${path}${sep}limit=${pageSize}&offset=${off}`);
        out.push(...rows);
        if (rows.length < pageSize) break;
    }
    return out;
}

/* بصمة رخيصة للجدول: عدد الصفوف + آخر updated_at. */
async function tableStamp(env, table) {
    const r = await fetch(`${env.SUPA_URL}/rest/v1/${table}?select=updated_at&order=updated_at.desc&limit=1`, {
        headers: { apikey: contentKey(env), Authorization: `Bearer ${contentKey(env)}`, Prefer: 'count=exact' },
    });
    if (!r.ok) return 'x';
    const j = await r.json().catch(() => []);
    const last = Array.isArray(j) && j[0] ? String(j[0].updated_at || '') : '';
    const cr = r.headers.get('content-range') || '';
    const m = /\/(\d+)\s*$/.exec(cr);
    return `${m ? m[1] : '?'}-${last}`;
}
async function contentTick(env) {
    if (!env.AZU_CACHE || !contentKey(env)) { console.log('content: skip', !!env.AZU_CACHE, !!contentKey(env)); return; }
    let wrote = 0;
    const jobs = [];
    for (const [name, path] of Object.entries(CONTENT_FILES)) {
        jobs.push((async () => {
            const table = path.split('?')[0];
            const stamp = await tableStamp(env, table).catch(() => 'x');
            const key = `content:${name}`;
            const known = await env.AZU_CACHE.get(`cstamp:v2:${name}`).catch(() => null);
            if (known === stamp) return;
            const rows = await supaRowsAll(env, path);
            if (!rows.length) return;
            await env.AZU_CACHE.put(key, JSON.stringify({ v: 1, at: new Date().toISOString(), rows }), { expirationTtl: 86400 });
            await env.AZU_CACHE.put(`cstamp:v2:${name}`, stamp, { expirationTtl: 86400 });
            wrote++;
        })().catch((e) => console.log('content fail', name, String(e).slice(0, 120))));
    }
    jobs.push((async () => {
        const parts = Object.entries(BUNDLE_PARTS);
        const stamps = await Promise.all(parts.map(([, p]) => tableStamp(env, p.split('?')[0]).catch(() => 'x')));
        const stamp = stamps.join('|');
        const known = await env.AZU_CACHE.get('cstamp:v2:site-bundle').catch(() => null);
        if (known === stamp) return;
        const rows = await Promise.all(parts.map(([, p]) => supaRows(env, p)));
        const body = { v: 1, at: new Date().toISOString() };
        parts.forEach(([k], i) => { body[k] = rows[i]; });
        if (!body.prog || !body.prog.length) return;
        await env.AZU_CACHE.put('content:site-bundle', JSON.stringify(body), { expirationTtl: 86400 });
        await env.AZU_CACHE.put('cstamp:v2:site-bundle', stamp, { expirationTtl: 86400 });
    })().catch(() => {}));
    await Promise.all(jobs);
    console.log('content: wrote', wrote);
}

/* «انشر دلوقتي»: إعادة توليد ملفات المحتوى فورًا بدل انتظار الدورة (كل دقيقتين).
   محمي: لازم توكن جلسة سوبر أدمن بخطوتين (aal2) — نفس شرط is_super في القاعدة. */
async function refreshContent(request, env) {
    const tok = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    if (!tok) return json({ error: 'forbidden' }, 401);
    /* التوكن بيتحقق منه عند Supabase (توقيع + انتهاء صلاحية) قبل أي قراءة، وصلاحية
       السوبر بتتأكد من القاعدة نفسها عبر is_super (aal2 + TOTP حديث) — مفيش فك حمولة
       محلي ولا قراءة بمفتاح الخدمة قبل التحقق. */
    const user = await verifyUser(env, tok);
    if (!user) return json({ error: 'unauthorized' }, 401);
    if (!(await isSuperUser(env, tok))) return json({ error: 'forbidden' }, 403);
    if (!env.AZU_CACHE || !env.SUPA_SERVICE_KEY) return json({ error: 'not configured' }, 503);
    const body = await request.json().catch(() => ({}));
    const want = Array.isArray(body && body.names) ? body.names.filter((n) => typeof n === 'string') : [];
    const names = want.length ? want : Object.keys(CONTENT_FILES);
    const out = [];
    for (const name of names) {
        const path = CONTENT_FILES[name];
        if (!path) continue;
        const rows2 = await supaRowsAll(env, path).catch(() => []);
        if (!rows2.length) continue;
        await env.AZU_CACHE.put(`content:${name}`, JSON.stringify({ v: 1, at: new Date().toISOString(), rows: rows2 }), { expirationTtl: 86400 });
        await env.AZU_CACHE.put(`cstamp:v2:${name}`, await tableStamp(env, path.split('?')[0]).catch(() => 'x'), { expirationTtl: 86400 });
        out.push(name);
    }
    if (names.includes('site-bundle')) {
        await env.AZU_CACHE.delete('cstamp:v2:site-bundle').catch(() => {});
        await contentTick(env).catch(() => {});
        out.push('site-bundle');
    }
    return json({ ok: true, published: out, at: new Date().toISOString() });
}
async function serveContent(env, name) {
    if (!/^[a-z-]{2,20}$/.test(name)) return json({ error: 'not found' }, 404);
    let raw = null;
    try { raw = await env.AZU_CACHE.get(`content:${name}`); } catch { raw = null; }
    if (!raw) return json({ error: 'not ready' }, 503);
    return new Response(raw, {
        status: 200,
        headers: cors({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=120' }),
    });
}

/* ---- Sign-in lockout, counted in the database ----------------------------
   Five wrong passwords inside fifteen minutes lock that account for fifteen
   minutes, and a hundred failures from one address inside an hour lock that
   address for half an hour (high enough that a shared campus network is not
   punished for one person's typos).
   The counter used to live in KV, which is approximate and only covers calls
   that come through this Worker. It now lives in the database (login_guard),
   and the Supabase Auth hook (hook_password_verification_attempt) enforces the
   same lock inside the sign-in service, so a direct call to
   /auth/v1/token is locked too. Database errors fail open: availability beats
   strictness at launch scale. */
const LOGIN_MAX_FAILS = 5, LOGIN_WINDOW_S = 900, LOGIN_LOCK_S = 900;
/* ٢٩ ديسمبر: رفعنا حد الـIP من ١٠٠ لـ٦٠٠ في الساعة (طلب مصطفى) — شبكة الكلية
   كلها بتطلع على IP واحد، فـ١٠٠ كانت بتقفل القسم كله. حد الحساب نفسه (٥ في ١٥
   دقيقة) زي ما هو. */
const LOGIN_IP_MAX = 600, LOGIN_IP_LOCK_S = 1800;

async function guardRpc(env, fn, body) {
    try {
        const r = await fetch(`${env.SUPA_URL}/rest/v1/rpc/${fn}`, {
            method: 'POST',
            headers: {
                apikey: env.SUPA_KEY,
                Authorization: `Bearer ${env.SUPA_KEY}`,
                'x-azu-rl': env.RL_SECRET || '',
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(body),
            signal: AbortSignal.timeout(4000),
        });
        if (!r.ok) return null;
        return await r.json();
    } catch { return null; }
}

async function guardWait(env, key) { return Number(await guardRpc(env, 'login_guard_wait', { p_key: key })) || 0; }
async function guardHit(env, key, cap, windowS, lockS) {
    return Number(await guardRpc(env, 'login_guard_hit', { p_key: key, p_cap: cap, p_window_s: windowS, p_lock_s: lockS })) || 0;
}
function guardClear(env, key) { return guardRpc(env, 'login_guard_clear', { p_key: key }); }

/* ---- Leaked passwords (Pwned Passwords, k-anonymity) ---------------------
   Only the first five characters of the SHA-1 leave the Worker: never the
   password, never the whole hash. Free, no key, no account. A password seen
   in a breach is refused with one plain sentence; a network failure lets the
   request through, because the page ran the same check in the browser first. */
const PWNED_MSG = 'كلمة السر دي ظهرت في تسريبات معروفة. اختار كلمة سر تانية مش مستخدمة في أي موقع.';

async function pwnedCount(password) {
    if (!password || password.length < 6) return 0;
    try {
        const buf = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(password));
        const hex = [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
        const r = await fetch(`https://api.pwnedpasswords.com/range/${hex.slice(0, 5)}`, {
            headers: { 'Add-Padding': 'true', 'User-Agent': 'AZU-Science' },
            signal: AbortSignal.timeout(4000),
        });
        if (!r.ok) return 0;
        const suffix = hex.slice(5);
        const text = await r.text();
        for (const line of text.split('\n')) {
            const i = line.indexOf(':');
            if (i > 0 && line.slice(0, i).trim().toUpperCase() === suffix) return Number(line.slice(i + 1)) || 1;
        }
        return 0;
    } catch { return 0; }
}

/* The captcha token, when the project has captcha turned on, travels in
   gotrue_meta_security. With captcha off the field is left out entirely, so
   nothing changes until the keys are in place. */
function withCaptcha(body, token) {
    const t = String(token || '').trim();
    return t ? { ...body, gotrue_meta_security: { captcha_token: t } } : body;
}

/* One pass-through for the auth endpoints, so the page keeps seeing exactly the
   codes it already handles. */
async function proxyAuth(env, target, method, body, token) {
    let r;
    try {
        r = await fetch(target, {
            method,
            headers: {
                apikey: env.SUPA_KEY,
                'Content-Type': 'application/json',
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            body: JSON.stringify(body),
        });
    } catch { return json({ error: 'تعذر الاتصال الآن. جرّب تاني.' }, 502); }
    const text = await r.text();
    return new Response(text, { status: r.status, headers: cors({ 'Content-Type': 'application/json; charset=utf-8' }) });
}

/* سجل محاولات الدخول — دائم، في القاعدة، عشان صاحب المنصة يقدر يجاوب «كام محاولة
   فشلت، إمتى، وبأي سبب» بدل التخمين. بيخزّن الإيميل والسبب فقط، والأيبيه متشفّر
   (hash) بالسر المشترك، وبيتنضّف بعد ٩٠ يوم. أي فشل في التسجيل مابيوقفش الدخول. */
function signinLog(env, request, email, code, status) {
    try {
        const ip = request.headers.get('CF-Connecting-IP') || '';
        const ua = (request.headers.get('User-Agent') || '').slice(0, 160);
        return fetch(`${env.SUPA_URL}/rest/v1/rpc/signin_event_add`, {
            method: 'POST',
            headers: {
                apikey: env.SUPA_KEY,
                Authorization: `Bearer ${env.SUPA_KEY}`,
                'x-azu-rl': env.RL_SECRET || '',
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ p_email: email, p_code: code, p_status: status, p_ip: ip, p_ua: ua }),
            signal: AbortSignal.timeout(2500),
        }).catch(() => {});
    } catch { return Promise.resolve(); }
}

async function handleLogin(request, env, ctx) {
    if (request.method !== 'POST') return json({ error: 'method not allowed' }, 405);
    let b;
    try { b = await request.json(); } catch { return json({ error: 'طلب غير صالح.' }, 400); }
    const email = String(b?.email || '').trim().toLowerCase();
    const password = String(b?.password || '');
    if (!email || !password) return json({ ok: false, error: 'اكتب الإيميل وكلمة السر.' }, 400);
    /* التسجيل بعد الرد: ctx.waitUntil بيخلي الكتابة تكمل من غير ما تأخّر الطالب. */
    const log = (code, status) => { const p = signinLog(env, request, email, code, status); if (ctx && ctx.waitUntil) ctx.waitUntil(p); };

    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    const emailKey = `e:${email}`, ipKey = `i:${ip}`;

    /* Already locked? Answer before touching the sign-in service. */
    const w1 = await guardWait(env, emailKey);
    if (w1 > 0) { log('locked', 429); return json({ ok: false, code: 'locked', wait: w1 }, 429); }
    const w2 = await guardWait(env, ipKey);
    if (w2 > 0) { log('locked_ip', 429); return json({ ok: false, code: 'locked', wait: w2 }, 429); }

    /* ٢ يناير: GoTrue بيسجل في auth.sessions.ip الـIP اللي شايفه، وده كان IP الكلاودفلير
       (أو فاضي) لأن الطلب بيخرج من الوركر. بنبعت IP المستخدم الحقيقي في X-Forwarded-For
       عشان صف تسجيل الدخول في سجل الإشراف يبقى عليه IP حقيقي. */
    const r = await fetch(`${env.SUPA_URL}/auth/v1/token?grant_type=password`, {
        method: 'POST',
        headers: { apikey: env.SUPA_KEY, 'Content-Type': 'application/json', 'X-Forwarded-For': ip },
        body: JSON.stringify(withCaptcha({ email, password }, b?.captcha_token)),
    });
    const d = await r.json().catch(() => ({}));
    if (r.ok) {
        await Promise.all([guardClear(env, emailKey), guardClear(env, ipKey)]);
        log('ok', 200);
        return json({ ok: true, session: d }, 200);
    }
    const code = `${d?.error_code || ''} ${d?.error || ''} ${d?.msg || ''}`;
    const errCode = String(d?.error_code || '');

    /* كابتشا مكملش ≠ كلمة سر غلط: المشروع بيرفض الطلب قبل ما يبص على كلمة السر
       أصلًا. كان بيتحسب محاولة فاشلة ويقفل الحساب بعد ٣–٥ محاولات (اتأكدت على الحي
       ٣٠ ديسمبر: ٣ طلبات من غير توكن ← قفل ٩٠٠ ثانية). دلوقتي بيرجع بكود خاص،
       والصفحة بتطلب من الطالب يكمّل الصندوق من غير أي عقوبة. */
    if (/captcha/i.test(code)) {
        log('captcha_failed', 400);
        return json({ ok: false, code: 'captcha', error_code: 'captcha_failed' }, 400);
    }

    /* The Auth hook refuses a locked account with its own sentence; answer as
       the same lock so the page shows one clear line with the wait. */
    if (/كلمة السر الغلط كبير|maximum number of password/i.test(code)) {
        const wait = await guardWait(env, emailKey);
        log('locked_hook', 429);
        return json({ ok: false, code: 'locked', wait: wait || LOGIN_LOCK_S }, 429);
    }

    /* العدّاد بيزيد على رفض بيانات الدخول بس. بريد مش متأكد، أو حد معدّل، أو خطأ
       مؤقت في الخدمة — كل دول مابيقفلوش حساب حد. */
    const bad = /invalid_credentials|invalid login|invalid_grant|invalid password/i.test(code)
        || (errCode === '' && (r.status === 400 || r.status === 401));
    if (bad) {
        const [l1, l2] = await Promise.all([
            guardHit(env, emailKey, LOGIN_MAX_FAILS, LOGIN_WINDOW_S, LOGIN_LOCK_S),
            guardHit(env, ipKey, LOGIN_IP_MAX, 3600, LOGIN_IP_LOCK_S),
        ]);
        const lock = Math.max(l1, l2);
        log(lock > 0 ? 'locked_after_fail' : 'invalid_credentials', lock > 0 ? 429 : r.status);
        if (lock > 0) return json({ ok: false, code: 'locked', wait: lock }, 429);
    } else {
        log(errCode || `http_${r.status}`, r.status);
    }
    return json({ ok: false, error_code: d?.error_code || '', msg: d?.msg || d?.message || '', error: d?.error || '' }, r.status);
}

/* ---- Sign-up, password change, reset and resend through the Worker --------
   These exist so the leaked-password check runs on the server, not only in
   the page. The body goes to Supabase unchanged (plus the captcha token when
   there is one) and the answer comes back as it was. */
async function handleSignup(request, env, url) {
    if (request.method !== 'POST') return json({ error: 'method not allowed' }, 405);
    let b;
    try { b = await request.json(); } catch { return json({ error: 'طلب غير صالح.' }, 400); }
    if (await pwnedCount(String(b?.password || '')) > 0) return json({ code: 'pwned', error_code: 'pwned', msg: PWNED_MSG }, 400);
    if (await authMailLimited(env, 'signup', normEmail(b?.email), clientIp(request))) return json({ error: AUTH_MAIL_BUSY }, 429);
    if (await mailDayBlocked(env)) return json({ code: 'mail_day_cap', error: MAIL_DAY_MSG }, 429);
    const q = url.searchParams.get('redirect_to');
    const target = `${env.SUPA_URL}/auth/v1/signup${q ? `?redirect_to=${encodeURIComponent(q)}` : ''}`;
    const r = await proxyAuth(env, target, 'POST', withCaptcha(b, b?.captcha_token), null);
    if (r.ok) await mailBump(env);
    return r;
}

async function handleSetPassword(request, env) {
    if (request.method !== 'POST') return json({ error: 'method not allowed' }, 405);
    const auth = request.headers.get('Authorization') || '';
    if (!auth.startsWith('Bearer ')) return json({ error: 'unauthorized' }, 401);
    let b;
    try { b = await request.json(); } catch { return json({ error: 'طلب غير صالح.' }, 400); }
    if (await pwnedCount(String(b?.password || '')) > 0) return json({ code: 'pwned', error_code: 'pwned', msg: PWNED_MSG }, 400);
    return proxyAuth(env, `${env.SUPA_URL}/auth/v1/user`, 'PUT', b, auth.slice(7));
}

async function handleRecover(request, env) {
    if (request.method !== 'POST') return json({ error: 'method not allowed' }, 405);
    const b = await request.json().catch(() => null);
    if (!b) return json({ error: 'طلب غير صالح.' }, 400);
    if (await authMailLimited(env, 'recover', normEmail(b?.email), clientIp(request))) return json({ error: AUTH_MAIL_BUSY }, 429);
    if (await mailDayBlocked(env)) return json({ code: 'mail_day_cap', error: MAIL_DAY_MSG }, 429);
    const r = await proxyAuth(env, `${env.SUPA_URL}/auth/v1/recover`, 'POST', withCaptcha(b, b?.captcha_token), null);
    if (r.ok) await mailBump(env);
    return r;
}

async function handleResend(request, env) {
    if (request.method !== 'POST') return json({ error: 'method not allowed' }, 405);
    const b = await request.json().catch(() => null);
    if (!b) return json({ error: 'طلب غير صالح.' }, 400);
    if (await authMailLimited(env, 'resend', normEmail(b?.email), clientIp(request))) return json({ error: AUTH_MAIL_BUSY }, 429);
    if (await mailDayBlocked(env)) return json({ code: 'mail_day_cap', error: MAIL_DAY_MSG }, 429);
    const r = await proxyAuth(env, `${env.SUPA_URL}/auth/v1/resend`, 'POST', withCaptcha(b, b?.captcha_token), null);
    if (r.ok) await mailBump(env);
    return r;
}

/* ---- Proving the address without blocking the account ---------------------
   Sign-up no longer waits for an email (the project has Confirm email off), so
   the address is proven afterwards: the page asks the Worker for the code,
   Supabase mails it through whatever sender the project has configured that
   day (Gmail SMTP today, the Send Email Hook once a provider is in place), and
   the code is checked against Supabase. Nothing here can fail a sign-up. */
async function userFromToken(env, token) {
    try {
        const r = await fetch(`${env.SUPA_URL}/auth/v1/user`, {
            headers: { apikey: env.SUPA_KEY, Authorization: `Bearer ${token}` },
            signal: AbortSignal.timeout(4000),
        });
        if (!r.ok) return null;
        const u = await r.json();
        return u?.id ? u : null;
    } catch { return null; }
}

async function handleVerifySend(request, env) {
    if (request.method !== 'POST') return json({ error: 'method not allowed' }, 405);
    const auth = request.headers.get('Authorization') || '';
    if (!auth.startsWith('Bearer ')) return json({ ok: false, code: 'unauthorized' }, 401);
    const b = await request.json().catch(() => ({}));
    const u = await userFromToken(env, auth.slice(7));
    if (!u) return json({ ok: false, code: 'unauthorized' }, 401);
    const email = String(u.email || '').trim().toLowerCase();
    if (!email) return json({ ok: false, code: 'no_email' }, 400);

    /* Three codes an hour per account: enough for a lost email, few enough that
       one student cannot spend the project's daily sending quota. */
    const wait = await guardHit(env, `v:${u.id}`, 3, 3600, 900);
    if (wait > 0) return json({ ok: false, code: 'locked', wait }, 429);

    if (await mailDayBlocked(env)) return json({ ok: false, code: 'mail_day_cap', error: MAIL_DAY_MSG }, 429);
    const r = await fetch(`${env.SUPA_URL}/auth/v1/otp`, {
        method: 'POST',
        headers: { apikey: env.SUPA_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify(withCaptcha({ email, create_user: false }, b?.captcha_token)),
    });
    if (r.ok) await mailBump(env);
    if (!r.ok) {
        const d = await r.json().catch(() => ({}));
        return json({ ok: false, code: d?.error_code || 'send_failed' }, 200);
    }
    return json({ ok: true }, 200);
}

async function handleVerifyMark(request, env) {
    if (request.method !== 'POST') return json({ error: 'method not allowed' }, 405);
    const auth = request.headers.get('Authorization') || '';
    if (!auth.startsWith('Bearer ')) return json({ ok: false, code: 'unauthorized' }, 401);
    try {
        const r = await fetch(`${env.SUPA_URL}/rest/v1/rpc/email_verify_mark`, {
            method: 'POST',
            headers: { apikey: env.SUPA_KEY, Authorization: auth, 'Content-Type': 'application/json' },
            body: '{}',
            signal: AbortSignal.timeout(4000),
        });
        return json({ ok: r.ok }, r.ok ? 200 : 400);
    } catch { return json({ ok: false }, 502); }
}

/* ---- Send Email Hook: Supabase -> Worker -> provider ---------------------
   A project has one SMTP sender, so a second provider only helps if the mail
   leaves from here. Supabase hands over the action and its token, this code
   writes the message and walks the configured providers in order: one that
   fails or is out of quota falls through to the next. The hook answers 200 even
   when every provider failed, because a failed send must never become a failed
   sign-in or password reset on the page. */
function b64bytes(b64) {
    const bin = atob(b64.replace(/-/g, '+').replace(/_/g, '/'));
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
}

/* Compared in constant time: a signature check that leaks how much of it matched
   is a signature check someone can grind. */
function sameString(a, b) {
    if (a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return diff === 0;
}

async function hookSignatureOk(env, request, raw) {
    const secret = String(env.EMAIL_HOOK_SECRET || '').trim();
    if (!secret) return false;
    const id = request.headers.get('webhook-id') || '';
    const ts = request.headers.get('webhook-timestamp') || '';
    const sigHeader = request.headers.get('webhook-signature') || '';
    if (!id || !ts || !sigHeader) return false;
    /* Five minutes of slack: a replayed request older than that is refused. */
    if (Math.abs(Math.floor(Date.now() / 1000) - Number(ts)) > 300) return false;
    try {
        const key = b64bytes(secret.replace(/^v1,/, '').replace(/^whsec_/, ''));
        const k = await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
        const mac = await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(`${id}.${ts}.${raw}`));
        const mine = btoa(String.fromCharCode(...new Uint8Array(mac)));
        return sigHeader.split(' ').some((part) => sameString(part.replace(/^v1,/, ''), mine));
    } catch { return false; }
}

/* The four actions that matter to a student. Anything else still goes out, with
   the plain wording, so a new Supabase action never silently stops mailing. */
function hookMail(action, d) {
    const code = String(d?.token || '');
    const ar = {
        signup: ['أكد بريدك على AZU Science', `كود تأكيد بريدك: ${code}\n\nلو مش انت اللي سجّلت، اتجاهل الرسالة دي.`],
        recovery: ['استعادة كلمة السر — AZU Science', `كود استعادة كلمة السر: ${code}\n\nلو مش انت اللي طلبته، اتجاهل الرسالة دي.`],
        magiclink: ['كود الدخول — AZU Science', `كود الدخول بتاعك: ${code}`],
        email_change: ['تأكيد الإيميل الجديد — AZU Science', `كود تأكيد الإيميل الجديد: ${code}`],
        invite: ['دعوة لـ AZU Science', `كود الدعوة: ${code}`],
        reauthentication: ['كود التأكيد — AZU Science', `كود التأكيد: ${code}`],
    };
    const en = {
        signup: ['Confirm your email on AZU Science', `Your confirmation code: ${code}\n\nIf you did not sign up, ignore this message.`],
        recovery: ['Reset your password — AZU Science', `Your reset code: ${code}\n\nIf you did not ask for it, ignore this message.`],
        magiclink: ['Your sign-in code — AZU Science', `Your code: ${code}`],
        email_change: ['Confirm your new email — AZU Science', `Your code: ${code}`],
        invite: ['Invitation to AZU Science', `Your code: ${code}`],
        reauthentication: ['Your confirmation code — AZU Science', `Your code: ${code}`],
    };
    const pick = (ar[action] || ar.signup);
    const alt = (en[action] || en.signup);
    return { subject: pick[0], text: `${pick[1]}\n\n— — —\n\n${alt[1]}` };
}

async function sendOne(kind, key, from, fromName, to, subject, text) {
    const k = String(key || '').trim();
    if (!k) return false;
    try {
        if (kind === 'brevo') {
            const r = await fetch('https://api.brevo.com/v3/smtp/email', {
                method: 'POST',
                headers: { 'api-key': k, 'Content-Type': 'application/json' },
                body: JSON.stringify({ sender: { email: from, name: fromName }, to: [{ email: to }], subject, textContent: text }),
                signal: AbortSignal.timeout(8000),
            });
            return r.ok;
        }
        if (kind === 'smtp2go') {
            const r = await fetch('https://api.smtp2go.com/v3/email/send', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ api_key: k, sender: `${fromName} <${from}>`, to: [to], subject, text_body: text }),
                signal: AbortSignal.timeout(8000),
            });
            if (!r.ok) return false;
            const d = await r.json().catch(() => ({}));
            return d?.data?.succeeded > 0;
        }
        if (kind === 'resend') {
            const r = await fetch('https://api.resend.com/emails', {
                method: 'POST',
                headers: { Authorization: `Bearer ${k}`, 'Content-Type': 'application/json' },
                body: JSON.stringify({ from: `${fromName} <${from}>`, to: [to], subject, text }),
                signal: AbortSignal.timeout(8000),
            });
            return r.ok;
        }
        return false;
    } catch { return false; }
}

/* Sending happens after the answer: Supabase waits only a few seconds for this
   hook, and a slow provider must never turn into a failed sign-in or password
   reset on the page. The signature check is the one thing answered before it,
   because a request that did not come from the project is not a delivery
   problem, it is someone trying to use us as an open relay. */
async function deliverHookMail(env, p) {
    const to = String(p?.user?.email || '').trim();
    if (!to) return;
    const mail = hookMail(String(p?.email_data?.email_action_type || 'signup'), p?.email_data || {});
    const from = String(env.EMAIL_FROM || '').trim();
    const fromName = String(env.EMAIL_FROM_NAME || 'AZU Science').trim();
    if (!from) return;

    /* Primary then fallback. Order lives in the environment so a provider can be
       swapped or removed without touching this code. */
    const chain = [
        [String(env.EMAIL_PROVIDER_1 || '').trim(), env.EMAIL_KEY_1],
        [String(env.EMAIL_PROVIDER_2 || '').trim(), env.EMAIL_KEY_2],
    ].filter(([kind, key]) => kind && key);
    for (const [kind, key] of chain) {
        if (await sendOne(kind, key, from, fromName, to, mail.subject, mail.text)) return;
    }
}

async function handleEmailHook(request, env, ctx) {
    if (request.method !== 'POST') return json({ error: 'method not allowed' }, 405);
    const raw = await request.text();
    /* No secret configured means the hook was never switched on in the project.
       Answering 200 without sending keeps a half-finished setup from breaking
       sign-in or password reset; the hook is only ever installed with the secret
       in the same sitting, and the check below refuses anything unsigned. */
    if (!String(env.EMAIL_HOOK_SECRET || '').trim()) return json({ ok: true, sent: false }, 200);
    if (!(await hookSignatureOk(env, request, raw))) return json({ error: 'unauthorized' }, 401);
    let p = null;
    try { p = JSON.parse(raw); } catch { p = null; }
    /* Everything below answers 200: a body we cannot read, a provider that is
       down, a provider out of quota. The auth action has already happened. */
    if (p) {
        const job = deliverHookMail(env, p);
        if (ctx && ctx.waitUntil) ctx.waitUntil(job); else await job;
    }
    return json({ ok: true }, 200);
}

/* ---- Session age, enforced here ------------------------------------------
   Supabase's session time-box and inactivity timeout are paid-plan settings,
   so a refresh token otherwise stays valid for ever. The Worker is the only
   place a session is renewed: it reads the session id from the fresh access
   token, records the use in session_activity, and refuses to hand the tokens
   back when the session sat idle for 30 days or lived 90 days. A student who
   opens the site renews hourly and never notices; a session nobody uses ends.
   When a database call fails the check fails open: a student is never signed
   out because the database hiccuped. */
const SESSION_IDLE_DAYS = 30, SESSION_MAX_DAYS = 90;

function jwtPayload(token) {
    try {
        const part = String(token || '').split('.')[1];
        if (!part) return null;
        const b64 = part.replace(/-/g, '+').replace(/_/g, '/');
        const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
        return JSON.parse(atob(padded));
    } catch { return null; }
}

async function sessionTouch(env, sessionId, userId) {
    if (!sessionId || !userId) return 'ok';
    const r = await guardRpc(env, 'session_touch', {
        p_session: sessionId, p_user: userId,
        p_idle_days: SESSION_IDLE_DAYS, p_max_days: SESSION_MAX_DAYS,
    });
    return typeof r === 'string' ? r : 'ok';
}

async function handleRefresh(request, env) {
    if (request.method !== 'POST') return json({ error: 'method not allowed' }, 405);
    const b = await request.json().catch(() => null);
    if (!b || !b.refresh_token) return json({ error: 'طلب غير صالح.' }, 400);
    let r, d;
    try {
        r = await fetch(`${env.SUPA_URL}/auth/v1/token?grant_type=refresh_token`, {
            method: 'POST',
            headers: { apikey: env.SUPA_KEY, 'Content-Type': 'application/json' },
            body: JSON.stringify({ refresh_token: String(b.refresh_token) }),
        });
        d = await r.json().catch(() => ({}));
    } catch { return json({ error: 'تعذر الاتصال الآن. جرّب تاني.' }, 502); }
    if (!r.ok) return json({ ok: false, ...d }, r.status);

    const claims = jwtPayload(d.access_token) || {};
    const verdict = await sessionTouch(env, claims.session_id, claims.sub);
    if (verdict !== 'ok') {
        /* The new tokens are not handed back, and the refresh token this call
           used has already been rotated by Supabase, so the session cannot go on. */
        return json({ ok: false, code: 'session_expired', reason: verdict }, 401);
    }
    return json({ ok: true, session: d }, 200);
}

/* ---------- AI agent (existing) ---------- */

/* Re-streams Gemini SSE as {d: delta} events, holding back a trailing
   "SRC:" line, then a final {done, text, sources} event. */
function streamReply(upstream, docs, onFinal) {
    const enc = new TextEncoder(), dec = new TextDecoder();
    const { readable, writable } = new TransformStream();
    const w = writable.getWriter();
    const send = (o) => w.write(enc.encode(`data: ${JSON.stringify(o)}\n\n`));
    (async () => {
        let full = '', sent = 0, buf = '';
        try {
            const reader = upstream.getReader();
            for (;;) {
                const { done, value } = await reader.read();
                if (done) break;
                buf += dec.decode(value, { stream: true });
                let i;
                while ((i = buf.indexOf('\n')) >= 0) {
                    const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
                    if (!line.startsWith('data:')) continue;
                    try {
                        const j = JSON.parse(line.slice(5));
                        full += (j.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('');
                    } catch { /* ignore */ }
                }
                // emit all but a possible SRC tail (hold back from the last "SRC" or last 80 chars)
                const k = full.lastIndexOf('SRC:');
                const safe = k >= 0 && full.length - k < 200 ? k : Math.max(sent, full.length - 6);
                if (safe > sent) { await send({ d: full.slice(sent, safe) }); sent = safe; }
            }
        } catch { /* fall through to final */ }
        const fin = splitSources(full, docs);
        if (onFinal) { try { await onFinal(fin); } catch { /* ignore */ } }
        await send({ done: true, text: fin.text || 'تعذر الحصول على إجابة الآن. حاول مرة أخرى.', sources: fin.sources });
        await w.close();
    })();
    return new Response(readable, { headers: { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache', ...cors() } });
}


/* ---------- Cached public file listings (anon-readable, live files only) ----------
   Students all fetch the same lists; serve them from KV for 60 s instead of
   hitting Supabase for every page view (saves egress and requests). */
const SAFE_ID = /^[A-Za-z0-9_-]{1,40}$/;
async function handleFilesList(request, url, env) {
    /* No guests: signed-in only, read with the student's token so RLS returns only their cohort (no shared cache). */
    const tk = bearer(request);
    if (!tk || !(await verifyUser(env, tk))) return json({ error: 'unauthorized' }, 401);
    const f = url.searchParams.get('faculty') || '', d = url.searchParams.get('dept') || '';
    const yr = url.searchParams.get('year'), course = url.searchParams.get('course');
    if (!SAFE_ID.test(f) || !SAFE_ID.test(d)) return json({ error: 'bad params' }, 400);
    let q;
    if (course !== null) {
        const y = Number(yr);
        if (!Number.isInteger(y) || y < 0 || y > 9 || course.length > 80) return json({ error: 'bad params' }, 400);
        q = `files?select=id,title,kind,size_bytes,ext,sort_order&faculty=eq.${f}&department=eq.${d}&year=eq.${y}&course_code=eq.${encodeURIComponent(course)}&status=eq.live&order=sort_order.asc,id.asc&limit=100`;
    } else {
        q = `files?select=id,faculty,category,department,year,course_code,title,kind,size_bytes,status,created_at&faculty=eq.${f}&department=eq.${d}&status=eq.live&order=year.asc,created_at.desc&limit=200`;
    }
    const hdr = { 'Content-Type': 'application/json; charset=utf-8' };
    let r;
    try { r = await fetch(`${env.SUPA_URL}/rest/v1/${q}`, { headers: { apikey: env.SUPA_KEY, Authorization: `Bearer ${tk}` } }); }
    catch { return json({ error: 'upstream unavailable' }, 502); }
    /* Never turn an upstream error into an empty list: the page would show "no files" for a real outage.
       A 502 lets the client fall back to reading Supabase directly or show a real error. */
    if (!r.ok) return json({ error: 'upstream error', status: r.status }, 502);
    const body = await r.text();
    return new Response(body, { headers: cors({ ...hdr, 'Cache-Control': 'private, no-store' }) });
}

/* ---------- AI answer cache: repeated single-turn questions cost no model quota ---------- */
async function aiCacheKey(question, profile) {
    const norm = question.toLowerCase().replace(/[\s،؟?.,!]+/g, ' ').trim().slice(0, 300);
    /* الشعبة جزء من المفتاح: إجابة اتولدت لشعبة ما تروحش لشعبة تانية. */
    const raw = `${norm}|${profile?.faculty || ''}|${profile?.department || ''}|${profile?.year || ''}|${profile?.track || ''}`;
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
    /* ai2: بادئة جديدة — أي إجابة متخزنة بالمفتاح القديم (من غير الشعبة) مابقتش تتقرأ خالص. */
    return 'ai2:' + [...new Uint8Array(buf)].slice(0, 16).map((b) => b.toString(16).padStart(2, '0')).join('');
}
async function aiCachePut(env, key, fin) {
    if (!key || !fin || !fin.text || fin.text.length < 30 || /غير متاح|تعذر/.test(fin.text)) return;
    try { await env.AZU_CACHE.put(key, JSON.stringify(fin), { expirationTtl: 21600 }); } catch { /* ignore */ }
}

/* Per-model call log (metadata only: provider, model, HTTP status, milliseconds,
   whether it produced the answer). Never the question or the answer. */
function aiLog(env, provider, model, status, ms, answered) {
    try {
        return fetch(`${env.SUPA_URL}/rest/v1/rpc/error_log_add`, {
            method: 'POST',
            headers: { apikey: env.SUPA_KEY, Authorization: `Bearer ${env.SUPA_KEY}`, 'x-azu-rl': env.RL_SECRET || '', 'Content-Type': 'application/json' },
            body: JSON.stringify({ p_route: '/ai-model', p_status: status, p_msg: `${provider} model=${model} ms=${ms} answered=${answered ? 1 : 0}`, p_user: null, p_ua: '' }),
            signal: AbortSignal.timeout(2500),
        }).catch(() => {});
    } catch { return Promise.resolve(); }
}

async function handleAgent(request, env, ctx) {
    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    const ipGate = await rateLimited(env, ip);
    if (ipGate === 'down') return json({ error: 'الخدمة مشغولة دلوقتي. جرّب تاني بعد لحظات.' }, 503);
    if (ipGate === 'limited') {
        return json({ text: 'عدد الطلبات كبير الآن. جرّب مرة أخرى بعد قليل.', sources: [] }, 200);
    }
    /* No guests: the assistant answers signed-in students only. */
    const agentToken = bearer(request);
    const agentUser = agentToken ? await verifyUser(env, agentToken) : null;
    if (!agentUser?.id) return json({ error: 'سجّل دخولك لاستخدام المساعد.' }, 401);
    /* A per-student ceiling as well: one account cannot drain the free model quota for everyone. */
    {
        const g1 = await userRateGate(env, `${agentUser.id}:ai`, AI_PER_MIN, 60_000, agentToken);
        const aiDayCap = Number(env.AI_PER_DAY || AI_PER_DAY) || AI_PER_DAY;
        const g2 = await userRateGate(env, `${agentUser.id}:ai:d`, aiDayCap, 86_400_000, agentToken);
        if (g1 === 'down' || g2 === 'down') return json({ error: 'الخدمة مشغولة دلوقتي. جرّب تاني بعد لحظات.' }, 503);
        /* حاجز تاني مستقل عن القاعدة: لو القاعدة بطيئة الكاش بيوقف الطالب الغريب. */
        if (g1 === 'limited' || await kvLimit(env, `${agentUser.id}:ai:m`, AI_PER_MIN, 60)) {
            return json({
                code: 'ai_minute_cap',
                text: 'بعتّ رسايل كتير في وقت قصير. استنى دقيقة وجرّب تاني.\nYou are sending messages too quickly. Wait a minute and try again.',
                sources: [],
            }, 200);
        }
        if (g2 === 'limited') {
            return json({
                code: 'ai_daily_cap',
                text: "خلص سقف المساعد النهارده. بيرجع تاني بعد ٢٤ ساعة من أول رسالة بعتها، وباقي المنصة شغالة عادي.\nYou have reached today's assistant limit. It resets 24 hours after your first message; the rest of the platform keeps working.",
                sources: [],
            }, 200);
        }
    }

    // POST carries { messages: [{role, text}] } in the body. No GET variant:
    // conversation text must never appear in a URL (logs, history).
    if (request.method !== 'POST') return json({ error: 'method not allowed' }, 405);
    let raw = [];
    let body;
    try {
        body = await request.json();
    } catch {
        return json({ error: 'invalid json' }, 400);
    }
    raw = Array.isArray(body?.messages) ? body.messages : [];

    const history = raw
        .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.text === 'string')
        .slice(-MAX_MESSAGES)
        .map((m) => ({ role: m.role, content: m.text.slice(0, MAX_CHARS) }));
    if (!history.length || history[history.length - 1].role !== 'user') {
        return json({ error: 'no user message' }, 400);
    }

    const profile = cleanProfile(body?.profile);
    const cacheKey = history.length === 1 && history[0].content.length <= 300 ? await aiCacheKey(history[0].content, profile) : null;
    if (cacheKey) {
        try { const hit = await env.AZU_CACHE.get(cacheKey); if (hit) return json(JSON.parse(hit)); } catch { /* miss */ }
    }
    const [catalog, allDocs] = await Promise.all([fileCatalog(env, agentToken, agentUser.id), loadKnowledge(env, agentToken)]);
    const lastQ = history[history.length - 1].content;
    const docs = selectKnowledge(allDocs, lastQ + ' ' + (history.length > 1 ? history[history.length - 2].content : ''), profile);
    const knowledge = docs.map((d) => `[${d.slug}] ${d.title}:\n${d.body}`).join('\n\n');
    const termsText = relevantTerms(lastQ);
    const systemPrompt = SYSTEM_PROMPT
        .replace('{CATALOG}', catalog || 'تعذر تحميل قائمة الملفات الآن.')
        .replace('{KNOWLEDGE}', knowledge || 'لا توجد معلومات إضافية موثقة حتى الآن.')
        .replace('{TERMS}', termsText)
        .replace('{PROFILE}', profileText(profile));
    const wantsStream = body?.stream === true;
    const groqPrompt = SYSTEM_PROMPT
        .replace('{CATALOG}', (catalog || '').slice(0, 1500))
        .replace('{KNOWLEDGE}', trimKnowledge(docs, lastQ, 6500).map((d) => `[${d.slug}] ${d.title}:\n${d.body}`).join('\n\n') || 'لا توجد معلومات إضافية موثقة حتى الآن.')
        .replace('{TERMS}', termsText.slice(0, 1500))
        .replace('{PROFILE}', profileText(profile));

    /* Primary brain: Gemini (free tier). Falls back to the Groq chain when the
       key is missing or the quota/errors kick in. */
    if (env.GEMINI_API_KEY) {
        try {
            const gbody = JSON.stringify({
                system_instruction: { parts: [{ text: systemPrompt }] },
                contents: history.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
                generationConfig: { maxOutputTokens: 3000, temperature: 0.4 },
            });
            const gh = { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY };
            for (const gm of (env.GEMINI_MODELS || 'gemini-3-flash-preview,gemini-3.1-flash-lite,gemini-3.5-flash').split(',')) {
                const base = `https://generativelanguage.googleapis.com/v1beta/models/${gm.trim()}:`;
                const t0 = Date.now();
                try {
                if (wantsStream) {
                    // abort only while waiting for the first response; the stream itself may run longer
                    const ac = new AbortController(); const tm = setTimeout(() => ac.abort(), 9000);
                    const res = await fetch(base + 'streamGenerateContent?alt=sse', { method: 'POST', headers: gh, body: gbody, signal: ac.signal });
                    clearTimeout(tm);
                    if (res.ok && res.body) { { const lp = aiLog(env, 'gemini', gm.trim(), res.status, Date.now() - t0, true); if (ctx && ctx.waitUntil) ctx.waitUntil(lp); } return streamReply(res.body, docs, (fin) => aiCachePut(env, cacheKey, fin)); }
                    await aiLog(env, 'gemini', gm.trim(), res.status, Date.now() - t0, false);
                } else {
                    const res = await fetch(base + 'generateContent', { method: 'POST', headers: gh, body: gbody, signal: AbortSignal.timeout(15000) });
                    if (res.ok) {
                        const data = await res.json();
                        const text = (data.candidates?.[0]?.content?.parts || []).filter((p) => !p.thought).map((p) => p.text || '').join('').trim();
                        if (text) { { const lp = aiLog(env, 'gemini', gm.trim(), res.status, Date.now() - t0, true); if (ctx && ctx.waitUntil) ctx.waitUntil(lp); } const fin = splitSources(text, docs); await aiCachePut(env, cacheKey, fin); return json(fin); }
                    }
                    await aiLog(env, 'gemini', gm.trim(), res.status, Date.now() - t0, false);
                }
                } catch { await aiLog(env, 'gemini', gm.trim(), 0, Date.now() - t0, false); /* timeout or network error: try the next model */ }
            }
        } catch { /* fall through to Groq */ }
    }

    const models = (env.MODELS || 'openai/gpt-oss-120b,qwen/qwen3.8-27b').split(',');
    for (const model of models) {
        const t0 = Date.now();
        try {
            const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${env.GROQ_API_KEY}`,
                },
                body: JSON.stringify({
                    model: model.trim(),
                    messages: [{ role: 'system', content: groqPrompt }, ...history],
                    max_tokens: 1200,
                    temperature: 0.4,
                }),
                signal: AbortSignal.timeout(15000),
            });
            if (!res.ok) { await aiLog(env, 'groq', model.trim(), res.status, Date.now() - t0, false); continue; }
            const data = await res.json();
            const text = (data.choices?.[0]?.message?.content || '').trim();
            if (!text) continue;
            { { const lp = aiLog(env, 'groq', model.trim(), res.status, Date.now() - t0, true); if (ctx && ctx.waitUntil) ctx.waitUntil(lp); } const fin = splitSources(text, docs); await aiCachePut(env, cacheKey, fin); return json(fin); }
        } catch { await aiLog(env, 'groq', model.trim(), 0, Date.now() - t0, false); }
    }
    return json({
        text: 'المساعد غير متاح الآن بسبب الضغط على الخدمة. جرّب مرة أخرى بعد قليل.',
        sources: [],
    }, 200);
}

/* ---------- Study Helper: lecture text -> summary, questions, flashcards ----------
   The PDF never leaves the student's device: the browser extracts the text and
   sends only text here. Two modes, so the page can show real progress:
     { mode: 'notes', text }  -> { notes }      one chunk -> factual notes
     { mode: 'pack',  notes } -> { overview, keyPoints, questions, flashcards }
   Everything must come from the material itself; the model is told to invent
   nothing and to answer in English. Errors reach the page as plain English. */

const STUDY_CHUNK_MAX = 9000;    // chars accepted in one 'notes' call
const STUDY_NOTES_MAX = 60000;   // chars accepted in the final 'pack' call
const STUDY_SYS = [
    'You are a study assistant for university science students.',
    'Use ONLY the material given in the user message. Never add facts from outside it, never guess, and never invent numbers, names, references or sources.',
    'If the material is unclear or incomplete, say less instead of guessing.',
    'Write in English only, even when the material is in another language; keep official names, units and symbols as they appear.',
].join(' ');

const STUDY_UNAVAILABLE = 'The Study Helper is not available right now. Please try again in a few minutes.';
const STUDY_NOT_ON = 'The Study Helper is not switched on yet.';

/* One Groq chat call with model fallback; returns { text, status }. */
async function groqChat(env, system, user, { maxTokens = 1200, json = false, timeout = 30000 } = {}) {
    if (!env.GROQ_API_KEY) return { text: '', status: 0 };
    const models = (env.MODELS || 'openai/gpt-oss-120b,qwen/qwen3.8-27b').split(',').map((m) => m.trim()).filter(Boolean);
    let last = 0;
    for (const model of models) {
        const body = {
            model,
            messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
            max_tokens: maxTokens,
            temperature: 0.2,
        };
        if (json) body.response_format = { type: 'json_object' };
        if (model.startsWith('openai/gpt-oss')) body.reasoning_effort = 'low';
        try {
            const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.GROQ_API_KEY}` },
                body: JSON.stringify(body),
                signal: AbortSignal.timeout(timeout),
            });
            last = res.status;
            if (!res.ok) continue;
            const data = await res.json();
            const text = (data.choices?.[0]?.message?.content || '').trim();
            if (text) return { text, status: res.status };
        } catch { last = 0; }
    }
    return { text: '', status: last };
}

/* Parses the model's JSON, tolerating code fences and stray prose around it. */
function parseJsonLoose(s) {
    const raw = String(s || '').replace(/^\s*```(?:json)?/i, '').replace(/```\s*$/, '').trim();
    try { return JSON.parse(raw); } catch { /* try the outermost braces */ }
    const a = raw.indexOf('{'), b = raw.lastIndexOf('}');
    if (a >= 0 && b > a) { try { return JSON.parse(raw.slice(a, b + 1)); } catch { /* give up */ } }
    return null;
}

/* Keeps the pack usable whatever the model returned: strings trimmed and capped,
   empty rows dropped, counts limited so the page stays readable. */
function normalisePack(o) {
    const s = (v, max) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');
    const list = (v, max, cap) => (Array.isArray(v) ? v.map((x) => s(x, max)).filter(Boolean).slice(0, cap) : []);
    const pairs = (v, kf, kv, cap) => (Array.isArray(v) ? v.map((x) => ({ [kf]: s(x?.[kf], 400), [kv]: s(x?.[kv], 1200) })).filter((x) => x[kf] && x[kv]).slice(0, cap) : []);
    return {
        overview: typeof o?.overview === 'string' ? o.overview.replace(/\s+/g, ' ').trim().slice(0, 2500) : '',
        keyPoints: list(o?.keyPoints, 400, 12),
        questions: pairs(o?.questions, 'q', 'a', 15),
        problems: pairs(o?.problems, 'q', 'a', 8),
        flashcards: pairs(o?.flashcards, 'front', 'back', 20),
    };
}

/* Soft per-user cap that works without RL_SECRET: the KV counter is approximate
   (KV is eventually consistent) but it guarantees a ceiling on the test Worker,
   where the database rate_hit function may refuse the call. */
async function kvLimit(env, key, cap, windowSec) {
    if (!env.AZU_CACHE) return false;
    const k = `rl:${key}:${Math.floor(Date.now() / (windowSec * 1000))}`;
    let n = 0;
    try { n = Number(await env.AZU_CACHE.get(k)) || 0; } catch { return false; }
    if (n >= cap) return true;
    try { await env.AZU_CACHE.put(k, String(n + 1), { expirationTtl: windowSec }); } catch { /* soft cap only */ }
    return false;
}

/* عدّاد من غير استهلاك: بيتقرا عشان نقول للطالب فاضل كام رسالة قبل ما يستخدم. */
async function kvBump(env, key, windowSec) {
    if (!env.AZU_CACHE) return;
    const k = `rl:${key}:${Math.floor(Date.now() / (windowSec * 1000))}`;
    try { const n = Number(await env.AZU_CACHE.get(k)) || 0; await env.AZU_CACHE.put(k, String(n + 1), { expirationTtl: windowSec }); } catch { /* soft cap only */ }
}

async function kvUsed(env, key, windowSec) {
    if (!env.AZU_CACHE) return 0;
    const k = `rl:${key}:${Math.floor(Date.now() / (windowSec * 1000))}`;
    try { return Number(await env.AZU_CACHE.get(k)) || 0; } catch { return 0; }
}

/* ---------- مساعد العرض التقديمي (اختياري، منفصل عن إنشاء العرض) ----------
   الطالب بيسأل عن عرضه، والمساعد بيرد باقتراحات نص بس. مفيش أي تعديل تلقائي على
   العرض، ومفيش استدعاء من غير ما الطالب يدوس. عدّاد منفصل عن مساعد المذاكرة. */
const DECK_AI_DAY = 20;
const DECK_AI_HOUR = 5;
const DECK_AI_SYS = 'You are a presentation coach for university science students in Egypt. '
    + 'The student is building a slide deck and asks for help with its content. '
    + 'Answer in the language of the question (Arabic or English), briefly and directly, '
    + 'as short numbered points the student can put on a slide. No emoji, no markdown headings, '
    + 'no code blocks. Never invent data, references or results.';

async function deckAiLeft(env, userId) {
    const used = await kvUsed(env, `${userId}:deckai:day`, 86400);
    return Math.max(0, DECK_AI_DAY - used);
}

async function handleDeckAi(request, env, url) {
    const token = bearer(request);
    if (!token) return json({ error: 'signin' }, 401);
    const user = await verifyUser(env, token);
    if (!user?.id) return json({ error: 'signin' }, 401);

    if (request.method === 'GET') {
        return json({ left: await deckAiLeft(env, user.id), cap: DECK_AI_DAY });
    }
    if (request.method !== 'POST') return json({ error: 'method not allowed' }, 405);
    if (!env.GROQ_API_KEY) return json({ error: 'off' }, 503);

    /* الرصيد بيتخصم بعد نجاح الرد بس: طلب فشل أو الشبكة قطعت ما بياخدش رسالة من الطالب. */
    const left = await deckAiLeft(env, user.id);
    const hourUsed = await kvUsed(env, `${user.id}:deckai:hour`, 3600);
    if (left <= 0 || hourUsed >= DECK_AI_HOUR) {
        return json({ error: 'cap', left, cap: DECK_AI_DAY }, 429);
    }

    let body;
    try { body = await request.json(); } catch { return json({ error: 'bad_request' }, 400); }
    /* مفتاح تكرار: لو نفس الطلب اتبعت تاني (الشبكة قطعت بعد ما الرد اتعمل) بنرجّع
       نفس الرد من الكاش من غير ما نخصم رصيد تاني ومن غير ما ننده الموديل تاني. */
    const reqId = String(body?.reqId || '').replace(/[^A-Za-z0-9-]/g, '').slice(0, 48);
    const cacheKey = reqId ? `deckai:res:${user.id}:${reqId}` : '';
    if (cacheKey) {
        try {
            const hit = await env.AZU_CACHE.get(cacheKey);
            if (hit) return json({ ...JSON.parse(hit), cached: true });
        } catch { /* الكاش مش متاح: بنكمّل عادي */ }
    }

    const ask = String(body?.ask || '').replace(/\s+/g, ' ').trim().slice(0, 500);
    const outline = String(body?.outline || '').replace(/\u0000/g, ' ').trim().slice(0, 4000);
    if (ask.length < 4) return json({ error: 'no_ask' }, 400);

    const r = await groqChat(env, DECK_AI_SYS,
        'The deck so far (titles and points):\n---\n' + (outline || '(empty)') + '\n---\n\nStudent: ' + ask,
        { maxTokens: 700, timeout: 30000 });
    if (!r.text) {
        await logError(env, request, new Error(`deck ai failed (${r.status})`), 503, '/deck-ai');
        return json({ error: 'busy' }, 503);
    }
    await kvBump(env, `${user.id}:deckai:day`, 86400);
    await kvBump(env, `${user.id}:deckai:hour`, 3600);
    const payload = { answer: r.text.slice(0, 3000), left: Math.max(0, left - 1), cap: DECK_AI_DAY };
    if (cacheKey) {
        try { await env.AZU_CACHE.put(cacheKey, JSON.stringify(payload), { expirationTtl: 900 }); } catch { /* الكاش مش متاح */ }
    }
    return json(payload);
}

async function handleStudy(request, env) {
    if (request.method !== 'POST') return json({ error: 'method not allowed' }, 405);
    const token = bearer(request);
    if (!token) return json({ error: 'signin' }, 401);
    const user = await verifyUser(env, token);
    if (!user?.id) return json({ error: 'signin' }, 401);
    if (!env.GROQ_API_KEY) return json({ error: 'study_off' }, 503);
    /* A long lecture is a few calls; the cap keeps one account from draining the free quota. */
    /* The live Worker caps per user through the database (rate_hit + RL_SECRET).
       The test Worker may not have that secret, so the KV counter backs it up. */
    if (await userRateLimited(env, `${user.id}:study`, 60, 3_600_000, token)
        || await kvLimit(env, `${user.id}:study`, 60, 3600)
        || await kvLimit(env, `${user.id}:study:day`, 200, 86400)) {
        return json({ error: 'cap' }, 429);
    }

    let body;
    try { body = await request.json(); } catch { return json({ error: 'bad_request' }, 400); }
    const mode = body?.mode === 'pack' ? 'pack' : (body?.mode === 'ask' ? 'ask' : 'notes');
    let text = String(body?.text || '').replace(/\u0000/g, ' ').replace(/[ \t\u00a0]+/g, ' ').trim();

    /* Free question about the student's own file. Same cap as the pack above:
       one counter for the whole Study Helper. */
    if (mode === 'ask') {
        const q = String(body?.question || '').replace(/\s+/g, ' ').trim().slice(0, 400);
        if (q.length < 4) return json({ error: 'no_question' }, 400);
        if (text.length < 80) return json({ error: 'no_text' }, 400);
        if (text.length > STUDY_NOTES_MAX) text = text.slice(0, STUDY_NOTES_MAX);
        const r = await groqChat(env,
            STUDY_SYS + ' When a question needs a calculation, show the working step by step and give the final answer with its unit.',
            'The lecture material:\n---\n' + text + '\n---\n\nStudent question: ' + q
            + '\n\nAnswer only from the material above, in the language the question was asked in, briefly and directly.'
            + ' If the material does not answer it, say so in one short sentence.',
            { maxTokens: 900, timeout: 30000 });
        if (!r.text) {
            await logError(env, request, new Error(`study ask failed (${r.status})`), 503, '/study');
            return json({ error: 'busy' }, 503);
        }
        return json({ answer: r.text.slice(0, 4000) });
    }

    if (mode === 'notes') {
        if (text.length < 80) return json({ error: 'no_text' }, 400);
        if (text.length > STUDY_CHUNK_MAX) return json({ error: 'too_long' }, 400);
        const r = await groqChat(env, STUDY_SYS,
            'From the lecture material below, write short factual study notes: what is defined, what the key relations are, and what a student must remember. '
            + 'Use only this material. No introduction, no conclusion, no opinions, no outside facts. One fact per line, at most 20 lines.\n\n---\n'
            + text + '\n---',
            { maxTokens: 900, timeout: 25000 });
        if (!r.text) {
            await logError(env, request, new Error(`study notes failed (${r.status})`), 503, '/study');
            return json({ error: 'busy' }, 503);
        }
        return json({ notes: r.text.slice(0, 4000) });
    }

    if (text.length < 120) return json({ error: 'no_text' }, 400);
    if (text.length > STUDY_NOTES_MAX) text = text.slice(0, STUDY_NOTES_MAX);
    const r = await groqChat(env, STUDY_SYS,
        'Below are notes taken from one lecture. Build a study pack from them only.\n'
        + 'Reply with one JSON object and nothing else, with exactly these keys:\n'
        + '{"overview": "3-6 sentences saying what the material covers and its main ideas",'
        + ' "keyPoints": ["6-10 short points a student must know"],'
        + ' "questions": [{"q": "exam-style question", "a": "the answer, taken from the material"}],'
        + ' "problems": [{"q": "a numerical problem that uses the numbers, formulas or units in the material", "a": "the full working step by step, then the final answer with its unit"}],'
        + ' "flashcards": [{"front": "term or question", "back": "short answer"}]}\n'
        + 'Give 8-12 questions, 10-16 flashcards, and 3-5 problems. The problems must be real calculations built only from numbers, formulas or units that appear in the material: never invent a number. If the material has no numbers at all, return an empty problems list. Every answer must be supported by the material; if the material does not support an item, leave it out. '
        + 'Plain text inside the JSON: no markdown, no code fences, no extra keys.\n\n---\n' + text + '\n---',
        { maxTokens: 2200, json: true, timeout: 40000 });
    if (!r.text) {
        await logError(env, request, new Error(`study pack failed (${r.status})`), 503, '/study');
        return json({ error: 'busy' }, 503);
    }
    const pack = normalisePack(parseJsonLoose(r.text));
    if (!pack.overview && !pack.keyPoints.length && !pack.questions.length) {
        await logError(env, request, new Error('study pack unparseable'), 502, '/study');
        return json({ error: 'unparseable' }, 502);
    }
    return json(pack);
}

export default {
    async scheduled(event, env, ctx) {
        /* ٢٧ ديسمبر: نسخة الاختبار من غير مجدولات (عشان ما تبعتش إشعارات)، وكان
           ده بيخلي ملفات المحتوى المشترك عمرها ما تتولد: /content/*.json بترجع
           503 «not ready» للأبد. العلم ده بيخلي الكرون بتاع التجريبي يولّد
           المحتوى بس، من غير إشعارات ولا ملخصات. */
        if (env.CONTENT_ONLY === '1') { ctx.waitUntil(contentTick(env).catch(() => {})); ctx.waitUntil(pushTick(env).catch(() => {})); return; }
        /* كل دقيقتين: إرسال إشعارات الموبايل. الأحد 5ص UTC: الملخص الأسبوعي. */
        /* BUG-018: wrangler.toml بتكتب الأحد باسمه (SUN) والكود كان بيقارن بالرقم (0)،
           فالملخص الأسبوعي عمره ما اشتغل. بنقبل الشكلين. */
        const digestCron = event.cron === '0 5 * * 0' || event.cron === '0 5 * * SUN';
        if (digestCron) { ctx.waitUntil(digestTick(env)); return; }
        ctx.waitUntil(healthTick(env).catch(() => {}));
        /* ملفات المحتوى المشترك: بتتولد هنا كل دقيقتين وبتتقدم من /content/*.json. */
        ctx.waitUntil(contentTick(env).catch(() => {}));
        /* إشعار المصطلح: الكرون كل دقيقتين، فبينده مرة واحدة بس في اليوم — أول
           دقيقتين من الساعة ٣ عصرًا UTC، يعني ٥ مساءً بتوقيت القاهرة. */
        const fired = new Date(event.scheduledTime || Date.now());
        if (fired.getUTCHours() === 15 && fired.getUTCMinutes() < 2) ctx.waitUntil(termTick(env));
        ctx.waitUntil(pushTick(env));
    },
    async fetch(request, env, ctx) {
        if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors() });
        if (request.method !== 'POST' && request.method !== 'GET') return json({ error: 'method not allowed' }, 405);

        const url = new URL(request.url);
        try {
            if (url.pathname === '/upload' && request.method === 'POST') return await handleUpload(request, env);
            if (url.pathname === '/upload-ticket' && request.method === 'POST') return await handleUploadTicket(request, env);
            if (url.pathname === '/upload-commit' && request.method === 'POST') return await handleUploadCommit(request, env);
            if (url.pathname === '/upload-raw' && request.method === 'POST') return await handleUploadRaw(request, env, url);
            if (url.pathname === '/delete' && request.method === 'POST') return await handleDelete(request, env);
            if (url.pathname === '/file-url' && request.method === 'GET') return await handleFileUrl(request, env, url);
            if (url.pathname === '/file' && request.method === 'GET') return await handleFileDownload(request, env, url, ctx);
            if (url.pathname === '/files-list' && request.method === 'GET') return await handleFilesList(request, url, env);
            if (url.pathname === '/file-view' && request.method === 'GET') return await handleFileView(request, env, url);
            if (url.pathname === '/news-image-upload' && request.method === 'POST') return await handleNewsImageUpload(request, env);
            if (url.pathname === '/activity-image-upload' && request.method === 'POST') return await handleActivityImageUpload(request, env);
            if (url.pathname === '/activity-image' && request.method === 'GET') return await handleActivityImage(request, url, env);
            if (url.pathname === '/news-image-delete' && request.method === 'POST') return await handleNewsImageDelete(request, env);
            if (url.pathname === '/news-image' && request.method === 'GET') return await handleNewsImage(request, url, env);
            if (url.pathname === '/sugg-image-upload' && request.method === 'POST') return await handleSuggImageUpload(request, env);
            if (url.pathname === '/sugg-image' && request.method === 'GET') return await handleSuggImage(request, env);
            if (url.pathname === '/push-tick' && request.method === 'POST') {
                const b = await request.json().catch(() => ({}));
                if (!env.PUSH_SECRET || b.secret !== env.PUSH_SECRET) return json({ error: 'forbidden' }, 403);
                try { return json(b.term ? await termTick(env) : b.digest ? await digestTick(env) : await pushTick(env), 200); }
                catch (e) { await logError(env, request, e, 500, '/push-tick'); return json({ error: 'خطأ داخلي.' }, 500); }
            }
            if (url.pathname === '/feedback') return await handleFeedback(request, env);
            if (url.pathname === '/study') return await handleStudy(request, env);
            if (url.pathname === '/deck-ai') return await handleDeckAi(request, env, url);
            if (url.pathname === '/content/refresh' && request.method === 'POST') return await refreshContent(request, env);
            if (url.pathname.startsWith('/content/') && request.method === 'GET') {
                return await serveContent(env, url.pathname.slice('/content/'.length).replace(/\.json$/, ''));
            }
            if (url.pathname === '/auth/login') return await handleLogin(request, env, ctx);
            if (url.pathname === '/auth/signup') return await handleSignup(request, env, url);
            if (url.pathname === '/auth/password') return await handleSetPassword(request, env);
            if (url.pathname === '/auth/recover') return await handleRecover(request, env);
            if (url.pathname === '/auth/resend') return await handleResend(request, env);
            if (url.pathname === '/auth/verify/send') return await handleVerifySend(request, env);
            if (url.pathname === '/auth/verify/mark') return await handleVerifyMark(request, env);
            if (url.pathname === '/hooks/send-email') return await handleEmailHook(request, env, ctx);
            if (url.pathname === '/auth/refresh') return await handleRefresh(request, env);
            if (url.pathname === '/' || url.pathname === '') return await handleAgent(request, env, ctx);
        } catch (e) {
            await logError(env, request, e, 500);
            return json({ error: 'حصل خطأ، حاول تاني.' }, 500);
        }
        return json({ error: 'not found' }, 404);
    },
};
