import newsStdf from './photos/news-stdf-call5.webp';
import type { NewsItem } from './news';

/* The news item that still lives in code (bilingual in one object). Phase 2 keeps it here as the
   read-only fallback and as the source the database rows were generated from; once the database is
   the only source, this stays as the dated fallback copy. */
export const STATIC_NEWS: NewsItem[] = [{
    iso: '2026-11-29',
    chip: 'Research funding opportunity',
    date: 'November 29, 2026',
    title: 'Applications open for the fifth call of the STDF Basic Science Research Support programme',
    titleAr: 'فتح باب التقدم للنداء الخامس من برنامج دعم أبحاث العلوم الأساسية (STDF)',
    chipAr: 'فرصة تمويل بحثي',
    dateAr: '٢٩ نوفمبر ٢٠٢٦',
    subtitle: 'فتح باب التقدم للنداء الخامس من برنامج دعم أبحاث العلوم الأساسية (STDF)',
    textAr: 'أعلنت هيئة تمويل العلوم والتكنولوجيا والابتكار (STDF) فتح باب التقدم للنداء الخامس من برنامج دعم أبحاث العلوم الأساسية في الكيمياء والفيزياء والجيولوجيا والرياضيات، بتمويل يصل إلى ٣ ملايين جنيه للمشروع الواحد. آخر موعد للتقدم ٤ يناير ٢٠٢٧ الساعة ٢:٠٠ ظهرًا بتوقيت القاهرة.',
    pointsAr: [
        'الهدف: تشجيع البحث العلمي، وبناء مجموعات بحثية مبتكرة قادرة على مواجهة التحديات، وتطوير القدرات البحثية، وتعزيز تنافسية البحث العلمي في مصر.',
        'المجالات: الكيمياء والفيزياء والجيولوجيا والرياضيات، بأولوية خاصة لأبحاث فيزياء الكم والرياضيات التطبيقية.',
        'الباحث الرئيسي: مصري حاصل على درجة الدكتوراه، منتسب إلى جامعة أو مركز بحوث أو معهد بحثي مصري، وله سجل بحثي متميز.',
        'الفريق البحثي: حامل دكتوراه آخر على الأقل بجانب الباحث الرئيسي، بحد أقصى ٦ أعضاء، بحيث يمثل الباحثون الشباب ٥٠٪ على الأقل من الفريق (طلاب بكالوريوس ودراسات عليا وأعضاء هيئة تدريس شباب).',
        'يجب تحديد أدوار كل عضو ومسؤولياته بوضوح، بما يضمن تكامل التخصصات والخبرات دون تداخل.',
        'التمويل: يصل إلى ٣ ملايين جنيه للمشروع. المدة: من سنتين إلى ثلاث سنوات.',
        'آخر موعد: ٤ يناير ٢٠٢٧، الساعة ٢:٠٠ ظهرًا بتوقيت القاهرة.',
    ],
    sourceAr: 'الشروط والأحكام التفصيلية على موقع الهيئة (بالعربية)',
    text: 'The Science, Technology and Innovation Funding Authority (STDF) opened applications for the fifth call of its Basic Science Research Support program in chemistry, physics, geology and mathematics, with funding of up to EGP 3 million per project. The deadline is January 4, 2027 at 2:00 PM Cairo time.',
    image: newsStdf,
    imageAlt: 'Official STDF announcement (in Arabic): applications open for the Basic Science Research Support program, funding up to EGP 3 million, deadline January 4, 2027',
    points: [
        'Goal: encourage scientific research, build innovative research groups able to face challenges, develop research capacity and strengthen the competitiveness of scientific research in Egypt.',
        'Fields: chemistry, physics, geology and mathematics, with special priority for research in quantum physics and applied mathematics.',
        'Principal investigator: an Egyptian national with a PhD, affiliated with an Egyptian university, research center or research institute, with a distinguished research record.',
        'Research team: at least one more PhD holder besides the principal investigator, up to 6 members, with young researchers making up at least 50% of the team (undergraduate and graduate students and young faculty members).',
        'The roles and responsibilities of team members must be clearly defined, ensuring the disciplines and expertise complement each other without overlap.',
        'Funding: up to EGP 3 million per project. Duration: two to three years.',
        'Deadline: January 4, 2027, 2:00 PM Cairo time.',
    ],
    source: { label: 'Detailed rules and conditions on the STDF website (Arabic)', href: 'https://stdf.eg/web/grants/open' },
}];
