// Static entry pages for search engines. One real HTML file per route, with its own
// title, description, canonical URL and readable text. In a browser the app starts on
// the matching hash route (no redirect). Content comes from the same data the app uses.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { build } from 'esbuild';
import { pathToFileURL } from 'node:url';

const BASE = 'https://darshayoya-darsh.github.io/website';
const out = (f) => `dist/${f}`;
await build({ entryPoints: ['../src/data.ts', '../src/research.ts'], bundle: true, format: 'esm', outdir: '/tmp/seo-data', platform: 'node', logLevel: 'error' });
const D = await import(pathToFileURL('/tmp/seo-data/data.js').href);
const R = await import(pathToFileURL('/tmp/seo-data/research.js').href);
const { DEPARTMENTS, FACULTIES, SOFTWARE, SOFTWARE_DISCIPLINES } = D;
const { RESEARCH_DISCIPLINES } = R;
await build({ entryPoints: ['../src/scholarships.ts'], bundle: true, format: 'esm', outdir: '/tmp/seo-data', platform: 'node', logLevel: 'error' });
const SC = await import(pathToFileURL('/tmp/seo-data/scholarships.js').href);

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const clip = (s, n) => { s = String(s).replace(/\s+/g, ' ').trim(); return s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…'; };

const pages = []; // { route, title, desc, h1, paras[], lists[{h, items:[{t, href?}]}] }
const add = (p) => pages.push(p);

add({ route: 'academic', title: 'المقررات الأكاديمية', h1: 'المقررات الأكاديمية', desc: 'تصفح كليات العلوم بجامعة الأزهر وأقسامها وسنواتها الدراسية على AZU Science.',
  paras: ['اختر الكلية ثم القسم لتشوف السنوات والتخصصات والمواد.'],
  lists: [{ h: 'الكليات', items: FACULTIES.map(f => ({ t: `${f.ar} - ${f.city}`, href: `academic/${f.id}` })) }] });

const deptsFor = (fid) => DEPARTMENTS.filter(d => !d.onlyFaculties || d.onlyFaculties.includes(fid));
for (const f of FACULTIES) {
  const ds = deptsFor(f.id);
  add({ route: `academic/${f.id}`, title: `كلية ${f.ar} ${f.city} - الأقسام`, h1: `${f.ar} - ${f.city}`, desc: clip(`أقسام ${f.ar} ${f.city} بجامعة الأزهر: ${ds.map(d => d.ar).join('، ')}.`, 160),
    paras: ['المنصة مبادرة طلابية مستقلة وليست موقعًا رسميًا للجامعة أو الكلية.'],
    lists: [{ h: 'الأقسام', items: ds.map(d => ({ t: d.ar, href: `academic/${f.id}/basic/${d.id}` })) }] });
  for (const d of ds) {
    const specs = [...new Set([2, 3, 4].flatMap(y => d.years[y] || []))];
    const paras = [];
    if (d.intro) paras.push(d.intro);
    if (d.provisional) paras.push('بيانات هذا القسم مؤقتة وتحتاج مراجعة.');
    paras.push('البيانات مأخوذة من لوائح الكلية المتاحة وقد تختلف تفاصيل لائحتك، فراجع الشئون الأكاديمية بالكلية.');
    add({ route: `academic/${f.id}/basic/${d.id}`, title: `قسم ${d.ar} - ${f.ar} ${f.city}`, h1: `قسم ${d.ar}`, desc: clip(d.intro || `قسم ${d.ar} (${d.en}) في ${f.ar} ${f.city} بجامعة الأزهر: السنوات والتخصصات والمواد.`, 160),
      paras, lists: specs.length ? [{ h: 'التخصصات', items: specs.map(t => ({ t })) }] : [] });
  }
}

const tools = [
  ['tools', 'الأدوات', 'أدوات طلابية على AZU Science: حاسبة GPA، الجداول، المعمل، القاموس العلمي، الجدول الدوري، النماذج ثلاثية الأبعاد، ومخطط المذاكرة.', 'مجموعة أدوات مجانية لطلاب العلوم.'],
  ['tools/calculator', 'حاسبة GPA والتقدير', 'حاسبة المعدل التراكمي GPA والتقدير بنظام الساعات المعتمدة. النتائج استرشادية وليست رسمية.', 'النتائج استرشادية وليست بديلًا عن النتائج الرسمية.'],
  ['tools/schedule', 'الجداول الدراسية', 'جداول المحاضرات والامتحانات لطلاب العلوم، ينزلها المشرفون على المنصة.', 'جداول المحاضرات والامتحانات التي ينشرها مشرفو المنصة.'],
  ['tools/lab', 'المعمل', 'أدوات ومراجع للمعمل لطلاب أقسام العلوم.', 'أدوات ومراجع معملية مقسمة حسب القسم.'],
  ['tools/dictionary', 'القاموس العلمي', 'قاموس علمي عربي إنجليزي لمصطلحات الفيزياء والكيمياء والفلك والنبات والميكرو والرياضيات والحاسبات والجيولوجيا والحيوان. التعريفات مسودة طلابية تحتاج مراجعة متخصصين.', 'قاموس عربي إنجليزي في تسعة علوم. التعريفات مسودة طلابية ولم يراجعها متخصصون بعد.'],
  ['tools/periodic', 'الجدول الدوري', 'الجدول الدوري التفاعلي للعناصر الـ118 بخصائصها من قاعدة بيانات PubChem التابعة لـNIH. الأسماء العربية لم يراجعها متخصص بعد.', 'العناصر الـ118 بخصائصها من PubChem. الأسماء العربية غير مراجعة.'],
  ['tools/models', 'النماذج ثلاثية الأبعاد', 'مستكشف نماذج ثلاثية الأبعاد: جزيئات حيوية من RCSB PDB ومركبات فضاء من موارد NASA ثلاثية الأبعاد.', 'جزيئات من RCSB PDB ومركبات فضاء من NASA، تدور وتكبر من المتصفح.'],
  ['tools/deck', 'منشئ العرض التقديمي', 'توليد ملف PowerPoint جاهز من عناوينك ونقطك: قوالب وألوان وخطوط متناسقة، وكله بيتولد في المتصفح من غير رفع ولا سيرفر.', 'الملف بيتولد على جهازك. مفيش أنيميشن جوه الشرائح، والمحتوى بيتقسم على شرائح أكتر بدلًا منه.'],
  ['tools/planner', 'مخطط المذاكرة', 'مخطط مذاكرة مجاني بمؤقت وجدول أسبوعي يعمل على جهازك بدون حساب، مع سباق مذاكرة اختياري.', 'يعمل على جهازك بدون حساب. سباق المذاكرة اختياري.'],
  ['tools/software', 'مكتبة البرامج العلمية', 'مكتبة البرامج العلمية المستخدمة في دراسة العلوم، مع الاستخدامات والمتطلبات وروابط المواقع الرسمية.', 'برامج علمية مع الاستخدامات والمتطلبات والروابط الرسمية.'],
  ['research', 'البحث العلمي', 'مركز البحث العلمي: أكاديمية بحثية ومصادر وأدوات ودوريات حسب التخصص.', 'أكاديمية بحثية ومصادر وأدوات ودوريات.'],
  ['research/academy', 'أكاديمية البحث العلمي', 'إرشادات تعلم البحث العلمي لطلاب العلوم.', 'مواد تعليمية لتعلم أساسيات البحث العلمي.'],
  ['research/resources', 'مكتبة مصادر البحث', 'مصادر بحثية: قواعد بيانات ومستودعات وكتب ودوريات مفتوحة.', 'قواعد بيانات ومستودعات ودوريات.'],
  ['research/tools', 'أدوات البحث العلمي', 'أدوات تساعد في الكتابة البحثية وإدارة المراجع وتحليل البيانات.', 'أدوات للبحث والكتابة والمراجع.'],
  ['research/journals', 'الدوريات العلمية', 'دليل للدوريات العلمية.', 'دليل للدوريات العلمية.'],
  ['faq', 'الأسئلة الشائعة ودليل الطالب الجديد', 'أسئلة شائعة عن AZU Science: المجانية، إنشاء الحساب، مكان تخزين البيانات، سباق المذاكرة، القاموس، ودليل الطالب الجديد.', 'أسئلة وأجوبة ودليل للطالب الجديد.'],
  ['contact', 'تواصل معنا', 'تواصل مع فريق AZU Science لإرسال ملاحظة أو ملفات أو طلب.', 'تواصل مع مسؤول المنصة.'],
];
for (const [route, h1, desc, p] of tools) add({ route, title: h1, h1, desc, paras: [p], lists: [] });
pages.find(p => p.route === 'tools/software').lists.push({ h: 'البرامج', items: SOFTWARE.map(s => ({ t: s.name, href: `tools/software/${s.id}` })) });
for (const s of SOFTWARE) add({ route: `tools/software/${s.id}`, title: `${s.name} - برنامج علمي`, h1: s.name, desc: clip(s.about, 160),
  paras: [s.about, `المتطلبات: ${s.requirements}`, `الموقع الرسمي: ${s.siteLabel} (${s.site})`], lists: [{ h: 'الاستخدامات', items: s.uses.map(t => ({ t })) }] });
pages.find(p => p.route === 'research').lists.push({ h: 'التخصصات', items: RESEARCH_DISCIPLINES.map(d => ({ t: d.ar, href: `research/discipline/${d.id}` })) });
for (const d of RESEARCH_DISCIPLINES) add({ route: `research/discipline/${d.id}`, title: `مصادر بحث ${d.ar}`, h1: `البحث العلمي: ${d.ar}`, desc: d.blurb, paras: [d.blurb], lists: [] });
add({ route: 'scholarships', title: 'المنح الدراسية بالخارج', h1: 'المنح الدراسية بالخارج', desc: 'منح ماجستير ودكتوراه بالخارج لخريجي كلية العلوم، مأخوذة من الصفحات الرسمية للمنح.', paras: ['منح ممولة بالكامل أو جزئيا لخريجي العلوم: فيزياء، رياضيات، كيمياء، فلك وأرصاد، جيولوجيا، علم حيوان، نبات وميكروبيولوجي.'], lists: [{ h: 'التخصصات', items: SC.SCH_SECTIONS.map(d => ({ t: d.ar, href: `scholarships/${d.id}` })) }] });
for (const d of SC.SCH_SECTIONS) add({ route: `scholarships/${d.id}`, title: `منح ${d.ar} بالخارج`, h1: `منح ${d.ar}`, desc: d.blurb, paras: [d.blurb], lists: [{ h: 'المنح', items: SC.SCHOLARSHIPS.filter(x => x.fields === 'all' || x.fields.includes(d.id)).map(x => ({ t: `${x.ar} (${x.country})` })) }] });

const tpl = readFileSync('dist/index.html', 'utf8');
const stripRedirect = (h) => h.replace(/<script>\(function\(\)\{var p=location\.pathname[\s\S]*?<\/script>/, '');
const nav = [['', 'الرئيسية'], ['academic', 'المقررات'], ['tools', 'الأدوات'], ['research', 'البحث العلمي'], ['faq', 'الأسئلة الشائعة']];
const SEO_INTERNAL = process.env.AZU_SEO_INTERNAL === '1'; // no-guests: internal pages are not published as static HTML
const urls = [`${BASE}/`];
for (const p of pages) {
  /* الموقع كله خلف تسجيل دخول، فالصفحات الثابتة دي مش بتنشر (no-guests). البوابة
     هنا بتوفّر بناء ٦٧ صفحة كل بناء، وبتمنع إن الـsitemap يعلن صفحات مش موجودة. */
  if (!SEO_INTERNAL) continue;
  const url = `${BASE}/${p.route}/`;
  urls.push(url);
  const body = `<main data-seo dir="rtl" lang="ar" style="font-family:Almarai,sans-serif;max-width:760px;margin:0 auto;padding:24px"><nav>${nav.map(([r, t]) => `<a href="/website/${r ? r + '/' : ''}">${t}</a>`).join(' | ')}</nav><h1>${esc(p.h1)}</h1>${p.paras.map(x => `<p>${esc(x)}</p>`).join('')}${p.lists.map(l => `<h2>${esc(l.h)}</h2><ul>${l.items.map(i => `<li>${i.href ? `<a href="/website/${i.href}/">${esc(i.t)}</a>` : esc(i.t)}</li>`).join('')}</ul>`).join('')}</main>`;
  let h = stripRedirect(tpl);
  h = h.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(p.title)} | AZU Science</title>`)
    .replace(/<meta name="description"[^>]*>/, `<meta name="description" content="${esc(clip(p.desc, 160))}" />`)
    .replace(/<link rel="canonical"[^>]*>/, `<link rel="canonical" href="${url}" />`)
    .replace(/<meta property="og:url"[^>]*>/, `<meta property="og:url" content="${url}" />`)
    .replace(/<meta property="og:title"[^>]*>/, `<meta property="og:title" content="${esc(p.title)} | AZU Science" />`)
    .replace(/<meta property="og:description"[^>]*>/, `<meta property="og:description" content="${esc(clip(p.desc, 160))}" />`)
    .replace(/<meta name="twitter:title"[^>]*>/, `<meta name="twitter:title" content="${esc(p.title)} | AZU Science" />`)
    .replace('<head>', `<head><script>document.documentElement.classList.add('js');setTimeout(function(){document.documentElement.classList.remove('js')},8000);if(!location.hash)history.replaceState(null,'',location.pathname+'#/${p.route}');</script><style>html.js #root>main[data-seo]{visibility:hidden}</style>`)
    .replace('<div id="root"></div>', `<div id="root">${body}</div>`);
  mkdirSync(out(p.route), { recursive: true });
  writeFileSync(out(`${p.route}/index.html`), h);
}
const today = new Date().toISOString().slice(0, 10);
writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u, i) => `  <url><loc>${u}</loc><lastmod>${today}</lastmod><priority>${i === 0 ? '1.0' : '0.6'}</priority></url>`).join('\n')}\n</urlset>\n`);
console.log(SEO_INTERNAL
  ? `seo pages: ${pages.length} sitemap urls: ${urls.length}`
  : `seo pages: none (AZU_SEO_INTERNAL is off — the site is sign-in only) sitemap urls: ${urls.length}`);
