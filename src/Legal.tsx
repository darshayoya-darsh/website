import React from 'react';
import { Link } from '@app/router';
import { pickLang } from './labels';
import { readLang } from './i18n';

/* صفحتان قانونيتان: الخصوصية والشروط. المحتوى مبني على اللي المنصة بتخزنه فعلًا:
   بيانات الحساب في profiles، النشاط الدراسي، الإشعارات، تقييم المساعد، وسجلات الأخطاء. */

type Block = { h: string; ps: string[] };

function LegalPage({ title, kicker, updated, blocks }: { title: string; kicker: string; updated: string; blocks: Block[] }) {
    return <section className="azu-section azu-flow azu-legal" dir="auto">
        <div className="azu-kicker">{kicker}</div>
        <h1 className="azu-title">{title}</h1>
        <p className="azu-legal-updated">{updated}</p>
        {blocks.map((b) => <div key={b.h} className="azu-legal-block">
            <h2 className="azu-legal-h">{b.h}</h2>
            {b.ps.map((p, i) => <p key={i} className="azu-legal-p">{p}</p>)}
        </div>)}
        <p className="azu-legal-p"><Link to="/contact">{pickLang('Something unclear? Contact us', 'في حاجة مش واضحة؟ كلّمنا')}</Link></p>
    </section>;
}

const UPDATED = pickLang('Last updated: 11 December 2026', 'آخر تحديث: ١١ ديسمبر ٢٠٢٦');

const EN = readLang() === 'en';
const PRIVACY: Block[] = EN ? [
    {
        h: 'Who we are',
        ps: ['AZU Science is an independent student platform for the science faculties of Al-Azhar University. It is not the official site of the university or of any faculty. This page says exactly what we collect, why, and who can see it.'],
    },
    {
        h: 'What we store',
        ps: [
            'Account: your email, name, faculty, department, year and track if you pick one, your profile picture if you upload one, your interface language, and the date you created the account. Your password is stored encrypted by our database provider and nobody on the team can read it.',
            'Your activity: course "done" marks, your personal timetable, study board minutes if you use it, and anything you publish (comments, experiences, suggestions, contact and report messages).',
            'Notifications: if you switch them on we keep a technical address from your browser so we can send a notification to your device, and we delete it as soon as you switch them off.',
            'The assistant: your question goes to an AI model provider to produce the answer. If you rate or report a reply, the question and the reply are sent without your name or account.',
            'Technical logs: error messages (the error text and the page) and counters that stop repeated requests. They do not contain your messages.',
        ],
    },
    {
        h: 'Who sees what',
        ps: [
            'Your name and picture are visible to signed-in students where you take part (study board, comments, experiences).',
            'Your faculty, department and year are used to show you the right content, and moderators see them to organise it.',
            'A moderator sees the files and requests for their own faculty. Only the super admin sees moderator permissions and the change log.',
            'Nobody sees your password, not us and not moderators.',
        ],
    },
    {
        h: 'Where your data goes',
        ps: ['The database and accounts are hosted on Supabase, files are stored on Backblaze, file access and notifications pass through Cloudflare, the site itself is hosted on GitHub Pages, and fonts load from Google Fonts. Assistant questions pass through the AI model provider to build the reply.'],
    },
    {
        h: 'How long we keep it',
        ps: ['Your account data stays while the account exists. Backups run weekly, are encrypted, and are kept in a private repository, so a deleted item may still exist in an older backup for a while.'],
    },
    {
        h: 'Deleting your account',
        ps: ['Send a request from the Contact page or from your registered email. We delete your account and personal data, and we delete what you published if you ask us to.'],
    },
    {
        h: 'Your rights',
        ps: ['You can ask for a copy of your data, a correction, or deletion at any time through the same channel.'],
    },
    {
        h: 'Security',
        ps: ['We use an encrypted connection, row-level permissions in the database, and a log for every admin change.'],
    },
] : [
    {
        h: 'إحنا مين',
        ps: ['AZU Science منصة طلابية مستقلة لكليات العلوم بجامعة الأزهر، ومش الموقع الرسمي للجامعة ولا لأي كلية. الصفحة دي بتقول بالظبط إيه اللي بناخده منك، وليه، ومين بيشوفه.'],
    },
    {
        h: 'إيه اللي بنخزنه',
        ps: [
            'الحساب: بريدك الإلكتروني، واسمك، وكليتك وقسمك وسنتك والشعبة لو اخترتها، وصورة حسابك لو رفعتها، ولغة الواجهة، وتاريخ إنشاء الحساب. كلمة السر بتتخزن مشفّرة عند مزوّد قاعدة البيانات، ومحدش في الفريق يقدر يقراها.',
            'نشاطك: علامات «تم» على المقررات، وجدولك الشخصي، ودقايق لوحة المذاكرة لو استخدمتها، وأي حاجة بتنشرها (تعليقات، تجارب، اقتراحات، رسايل تواصل وإبلاغ).',
            'الإشعارات: لو فعّلتها بنحفظ عنوان فني من المتصفح يخلينا نبعت إشعار لجهازك، وبنمسحه أول ما توقفها.',
            'المساعد الذكي: سؤالك بيتبعت لمزوّد نموذج ذكاء اصطناعي عشان يكوّن الرد. ولو قيّمت رد أو بلّغت عنه، السؤال والرد بيتبعتوا من غير اسمك ولا حسابك.',
            'سجلات تقنية: رسايل الخطأ (نص الخطأ والصفحة) وعدّادات بتمنع تكرار الطلبات. مش فيها رسايلك.',
        ],
    },
    {
        h: 'مين بيشوف إيه',
        ps: [
            'اسمك وصورتك بيظهروا للطلاب المسجلين في الأماكن اللي بتشارك فيها (لوحة المذاكرة، التعليقات، التجارب).',
            'كليتك وقسمك وسنتك بتستخدمها المنصة تعرض لك المحتوى الصح، وبيشوفها المشرفون عشان ينظموه.',
            'المشرف بيشوف ملفات وطلبات كليته بس. والمدير العام بس بيشوف صلاحيات المشرفين وسجل التغييرات.',
            'كلمة السر محدش بيشوفها، لا إحنا ولا المشرفون.',
        ],
    },
    {
        h: 'بياناتك بتروح فين',
        ps: ['قاعدة البيانات والحسابات مستضافة على Supabase، والملفات على Backblaze، والوصول للملفات والإشعارات بيمر عبر Cloudflare، والموقع نفسه على GitHub Pages، والخطوط بتتحمّل من Google Fonts. وأسئلة المساعد بتمر عند مزوّد نموذج الذكاء الاصطناعي عشان يكوّن الرد.'],
    },
    {
        h: 'مدة الاحتفاظ',
        ps: ['بيانات حسابك بتفضل طول ما الحساب موجود. النسخ الاحتياطية أسبوعية ومشفّرة وبتتحفظ في مستودع خاص، فأي حاجة اتمسحت ممكن تفضل موجودة في نسخة قديمة لفترة.'],
    },
    {
        h: 'حذف حسابك',
        ps: ['ابعت طلب من صفحة «تواصل معنا» أو من بريدك المسجل. بنمسح حسابك وبياناتك الشخصية، وبنمسح اللي نشرته لو طلبت.'],
    },
    {
        h: 'حقوقك',
        ps: ['تقدر تطلب نسخة من بياناتك أو تصحيحها أو مسحها في أي وقت من نفس القناة.'],
    },
    {
        h: 'الأمان',
        ps: ['بنستخدم اتصال مشفّر، وصلاحيات على مستوى الصفوف في قاعدة البيانات، وسجل لكل تغيير إداري.'],
    },
];

const TERMS: Block[] = EN ? [
    {
        h: 'The platform',
        ps: ['AZU Science is an independent student initiative for the science faculties of Al-Azhar University. It is not the official site of the university or any faculty, and it does not issue official documents or results.'],
    },
    {
        h: 'Your account',
        ps: ['One account per student, with your real details (name, faculty, department, year) so the content reaches you correctly. Do not share your account, and you are responsible for anything done from it.'],
    },
    {
        h: 'What is allowed',
        ps: ['Using the platform for your study, downloading the files for your courses, asking questions and taking part in the community respectfully.'],
    },
    {
        h: 'What is not allowed',
        ps: ['Insulting anyone, publishing offensive or unlawful content, uploading files you have no right to publish, trying to reach another person\'s data, or any automated use that loads the platform.'],
    },
    {
        h: 'Ownership',
        ps: ['Course files belong to their owners and to the faculties they come from, and the platform claims no ownership of them. What you write stays yours, and you let us show it on the platform to students.'],
    },
    {
        h: 'Moderation',
        ps: ['Moderators review content, can remove anything that breaks these terms, and can stop an account that does.'],
    },
    {
        h: 'Accuracy',
        ps: ['Bylaw data, files and tools are indicative, and the official reference is always the faculty administration. The grade calculator and the dictionary are not a substitute for official results.'],
    },
    {
        h: 'Changes',
        ps: ['We update these terms when we need to, and this page says when a change matters.'],
    },
    {
        h: 'Contact',
        ps: ['Any question or objection goes through the Contact page.'],
    },
] : [
    {
        h: 'المنصة',
        ps: ['AZU Science مبادرة طلابية مستقلة لكليات العلوم بجامعة الأزهر، ومش الموقع الرسمي للجامعة ولا لأي كلية، ومش بتصدر أوراقًا رسمية ولا نتائج.'],
    },
    {
        h: 'حسابك',
        ps: ['حساب واحد لكل طالب، وببياناتك الحقيقية (الاسم والكلية والقسم والسنة) عشان المحتوى يوصلك صح. ممنوع تشارك حسابك مع حد تاني، وإنت مسؤول عن أي حاجة بتتعمل من حسابك.'],
    },
    {
        h: 'اللي مسموح',
        ps: ['تستخدم المنصة في دراستك، وتنزّل ملفات مقرراتك، وتسأل وتشارك في المجتمع باحترام.'],
    },
    {
        h: 'اللي ممنوع',
        ps: ['الإساءة لأي حد، ونشر محتوى مسيء أو مخالف للقانون، ورفع ملفات مش من حقك تنشرها، ومحاولة الوصول لبيانات حد تاني، وأي استخدام آلي بيضغط على المنصة.'],
    },
    {
        h: 'الملكية',
        ps: ['ملفات المقررات ملك أصحابها والكليات اللي جاية منها، والمنصة مش بتدّعي ملكيتها. اللي بتكتبه إنت بيفضل بتاعك، وبتدينا حق عرضه على المنصة للطلاب.'],
    },
    {
        h: 'الإشراف',
        ps: ['المشرفون بيراجعوا المحتوى، وممكن يشيلوا أي حاجة مخالفة، ويوقفوا حساب بيخالف الشروط.'],
    },
    {
        h: 'دقة المعلومات',
        ps: ['بيانات اللائحة والملفات والأدوات استرشادية، والمرجع الرسمي دايمًا إدارة الكلية. وحاسبة التقدير والقاموس مش بديل عن النتيجة الرسمية.'],
    },
    {
        h: 'التغييرات',
        ps: ['بنحدّث الشروط لما نحتاج، والصفحة دي بتقول لما يحصل تغيير مهم.'],
    },
    {
        h: 'التواصل',
        ps: ['أي سؤال أو اعتراض من صفحة «تواصل معنا».'],
    },
];

export function PrivacyPage() {
    return <LegalPage title={pickLang('Privacy policy', 'سياسة الخصوصية')} kicker={pickLang('LEGAL', 'قانوني')} updated={UPDATED} blocks={PRIVACY} />;
}

export function TermsPage() {
    return <LegalPage title={pickLang('Terms of use', 'شروط الاستخدام')} kicker={pickLang('LEGAL', 'قانوني')} updated={UPDATED} blocks={TERMS} />;
}
