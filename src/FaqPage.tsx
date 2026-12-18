import React from 'react';
import { t, useLang } from './i18n';
import { Icon } from './Icon';
import { pickLang } from './labels';
import { Crumb } from './ui';
import { Link } from '@app/router';
import { FAQ_AR, FAQ_UI_AR } from './ar3';
import { useSite, faqView } from './siteStore';
/* ---------- FAQ / Contact / Report ---------- */

const FAQS = [
    { q: 'What is AZU Science?', a: 'An independent student platform that gives Al-Azhar science students what they need in one place: courses and study files, tools such as the Academic Calculator, the Scientific Software Hub, plus opportunities and news.' },
    { q: 'Is the platform affiliated with the university or the faculty?', a: 'No. AZU Science is an independent student initiative founded by a student of the faculty. It is not an official website of Al-Azhar University or of the Faculty of Science.' },
    { q: 'Are the Academic Calculator results official?', a: 'No, results are indicative only. The calculator follows the model approved in the credit-hour bylaws, and the details of your faculty or program bylaws may differ. The official grade comes only from the faculty\'s student affairs office.' },
    { q: 'Why do course files say Coming soon?', a: 'The platform is still at its start. We are collecting past exams, lectures, instructors\' slides and faculty books for each course, and they will be added step by step.' },
    { q: 'Why might my department\'s courses differ from what is on the platform?', a: 'The current course data comes from the Faculty of Science (Boys, Cairo) bylaws, which most departments share with the other faculties. If you find a difference in your department, send it from the Report a problem page and we will review it.' },
    { q: 'How can I help improve the platform?', a: 'Any files, exams or notes you have for any course matter a lot to us. Send them through the Contact us page.' },
    { q: 'Is the site free? Are there limits per student?', a: 'The site is completely free with no subscriptions or plans, and there is no limit on any student\'s usage. But if the smart assistant reaches the shared limit of the free service, it will show as temporarily unavailable, so try again a little later.' },
    { q: 'How do I create an account? The code did not arrive.', a: 'From the sign-in page, create an account with your email. An 8-digit code will be sent to your email, and you type it on the page. If it does not arrive within a minute, check your Spam or Junk folder. If you registered but did not confirm your email and later try to sign in, the site will open the code box again.' },
    { q: 'Where is my data stored? Who can see it?', a: 'The study planner is stored on your device only. Lecture and exam schedules are posted by moderators and shown to everyone. Account data is saved in the platform database with permission protection, and no student can see another student\'s data.' },
    { q: 'What is the study race? Do I have to join?', a: 'It is completely optional. The study planner works fully without joining. If you join, you pick a nickname, and only the timer time you ran is recorded. These numbers are timer minutes, not proof that you actually studied. If you want to leave and have your data deleted, contact us from the Contact us page.' },
    { q: 'How do I use the Scientific Dictionary?', a: 'Open the dictionary from the tools, choose the field and search in Arabic or English. We wrote the definitions as a student draft and they still need review by specialists, so if you find a mistake, send it from the Report a problem page.' },
    { q: 'How do I report a mistake or suggest something?', a: 'From the Report a problem or Contact us page, or by email at darsh.nassar.cr7@gmail.com or WhatsApp https://wa.me/201225728551' },
    { q: 'Who runs the platform?', a: 'A student of Al-Azhar science, and you can learn more on the About page.' },
];

export function FaqPage() {
    const lang = useLang();
    const [open, setOpen] = React.useState<number | null>(0);
    /* Each panel row carries its language. Before a language is seeded the built-in
       list shows; once it is seeded the panel is the only source, so an emptied
       language stays empty instead of coming back from the code. */
    const faqV = faqView(useSite(), lang === 'ar' ? FAQ_AR : FAQS, lang);
    const faqs = faqV.items;
    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: t('crumb.home'), to: '/' }, { label: t('nav.faq') }]} />
        <div className="azu-kicker">{pickLang('FAQ', FAQ_UI_AR.kicker)}</div>
        <h1 className="azu-title">{pickLang('Frequently asked questions', FAQ_UI_AR.title)}</h1>
        <div className="azu-faq-list" style={{ marginBottom: 20 }}>
            <h3 className="azu-subtitle">{pickLang('New student guide in 4 steps', FAQ_UI_AR.guide)}</h3>
            {lang === 'ar'
                ? <ol className="azu-faq-a" style={{ paddingInlineStart: 22 }}>
                    <li>اختار كليتك وقسمك من صفحة <Link to="/academic">المقررات</Link> وشوف المقررات والملفات المتاحة.</li>
                    <li>نظّم وقتك في <Link to="/tools/planner">مخطط الدراسة</Link> (بيشتغل من غير حساب)، وتابع جداول المحاضرات والامتحانات اللي بينزلها المشرفون في <Link to="/tools/schedule">جدولي</Link>.</li>
                    <li>دوّر على أي مصطلح في <Link to="/tools/dictionary">القاموس العلمي</Link>، وجرّب <Link to="/tools/periodic">الجدول الدوري</Link> و<Link to="/tools/models">المجسمات ثلاثية الأبعاد</Link>.</li>
                    <li>اعمل حساب من صفحة تسجيل الدخول لو عايز تحفظ بياناتك، واسأل المساعد لو محتاج إرشاد.</li>
                </ol>
                : <ol className="azu-faq-a" style={{ paddingInlineStart: 22 }}>
                    <li>Choose your faculty and department from the <Link to="/academic">Courses</Link> page and see the available courses and files.</li>
                    <li>Organize your time in the <Link to="/tools/planner">Study Planner</Link> (works without an account), and check the lecture and exam schedules posted by moderators in <Link to="/tools/schedule">My Schedule</Link>.</li>
                    <li>Look up any term in the <Link to="/tools/dictionary">Scientific Dictionary</Link>, and try the <Link to="/tools/periodic">Periodic Table</Link> and the <Link to="/tools/models">3D Models</Link>.</li>
                    <li>Create an account from the sign-in page if you want to save your data, and ask the assistant if you need guidance.</li>
                </ol>}
        </div>
        {faqV.state === 'empty' && <div className="azu-empty"><Icon name="spark" size={26} /><p>{pickLang('No questions have been published yet.', 'مفيش أسئلة منشورة لسه.')}</p></div>}
        {faqV.state === 'error' && <div className="azu-empty"><Icon name="spark" size={26} /><p>{pickLang('The questions could not be loaded right now. Reload the page to try again.', 'مش قادرين نجيب الأسئلة دلوقتي. أعد تحميل الصفحة وجرب تاني.')}</p></div>}
        <div className="azu-faq-list">
            {faqs.map((f, i) => <div key={i} className={`azu-faq${open === i ? ' is-open' : ''}`}>
                <button type="button" className="azu-faq-q" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}>
                    <span>{f.q}</span>
                    <Icon name="down" size={16} />
                </button>
                {open === i && <p className="azu-faq-a">{f.a.split(/(https?:\/\/\S+)/).map((part, k) => /^https?:\/\//.test(part) ? <a key={k} href={part} target="_blank" rel="noreferrer" dir="ltr">{part.replace('https://', '')}</a> : part)}</p>}
            </div>)}
        </div>
    </section>;
}
