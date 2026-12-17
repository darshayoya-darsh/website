/* دليل المنصة — أدوات السماء والميكروسكوب وعدّ الخلايا
   النص هنا جنب الكود اللي بيخصه، وبيتجمّع في build/sync-help.mjs وبيترفع لجدول help. */

import { e, type HelpEntry } from '../help/types';

export const SKY_HELP: HelpEntry[] = [
    e('/tools/microscope', ['ميكروسكوب', 'شرائح', 'عدسة', 'microscope', 'slides', 'lens'], {
        title: 'الميكروسكوب الافتراضي',
        what: 'شرائح حقيقية بترخيص حر تتفرج عليها بعدسات مختلفة، وتضغط على أي جزء يطلع اسمه.',
        steps: ['اختار الكورس أو ابحث باسم الشريحة', 'غيّر العدسة (٤×، ١٠×، ٤٠×، ١٠٠× زيت)', 'اضبط البؤرة بإيدك، ودوس على أي جزء يطلع اسمه', 'استخدم «اقفز للشريحة» للتنقل السريع، و«املأ العارض» لعرض الشريحة كاملة'],
        mistakes: ['الضغط على عدسة ما بتوافقش دقة الصورة فبتطلع مش واضحة', 'الخلط بين اسم الشريحة الحالي والاسم القديم', 'نسيان إن التكبير بيعتمد على دقة الصورة نفسها'],
        fix: 'لو صورة مش بتحمّل، جرّب تحديث الصفحة؛ ولو عدسة مش متاحة للشريحة يبقى الصورة أصغر من إنها تستحملها.',
    }, {
        title: 'Virtual microscope',
        what: 'Real freely licensed slides viewed through different objectives, with tap-to-name parts.',
        steps: ['Pick a course or search for the slide', 'Change the objective (4x, 10x, 40x, 100x oil)', 'Focus by hand, and tap any part to read its name', 'Use "jump to slide" to move quickly, and "fill the viewer" to see the whole slide'],
        mistakes: ['Choosing an objective the photo cannot support, which looks blurry', 'Confusing the current name with the former name', 'Forgetting that magnification depends on the photo resolution itself'],
        fix: 'If an image does not load, refresh the page; an unavailable objective means the photo is smaller than that magnification needs.',
    }),
    e('/tools/blood-count', ['عد خلايا الدم', 'شريحة عد', 'نيو باور', 'blood count', 'haemocytometer', 'neubauer'], {
        title: 'عدّ خلايا الدم (شريحة نيو باور)',
        what: 'عدّ خلايا الدم على صورة شريحة عد حقيقية، وحساب التركيز من العدّ والتخفيف.',
        steps: ['اختار بتعدّ إيه: كرات حمراء أو بيضاء أو صفائح', 'عُدّ الخلايا في المربعات المعلّمة بالضغط عليها', 'اكتب معامل التخفيف اللي استخدمته', 'اقرأ النتيجة والخطوات'],
        mistakes: ['عدّ خلية مرتين، أو نسيان خلية على الخط', 'استخدام معامل تخفيف مختلف عن اللي في المعمل', 'الخلط بين وضع كرات الدم الحمراء ووضع الصفائح'],
        fix: 'اضغط على الخلية تاني عشان تشيلها لو عدّيتها بالغلط، وامسح العدّ كله من الزرار لو محتاج تبدأ من الأول.',
    }, {
        title: 'Blood cell counting (Neubauer chamber)',
        what: 'Count blood cells on a real counting-chamber photograph and work out the concentration from the count and the dilution.',
        steps: ['Choose what you are counting: red cells, white cells or platelets', 'Count the cells inside the marked squares by tapping them', 'Enter the dilution factor you used', 'Read the result and the working'],
        mistakes: ['Counting a cell twice, or missing one that sits on a line', 'Using a different dilution from the one used in the lab', 'Confusing red-cell mode with platelet mode'],
        fix: 'Tap a counted cell again to remove it, and clear the whole count with the clear button when you need to start over.',
    }),
    e('/tools/sky', ['تلسكوب', 'السماء', 'النجوم', 'telescope', 'sky', 'stars'], {
        title: 'التلسكوب والسماء',
        what: 'سماء الليلة من مكانك، أجرام السماء وأسماؤها، قياس المسافات الزاوية، وجولات إرشادية.',
        steps: ['اختار مدينتك أو استخدم موقعك', 'اضغط على أي جرم يطلع اسمه وبياناته', 'استخدم «قياس» وتنقر على جسمين تقرأ الزاوية بينهم', 'جرّب وضع الرؤية الليلية في الضلمة'],
        mistakes: ['اختيار مدينة بعيدة فتطلع السماء مختلفة', 'توقّع رؤية الأجرام اللي تحت الأفق', 'قياس زاوية بين جسم ونجم قريب جدًا منه'],
        fix: 'لو قياس مش راضي يشتغل، اتأكد إنك اخترت جسمين مختلفين، ولو الصفحة تقلت في وضع الرؤية الليلية جرّب تقفله.',
    }, {
        title: 'Telescope and the sky',
        what: "Tonight's sky from your place, the objects and their names, angular measurement and guided tours.",
        steps: ['Pick your city or use your location', 'Tap any object to read its name and data', 'Use "measure" and tap two objects to read the angle between them', 'Try night vision in the dark'],
        mistakes: ['Picking a far-away city, which changes the sky', 'Expecting to see objects below the horizon', 'Measuring the angle between two objects that are almost the same point'],
        fix: 'If measuring will not start, make sure you picked two different objects; if the page feels heavy in night vision, switch it off.',
    }),
];
