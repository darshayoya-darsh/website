/* نصوص «rm» — بتتحمّل مع شاشتها بس، مش مع أول صفحة. */
import { registerStrings } from './strings';

registerStrings({
    'rm.kicker': { en: 'STUDY ROADMAP', ar: 'خريطة الدراسة' },
    'rm.title': { en: 'Study Roadmap', ar: 'خريطة الدراسة' },
    'rm.lead': { en: "Your year's courses, from the approved internal bylaws, split across the two semesters. You can mark the ones you finished.", ar: 'مقررات سنتك من اللائحة الداخلية المعتمدة، مقسمة على الترمين. وتقدر تعلّم اللي خلصته منها.' },
    'rm.dept': { en: 'Department', ar: 'القسم' },
    'rm.fac': { en: 'Faculty', ar: 'الكلية' },
    'rm.src_note': { en: 'Source: the internal bylaws of the Faculty of Science, the same data shown on the department and course pages. The "done" mark comes from the student, and it is not a grade or a rating. Credit hours and prerequisites are not shown until they are available from the official bylaws.', ar: 'المصدر: اللائحة الداخلية لكلية العلوم، نفس البيانات المعروضة في صفحات الأقسام والمقررات. علامة "تم" من الطالب نفسه، وهي مش تقدير ولا تقييم. الساعات المعتمدة والمتطلبات السابقة مش معروضة لحد ما تتوفر من اللائحة الرسمية.' },
    'rm.need_profile': { en: 'Complete your faculty and department from your account page so we can show your roadmap.', ar: 'كمّل كليتك وقسمك من صفحة حسابك عشان نقدر نعرض خريطتك.' },
    'rm.no_bylaw': { en: 'The bylaws for this year/faculty are not available to us yet, so we do not show courses of our own. If you have the official bylaws, send them and we will add them.', ar: 'لائحة السنة/الكلية دي مش متوفرة عندنا لسه، فمش بنعرض مقررات من عندنا. لو معاك اللائحة الرسمية ابعتها ونضيفها.' },
    'rm.current': { en: 'Your current year', ar: 'سنتك الحالية' },
    'rm.other': { en: 'Another year to preview', ar: 'سنة تانية للمعاينة' },
    'rm.hide_years': { en: 'Hide other years', ar: 'اخفي السنين التانية' },
    'rm.see_years': { en: 'See other years', ar: 'شوف السنين التانية' },
    'rm.progress': { en: 'Your progress this year', ar: 'تقدمك في السنة دي' },
    'rm.mark_note': { en: 'Mark the courses you finished. Progress is saved to your account.', ar: 'علّم على المقررات اللي خلصتها. التقدم بيتحفظ على حسابك.' },
    'rm.your_year': { en: 'Your year', ar: 'سنتك' },
    'rm.courses': { en: '{n} courses', ar: '{n} مقرر' },
    'rm.your_track': { en: 'your track', ar: 'شعبتك' },
    'rm.need_track': { en: 'Your department has more than one track. Set your track from your account page and your roadmap will show only your own courses.', ar: 'قسمك فيه أكتر من شعبة. حدّد شعبته من صفحة حسابك، وخريطة الدراسة هتعرض مقررات شعبته بس.' },
    'rm.done_n': { en: '{n} done', ar: 'خلصت {n}' },
    'rm.of': { en: '{n} of {t} · {p}%', ar: '{n} من {t} · {p}%' },
    'rm.progress_aria': { en: 'Progress {p}%', ar: 'التقدم {p}%' },
    'rm.done_sr': { en: 'Done: {c}', ar: 'تم: {c}' },
    'rm.err_load': { en: 'Could not load progress.', ar: 'مقدرناش نحمّل التقدم.' },
    'rm.err_save': { en: 'Could not save progress.', ar: 'مقدرناش نحفظ التقدم.' },
});
