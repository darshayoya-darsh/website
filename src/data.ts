/* AZU Science — real content from Mustafa's infographics & brochures (25 Nov 2026) */

export type SpecDetail = { desc?: string; req?: string; study?: string[]; careers?: string[] };
export type Track = { name: string; req?: string; desc?: string; careers?: string[] };
export type Term = { title: string; courses: { name: string; note?: string }[] };
export type ListSection = { title: string; items: string[] };
export type Dept = {
    id: string; ar: string; en: string; icon: string; provisional?: boolean;
    onlyFaculties?: string[];
    years: Record<number, string[]>;
    intro?: string;
    specDetails?: Record<string, SpecDetail>;
    terms?: Term[];
    tracks?: Record<number, Track[]>;
    yearGroups?: Record<number, ListSection[]>;
    careers?: ListSection[];
    diplomas?: string[]; lists?: ListSection[];
    compare?: { aTitle: string; aPoints: string[]; bTitle: string; bPoints: string[] };
};

const PM_ASTRO: SpecDetail = {
    desc: 'Astronomy and Meteorology is a separate department from the second year.',
    study: ['Astronomy and astrophysics — celestial mechanics', 'Meteorology and climate — remote sensing — satellites', 'Weather data analysis and numerical modelling — programming and its applications'],
    careers: ['Meteorological authorities and centres — observatories and research centres', 'Remote sensing and satellite image analysis — air and sea navigation', 'Environmental bodies and climate change — universities and research', 'Data analysis and scientific modelling companies — postgraduate study'],
};
const PM_PHYS: SpecDetail = {
    study: ['Quantum mechanics — nuclear and atomic physics', 'Electromagnetism — lasers and optics', 'Materials physics and electronics'],
    careers: ['Laboratories and research centres', 'Electronics and semiconductor companies', 'Power stations and renewable energy', 'Medical and scientific equipment companies', 'Teaching and universities — quality and measurements'],
};
const PM_BIOPHYS: SpecDetail = {
    study: ['Medical imaging and medical radiation', 'Medical physics — molecular biology', 'Biological modelling and simulation'],
    careers: ['Hospitals and radiology and radiotherapy centres', 'Medical equipment companies (MRI — CT — Ultrasound)', 'Research, pharmaceutical and biotechnology centres', 'Artificial intelligence in medical applications', 'Bioinformatics — Nanotechnology — Biotechnology'],
};
const PM_MATH: SpecDetail = {
    study: ['Algebra — mathematical analysis — differential equations', 'Statistics — operations research', 'Mathematical modelling'],
    careers: ['Banks and the financial sector — insurance companies', 'Statistics and data analysis centres', 'Teaching and research', 'Government bodies — artificial intelligence fields'],
};
const PM_MATHCS: SpecDetail = {
    study: ['Programming — data structures and algorithms', 'Databases — artificial intelligence', 'Data analysis — applied mathematics'],
    careers: ['Software development — data analysis', 'Artificial intelligence and machine learning — cybersecurity', 'Web and mobile app development', 'Technology, banking and telecom companies', 'Teaching and research'],
};

const PHYS_MATH_34 = ['الفيزياء الخاصة', 'الفيزياء الحيوية', 'الرياضيات الخاصة', 'الرياضيات البحتة وعلوم الحاسب', 'الفلك الخاص', 'الأرصاد الجوية الخاصة'];
const CHEM_34 = ['الكيمياء الخاصة', 'الكيمياء التطبيقية', 'الكيمياء الحيوية'];
const GEO_SPEC = ['الجيولوجيا الخاصة', 'الجيوفيزياء', 'الجيوكيمياء', 'الجيولوجيا / الكيمياء'];
const BIO_SPECIAL = ['النبات الخاص', 'الميكروبيولوجي الخاص', 'علم الحيوان الخاص', 'علم الحشرات الخاص', 'علوم البحار والأسماك الخاصة'];
const BIO_DOUBLE = ['النبات / الكيمياء', 'الميكروبيولوجي / الكيمياء', 'علم الحيوان / الكيمياء', 'علم الحشرات / الكيمياء', 'علوم البحار والأسماك / الكيمياء'];

export const DEPARTMENTS: Dept[] = [
    {
        id: 'physics-math', ar: 'فيزياء ورياضيات', en: 'Physics & Mathematics', icon: 'sigma',
        years: { 1: ['الفيزياء والرياضيات'], 2: ['الفيزياء والرياضيات', 'الفلك والأرصاد الجوية'], 3: PHYS_MATH_34, 4: PHYS_MATH_34 },
        intro: 'The Physics and Mathematics department at Al-Azhar University in Cairo covers four main specialisations and combines theoretical study with practical work, opening wide prospects in research, industry and community service.',
        specDetails: {
            'الفلك والأرصاد الجوية': PM_ASTRO,
            'الفلك الخاص': PM_ASTRO,
            'الأرصاد الجوية الخاصة': PM_ASTRO,
            'الفيزياء الخاصة': PM_PHYS,
            'الفيزياء الحيوية': PM_BIOPHYS,
            'الرياضيات الخاصة': PM_MATH,
            'رياضيات وحاسب': PM_MATHCS,
            'الرياضيات البحتة وعلوم الحاسب': PM_MATHCS,
        },
        lists: [
            { title: 'Why the Physics and Mathematics department?', items: ['Fewer graduates than the other departments', 'Science and technology is constantly developing'] },
        ],
    },
    {
        id: 'chemistry', ar: 'كيمياء', en: 'Chemistry', icon: 'flask',
        years: { 1: ['الكيمياء'], 2: ['الكيمياء الخاصة والتطبيقية', 'الكيمياء الحيوية'], 3: CHEM_34, 4: CHEM_34 },
        intro: 'Chemistry is the highest department by entry grade because of the very high demand for it.',
        terms: [
            { title: 'الترم الأول', courses: [
                { name: 'كيميا عضوية' },
                { name: 'كيميا عامة وفيزيائية', note: 'A course that runs all year' },
                { name: 'فيزياء عامة' },
                { name: 'نبات وميكروبايولوجي' },
                { name: 'تفاضل وتكامل' },
                { name: 'فقه' },
            ] },
            { title: 'الترم الثاني', courses: [
                { name: 'كيميا عامة وفيزيائية' },
                { name: 'فيزياء موجات وبصريات وديناميكا حرارية' },
                { name: 'ميكانيكا' },
                { name: 'جبر وهندسة فراغية' },
                { name: 'حيوان' },
                { name: 'عقيدة' },
            ] },
        ],
        tracks: {
            2: [
                { name: 'قسم كيميا حيوي', req: 'Takes the top 20 by grade among applicants to the department', desc: 'This is considered the more medical field', careers: ['Hospital laboratories', 'Pharmaceutical companies', 'Medical laboratories'] },
                { name: 'قسم كيميا خاصة وتطبيقية', req: 'Everyone else joins this department', desc: 'This is considered the more industrial field', careers: ['Pharmaceutical companies', 'All kinds of factories', 'Industrial companies'] },
            ],
        },
        careers: [
            { title: 'Pharmaceutical companies', items: ['A chemist specialising across the company\'s departments: QA, QC and R&D, in the same place as the pharmacist'] },
            { title: 'Food companies', items: ['A food chemist specialising across the company\'s departments alongside the vet and agronomists'] },
            { title: 'Oil, gas, iron and steel companies', items: ['A chemist specialising across the company\'s departments in the same place as the engineer'] },
            { title: 'Hospitals', items: ['A chemist specialising in medical analysis, medical quality and infection control alongside doctors and nursing staff'] },
        ],
    },
    {
        id: 'geology', ar: 'جيولوجيا', en: 'Geology', icon: 'rock',
        onlyFaculties: ['boys-cairo', 'boys-assiut'],
        years: { 1: ['الجيولوجيا'], 2: ['الجيولوجي', 'الجيولوجي / كيمياء'], 3: GEO_SPEC, 4: GEO_SPEC },
        intro: 'Geology is the Earth sciences specialisation: it studies everything about the Earth, its mountains, seas and oceans and their history, and looks for the most important natural resources such as oil, minerals, water, rocks and fossils.',
        specDetails: {
            'الجيوفيزياء': { desc: 'It covers exploration for oil, groundwater, mineral ores and buried antiquities, and soil studies for engineering and environmental purposes.' },
            'الجيوكيمياء': { desc: 'It studies the formation and structure of the Earth and the distribution of chemical elements in rocks, minerals, soil and water, and analyses chemical data to understand geological processes and to advise research, industry and the environment.' },
            'الجيولوجيا الخاصة': { desc: 'It focuses on studying geology in depth with supporting studies in physics, chemistry and statistics, preparing the student for advanced geological research and analysis.' },
            'الجيولوجيا / الكيمياء': { desc: 'It studies two specialisations together, geology and chemistry, which opens work in oil, refining and drilling, pharmaceutical companies, iron and steel plants, analysis and laboratories, and specialised diplomas such as biochemistry.' },
        },
        compare: {
            aTitle: 'الجيوكيمياء', bTitle: 'الجيولوجيا / الكيمياء',
            aPoints: ['A section within the Geology department', 'Studies the chemistry of the Earth, soil and geological processes', 'Not a double course and not part of the Chemistry department'],
            bPoints: ['Studies geology courses and chemistry courses together', 'Allows a biochemistry diploma and opening an analysis lab'],
        },
        diplomas: ['دبلومة جيولوجيا البترول', 'دبلومة جيولوجيا التعدين', 'دبلومة جيولوجيا الآثار', 'دبلومة الجيولوجيا التطبيقية', 'دبلومة الجيولوجيا البيئية', 'دبلومة جيولوجيا الشواطئ وحمايتها', 'دبلوم الجيوفيزياء التطبيقية', 'دبلومة نظم المعلومات الجغرافية', 'دبلومة استكشاف وتقييم الخامات', 'دبلوم الزلازل', 'دبلومة الجيوفيزياء', 'دبلومة الاستشعار عن بعد', 'دبلومة جيولوجيا المياه', 'دبلومة جيولوجيا اقتصادية'],
        careers: [
            { title: 'Career opportunities in the Geology department', items: ['Oil, drilling and refining companies', 'Mining and minerals companies', 'Groundwater and hydrology', 'Environment and nature protection', 'Geological mapping', 'Remote sensing and information systems', 'Teaching and research', 'Earthquakes and geophysics', 'Surveying and geological engineering', 'Contracting and construction companies', 'Many other fields in the public and private sectors'] },
            { title: 'What a geologist does', items: ['Discovering natural resources such as oil, minerals and groundwater', 'Carrying out geophysical surveys (magnetic — gravity — seismic)', 'Taking part in engineering projects (tunnels — roads — bridges)', 'Preparing environmental studies and rehabilitating contaminated areas', 'Preparing reports and geological maps and analysing data with software', 'Studying rocks, minerals, fossils and rock layers', 'Studying erosion, deposition, earthquakes, volcanoes and groundwater', 'Analysing geochemical, soil and sedimentary samples', 'Using advanced instruments and lab analyses to examine samples', 'Building geological models to predict what will happen'] },
            { title: 'The engineering geologist', items: ['Combines geological and engineering knowledge to solve engineering and environmental problems', 'Works in civil engineering, site investigation and consultancy', 'Tunnels, roads and bridges — site and soil investigation — dams and water reservoirs — construction projects — engineering consultancy'] },
        ],
    },
    {
        id: 'biology', ar: 'بيولوجي', en: 'Biology', icon: 'leaf',
        years: { 1: ['البيولوجيا'], 2: ['البيولوجي', 'البيولوجي / كيمياء'], 3: [], 4: [] },
        intro: 'Biology means the science of life in all its detail: cells, living organisms, humans, plants, chemistry and more. The Biology department is the second highest in the faculty after Chemistry.',
        terms: [
            { title: 'الترم الأول', courses: [
                { name: 'علم الحيوان', note: 'سيتولوجي — باراسيتولوجي — تصنيف الممالك — هستولوجي' },
                { name: 'علم النبات', note: 'تشريح داخلي ومورفولوجي، والعملي بيطبق المحاضرات' },
                { name: 'كيمياء عامة وفيزيائية', note: 'مادة تقيلة محتاجة مذاكرة، والعملي سهل' },
                { name: 'جيولوجيا', note: 'محتواها سهل لكن مصطلحاتها كتيرة' },
                { name: 'الفقه', note: 'مادة سهلة' },
            ] },
            { title: 'الترم الثاني', courses: [
                { name: 'فيزياء عامة', note: 'أصعب مادة في الترم، والعملي تجارب بتحفظها' },
                { name: 'رياضة', note: 'دكتور رائع وأسئلته سهلة' },
                { name: 'فسيولوجي', note: 'هيماتولوجي — هضمي — دوري — تناسلي — إخراجي، والعملي تحاليل' },
                { name: 'نبات', note: 'مملكة ميكروبية: بكتيريا وفطريات وطحالب وفيروسات وخمائر' },
                { name: 'العقيدة', note: 'مادة سهلة' },
                { name: 'القرآن الكريم', note: 'من أول جزء عم إلى الأحقاف' },
                { name: 'الإنجليزي', note: 'مادة فرعية' },
            ] },
        ],
        tracks: {
            2: [
                { name: 'بيولوجي خاص', desc: 'بتاخد مواد قسم البيولوجي فقط.' },
                { name: 'بيولوجي كيمياء (مزدوج)', req: 'شرط القبول: من جيد مرتفع فأعلى', desc: '50% بيولوجي + 50% كيمياء.' },
            ],
        },
        yearGroups: {
            3: [
                { title: 'أقسام البيولوجي (خاص)', items: BIO_SPECIAL },
                { title: 'أقسام البيولوجي كيمياء (مزدوج)', items: BIO_DOUBLE },
            ],
            4: [
                { title: 'أقسام البيولوجي (خاص)', items: BIO_SPECIAL },
                { title: 'أقسام البيولوجي كيمياء (مزدوج)', items: BIO_DOUBLE },
            ],
        },
        careers: [
            { title: 'القطاع الحكومي', items: ['المعامل المركزية بوزارة الصحة وهيئة الدواء', 'معهد الأمصال واللقاحات (فاكسيرا)', 'مراكز البحوث (الزراعية، البيطرية، المائية)', 'هيئة حماية البيئة وجهاز شؤون البيئة', 'المستشفيات الحكومية والمعامل الطبية', 'التدريس في المدارس والجامعات بعد الدراسات العليا'] },
            { title: 'القطاع الخاص', items: ['شركات الأدوية والمستحضرات الحيوية', 'معامل التحاليل الطبية الخاصة', 'شركات الأغذية والمشروبات', 'شركات الزراعة والإنتاج الحيواني والداجني', 'شركات البيوتكنولوجيا والاستزراع المائي', 'شركات مكافحة الآفات والأعلاف والري وإدارة الجودة'] },
        ],
    },
];

export type Program = {
    id: string; ar: string; en: string;
    degree?: string; hours?: string; lang?: string; duration?: string;
    about?: string; highlight?: { title: string; text: string };
    why?: string[]; careers?: string[]; gains?: string[];
    pending?: boolean;
};

export const PROGRAMS: Program[] = [
    {
        id: 'chem-biochem', ar: 'الكيمياء والكيمياء الحيوية', en: 'Chemistry & Biochemistry',
        degree: 'بكالوريوس العلوم في الكيمياء والكيمياء الحيوية', hours: '138 ساعة معتمدة', lang: 'الإنجليزية', duration: 'أربع سنوات دراسية (أربعة مستويات) — 8 فصول دراسية',
        about: 'الكيمياء والكيمياء الحيوية من التخصصات الأساسية في تطوير الأدوية والعلاجات والتشخيص الطبي، وتدخل في صناعات متعددة مثل الأغذية والمواد الكيميائية والبيئة. البرنامج يؤهلك لفهم وتطبيق التحليلات والتقنيات الحديثة المستخدمة في المجالات العلمية والصناعية والصحية.',
        careers: ['مصانع الأدوية والصناعات الغذائية', 'مراقبة الجودة والتحاليل المعملية', 'التشخيص الطبي والمعامل الطبية', 'الصناعات الكيميائية والبتروكيماويات', 'البحث العلمي في الجامعات ومراكز البحوث', 'المجال البيئي ومعالجة الملوثات'],
        gains: ['مهارات تحليلية وعملية باستخدام أحدث التقنيات', 'أساس قوي يؤهلك لمجالات متنوعة'],
    },
    {
        id: 'chem-industrial', ar: 'الكيمياء التطبيقية الصناعية', en: 'Industrial Applied Chemistry',
        degree: 'بكالوريوس العلوم في الكيمياء التطبيقية الصناعية', hours: '138 ساعة معتمدة', lang: 'الإنجليزية', duration: 'أربع سنوات دراسية (أربعة مستويات) — 8 فصول دراسية',
        about: 'الكيمياء التطبيقية الصناعية تدخل في العديد من الصناعات الحيوية مثل البترول والبتروكيماويات والأدوية والمواد المتقدمة، وهي من القطاعات الأساسية في الاقتصاد.',
        careers: ['الصناعات البتروكيماوية والكيماويات الأساسية', 'الصناعات الدوائية والغذائية', 'الصناعات البلاستيكية والبوليمرات', 'صناعات الأسمنت والزجاج والدهانات والمواد الإنشائية', 'مراقبة الجودة وتحليل المنتجات', 'البحث والتطوير في القطاع الصناعي', 'الاستشارات الفنية والسلامة المهنية'],
        gains: ['مهارات تحليلية وعملية في المجالات الصناعية', 'خبرة في استخدام التقنيات والأجهزة الحديثة'],
    },
    {
        id: 'nuclear-physics', ar: 'الفيزياء النووية والمفاعلات', en: 'Nuclear Physics & Reactors',
        degree: 'بكالوريوس العلوم في الفيزياء النووية والمفاعلات', hours: '138 ساعة معتمدة', lang: 'الإنجليزية', duration: 'أربع سنوات دراسية (أربعة مستويات) — 8 فصول دراسية',
        about: 'مع توجه مصر نحو التوسع في الطاقة النووية ومشروع محطة الضبعة، يزداد الاهتمام بالكفاءات المتخصصة في الفيزياء النووية والمفاعلات. البرنامج يؤهلك لفهم وتطبيق علوم الطاقة النووية في مجالات حيوية مثل تشغيل المفاعلات والوقاية الإشعاعية والبحث العلمي، بما يدعم احتياجات الدولة والعالم في هذا القطاع.',
        careers: ['محطات الطاقة النووية والمفاعلات', 'هيئات الرقابة والأمان النووي', 'تطبيقات الإشعاع في الطب والصناعة', 'البحث العلمي في الفيزياء النووية', 'الجامعات ومراكز البحوث', 'مجالات القياس والإشعاع والبيئة'],
        gains: ['مهارات في تشغيل الأنظمة النووية وتحليل البيانات', 'المساهمة في مشروعات قومية تدعم أمن الطاقة والتنمية'],
    },
    {
        id: 'rad-physics', ar: 'الفيزياء الإشعاعية والطبية', en: 'Radiation & Medical Physics',
        degree: 'بكالوريوس العلوم في الفيزياء الإشعاعية والطبية', hours: '138 ساعة معتمدة', lang: 'الإنجليزية', duration: 'أربع سنوات دراسية (أربعة مستويات) — 8 فصول دراسية (وفصل صيفي إن وجد)',
        about: 'برنامج يركز على توظيف مبادئ الفيزياء في التطبيقات الإشعاعية والطبية، ومنها التصوير الطبي والعلاج الإشعاعي والطب النووي وفيزياء الصحة. يجمع الدراسة العلمية بالتدريب التطبيقي على الأجهزة والقياسات وضبط الجودة والسلامة الإشعاعية.',
        highlight: { title: 'الفيزياء في خدمة صحة الإنسان', text: 'يدرس البرنامج مبادئ الفيزياء وتطبيقاتها في التصوير الطبي والعلاج الإشعاعي والطب النووي، مع تدريب عملي على الأجهزة الحديثة، بما يساهم في دعم التشخيص والعلاج وضبط الجودة والسلامة الإشعاعية.' },
        careers: ['المستشفيات وأقسام التصوير الطبي والعلاج الإشعاعي والطب النووي', 'مراكز الأورام', 'مراكز البحوث', 'صناعة الأجهزة والمبيعات والدعم الفني والصيانة والتدريب', 'السلطات الرقابية', 'الوقاية الإشعاعية وضبط الجودة', 'التعليم', 'التطبيقات المرتبطة بتعدين اليورانيوم'],
        why: ['تركيز على السلامة الإشعاعية وجودة الأجهزة', 'تأهيل متخصص في التصوير الطبي والعلاج الإشعاعي والطب النووي', 'تدريب عملي داخل المعامل والمراكز الطبية', 'الاستفادة من التقنيات الحديثة في تحليل الصور الطبية'],
    },
    {
        id: 'biotech', ar: 'التكنولوجيا الحيوية والكيمياء الحيوية الجزيئية', en: 'Biotechnology & Molecular Biochemistry',
        degree: 'بكالوريوس العلوم في التكنولوجيا الحيوية والكيمياء الحيوية الجزيئية', hours: '138 ساعة معتمدة', lang: 'الإنجليزية', duration: 'أربع سنوات دراسية (أربعة مستويات) — 8 فصول دراسية (وفصل صيفي إن وجد)',
        about: 'برنامج يجمع التكنولوجيا الحيوية والكيمياء الحيوية الجزيئية في إطار نظري وعملي وبحثي، مع تدريب على تقنيات الحصول على الأحماض النووية والخلايا وزراعة الأنسجة والبروتينات. يستهدف إعداد خريجين قادرين على توظيف التقنيات الحيوية في المجالات الطبية والصيدلانية والبيئية والصناعية.',
        highlight: { title: 'من الجزيء إلى حياة أفضل', text: 'يدرس البرنامج أساسيات وتقنيات التكنولوجيا الحيوية والكيمياء الحيوية الجزيئية، مع تطبيقات عملية في مجالات الطب والصناعة والبيئة، للمساهمة في تطوير حلول علمية للتحديات الصحية والغذائية والبيئية.' },
        careers: ['شركات تصنيع الغذاء', 'محطات البحوث الزراعية', 'شركات المستحضرات الدوائية', 'المراكز البحثية', 'معامل وزارة الصحة', 'معامل التحاليل'],
        why: ['يساهم في مجالات حيوية تخدم المجتمع والبيئة', 'يربط بين العلوم الأساسية والتطبيقات العملية', 'تدريب عملي وتقنيات حديثة في معامل متقدمة', 'مجال علمي متطور ومتعدد التطبيقات'],
    },
    {
        id: 'micro-biochem', ar: 'الميكروبيولوجي والكيمياء الحيوية', en: 'Microbiology & Biochemistry',
        degree: 'بكالوريوس العلوم في الميكروبيولوجي والكيمياء الحيوية', hours: '138 ساعة معتمدة', lang: 'الإنجليزية', duration: 'أربع سنوات دراسية (أربعة مستويات) — 8 فصول دراسية',
        careers: ['المعامل الطبية والبيولوجية', 'الصناعات الدوائية واللقاحات', 'الصناعات الغذائية ومراقبة الجودة', 'المختبرات البحثية ومراكز التطوير', 'المجالات البيئية ومعالجة الملوثات', 'التعليم والتدريب'],
        gains: ['مهارات عملية في التحليل المجهري والتقنيات الحديثة', 'معرفة في العلوم الأساسية والتطبيقية للمجال'],
    },
    {
        id: 'smart-computing', ar: 'بكالوريوس العلوم في الحوسبة الذكية', en: 'Intelligent Computing',
        degree: 'بكالوريوس العلوم في الحوسبة الذكية', hours: '138 ساعة معتمدة', lang: 'الإنجليزية', duration: 'أربع سنوات دراسية (أربعة مستويات) — 8 فصول دراسية',
        about: 'برنامج متعدد التخصصات يهدف إلى إعداد كوادر قادرة على تصميم وتطوير وتشغيل الأنظمة الذكية المعتمدة على الذكاء الاصطناعي وعلوم البيانات، والحوسبة السحابية وإنترنت الأشياء. يجمع بين علوم الحاسب والرياضيات التطبيقية والإحصاء والخوارزميات، مع تطبيقات عملية تدعم التحول الرقمي وخدمة المجتمع.',
        highlight: { title: 'مستقبل أكثر ذكاءً يبدأ من هنا', text: 'حوّل شغفك بالتقنية إلى إنجاز وكن صانع المستقبل — برنامج أكاديمي لمستقبل ذكي.' },
        careers: ['تطوير تطبيقات الذكاء الاصطناعي', 'تحليل البيانات وعلوم البيانات', 'الأمن السيبراني وحماية المعلومات', 'إنترنت الأشياء والأنظمة الذكية', 'تطوير البرمجيات والحلول التقنية', 'الشركات الناشئة التقنية (Startups)', 'مراكز الأبحاث والجامعات'],
        why: ['مجال متطور ومتعدد التخصصات', 'يتيح مسارات في الذكاء الاصطناعي والتقنيات الحديثة', 'يساهم في حلول واقعية لتحديات العالم'],
    },
    {
        id: 'bio-analysis', ar: 'التحاليل البيولوجية والكيمياء', en: 'Biological & Chemical Analysis',
        hours: '138 ساعة معتمدة', duration: 'أربع مستويات — 8 فصول دراسية',
        about: 'برنامج بيجهزك لمجالات التحاليل الطبية والبحثية والصناعية — من معامل التشخيص لشركات الأدوية والغذاء والطب الشرعي.',
        careers: ['المختبرات الطبية', 'المختبرات البحثية', 'الصناعات الدوائية', 'شركات الأغذية والمشروبات', 'المعامل البيئية والحيوية', 'شركات التكنولوجيا الحيوية', 'المختبرات الجنائية والطب الشرعي', 'معامل الأخصاب والحقن المجهري', 'مراكز نقل وبنوك الدم', 'بنوك الأنسجة والخلايا الجذعية', 'تطوير اللقاحات الطبية الحيوية', 'إنتاج وتصنيع المستحضرات الحيوية', 'شركات الأجهزة والمستلزمات المخبرية', 'هيئات الرقابة والجودة', 'برامج الصحة العامة', 'مراكز مكافحة العدوى', 'الدراسات العليا والبحث العلمي', 'ريادة الأعمال', 'العمل الاستشاري', 'القطاع الصناعي', 'شركات التصنيع والتقنية'],
    },
];

export const COMPARE_PROGRAMS = [
    {
        name: 'رياضيات وحاسب', tag: 'الأقوى والأعم — قسم أساسي',
        study: 'رياضيات متقدمة + علوم حاسب: أساس رياضي قوي جداً مع برمجة وتحليل عميق.',
        careers: ['مطور برمجيات', 'محلل بيانات', 'عالم بيانات', 'مهندس تعلم آلي', 'مختبر برمجيات (QA)', 'محلل نظم', 'الأمن السيبراني', 'التحليل الكمي (Quant)'],
        verdict: 'أعلى تخصص في البرمجة والسوفتوير',
    },
    {
        name: 'علوم حاسب', tag: 'برامج مميزة',
        study: 'برمجة، خوارزميات، قواعد بيانات، شبكات، نظم تشغيل، هندسة برمجيات.',
        careers: ['مطور برمجيات', 'مطور ويب وتطبيقات', 'محلل نظم', 'مهندس تعلم آلي', 'مختبر برمجيات (QA)', 'مسؤول قواعد بيانات', 'أمن سيبراني', 'ريادة أعمال تقنية'],
    },
    {
        name: 'ذكاء اصطناعي', tag: 'برامج مميزة — تخصص مستقبلي',
        study: 'برمجة ورياضيات وتحليل بيانات، مع تركيز على تطوير الأنظمة والحلول الذكية: Machine Learning، Deep Learning، Data Science، رؤية حاسوبية، معالجة لغة طبيعية.',
        careers: ['مهندس ذكاء اصطناعي', 'عالم بيانات', 'مهندس تعلم آلي', 'مهندس رؤية حاسوبية', 'محلل بيانات متقدم', 'باحث في الذكاء الاصطناعي'],
        verdict: 'تخصص متقدم جداً وله طلب عالي في المستقبل',
    },
];

/* ================= Student Tools: Academic Calculator ================= */

export type Grade = { ar: string; letter: string; pts: number; min: number };

// نظام التقديرات وفق النموذج المعتمد في لوائح الساعات المعتمدة لكليات العلوم المصرية
// (لائحة كلية العلوم جامعة أسيوط بنظام الساعات المعتمدة وتعديلاتها — مادة 18)
export const GRADES: Grade[] = [
    { ar: 'ممتاز', letter: 'A', pts: 4.0, min: 90 },
    { ar: 'ممتاز', letter: 'A-', pts: 3.7, min: 85 },
    { ar: 'جيد جدًا', letter: 'B+', pts: 3.3, min: 80 },
    { ar: 'جيد جدًا', letter: 'B', pts: 3.0, min: 75 },
    { ar: 'جيد جدًا', letter: 'B-', pts: 2.7, min: 70 },
    { ar: 'جيد', letter: 'C+', pts: 2.3, min: 65 },
    { ar: 'جيد', letter: 'C', pts: 2.0, min: 60 },
    { ar: 'مقبول', letter: 'C-', pts: 1.7, min: 57 },
    { ar: 'مقبول', letter: 'D+', pts: 1.3, min: 55 },
    { ar: 'مقبول', letter: 'D', pts: 1.0, min: 50 },
    { ar: 'راسب', letter: 'F', pts: 0.0, min: 0 },
];

export function gradeFromPercent(pct: number): Grade {
    for (const g of GRADES) if (pct >= g.min) return g;
    return GRADES[GRADES.length - 1];
}

export function gradeFromGPA(gpa: number): string {
    if (gpa >= 3.7) return 'ممتاز';
    if (gpa >= 2.7) return 'جيد جدًا';
    if (gpa >= 2.0) return 'جيد';
    if (gpa >= 1.0) return 'مقبول';
    return 'دون الحد الأدنى';
}

export const MARK_SPLIT = [
    { label: 'أعمال السنة', pct: '20%' },
    { label: 'امتحان منتصف الفصل', pct: '20%' },
    { label: 'الامتحان الشفوي', pct: '10%' },
    { label: 'الامتحان النهائي', pct: '50%' },
];

export const CALC_NOTE = 'النتائج استرشادية وليست بديلًا عن النتائج الرسمية. الحاسبة مبنية على النموذج المعتمد في لوائح الساعات المعتمدة لكليات العلوم المصرية، وقد تختلف تفاصيل لائحة كليتك أو برنامجك — راجع الشئون الأكاديمية بالكلية للتأكد.';

/* ================= Student Tools: Scientific Software Hub ================= */

export type Software = {
    id: string; name: string; disc: string; icon: string;
    about: string; uses: string[]; specs: string[]; requirements: string;
    site: string; siteLabel: string; learn: { label: string; url: string }[];
};

export const SOFTWARE_DISCIPLINES: { id: string; ar: string; icon: string }[] = [
    { id: 'physics', ar: 'الفيزياء', icon: 'atom' },
    { id: 'astronomy', ar: 'الفلك والأرصاد', icon: 'globe' },
    { id: 'math-cs', ar: 'الرياضيات وعلوم الحاسب', icon: 'sigma' },
    { id: 'chemistry', ar: 'الكيمياء', icon: 'flask' },
    { id: 'geology', ar: 'الجيولوجيا', icon: 'rock' },
    { id: 'biology', ar: 'البيولوجي', icon: 'leaf' },
];

export const SOFTWARE: Software[] = [
    {
        id: 'matlab', name: 'MATLAB', disc: 'physics', icon: 'sigma',
        about: 'بيئة حسابية وبرمجية للحوسبة العددية وتحليل البيانات والمحاكاة، من أوسع الأدوات استخدامًا في الفيزياء والهندسة والرياضيات التطبيقية.',
        uses: ['الحسابات العددية وحل المعادلات', 'تحليل البيانات ورسم المنحنيات', 'محاكاة الأنظمة الفيزيائية', 'معالجة الإشارات والصور'],
        specs: ['الفيزياء', 'الرياضيات', 'فلك وأرصاد', 'البرامج المتميزة الفيزيائية'],
        requirements: 'Windows / macOS / Linux — يُفضل 8GB ذاكرة أو أكثر ومساحة تخزين مناسبة للحزم. راجع الموقع الرسمي للمتطلبات الدقيقة لكل إصدار.',
        site: 'https://www.mathworks.com/products/matlab.html', siteLabel: 'mathworks.com',
        learn: [{ label: 'MATLAB Academy — كورسات مجانية ذاتية', url: 'https://matlabacademy.mathworks.com' }],
    },
    {
        id: 'mathematica', name: 'Wolfram Mathematica', disc: 'physics', icon: 'sigma',
        about: 'نظام حوسبة رمزية وعددية قوي يجمع الرياضيات الرمزية والرسوميات والبرمجة في بيئة واحدة، معتمد في البحث العلمي والتدريس.',
        uses: ['الرياضيات الرمزية والاشتقاق والتكامل', 'حل المعادلات التفاضلية', 'الرسوميات العلمية المتقدمة', 'النمذجة والمحاكاة'],
        specs: ['الفيزياء', 'الرياضيات', 'الفيزياء النظرية والرياضيات البحتة'],
        requirements: 'Windows / macOS / Linux — ترخيص مدفوع (توجد نسخة مجانية مخففة Wolfram Engine للمطورين).',
        site: 'https://www.wolfram.com/mathematica/', siteLabel: 'wolfram.com',
        learn: [{ label: 'Wolfram U — مسارات تعلم رسمية', url: 'https://www.wolfram.com/wolfram-u/' }],
    },
    {
        id: 'comsol', name: 'COMSOL Multiphysics', disc: 'physics', icon: 'atom',
        about: 'منصة محاكاة متعددة الفيزياء (Multiphysics) لنمذجة الظواهر الفيزيائية المترابطة بالعناصر المحدودة: حرارة، كهرومغناطيسية، ميكانيكا، موائع.',
        uses: ['محاكاة الظواهر الفيزيائية المترابطة', 'النمذجة بالعناصر المحدودة (FEM)', 'تصميم واختبار النماذج قبل التنفيذ', 'أبحاث الفيزياء التطبيقية'],
        specs: ['الفيزياء', 'الفيزياء التطبيقية', 'البحث العلمي'],
        requirements: 'Windows / macOS / Linux — ترخيص مدفوع؛ يتطلب جهازًا بمواصفات جيدة للنماذج الكبيرة.',
        site: 'https://www.comsol.com', siteLabel: 'comsol.com',
        learn: [{ label: 'COMSOL Learning Center — مقالات وفيديوهات تعليمية', url: 'https://www.comsol.com/learning-center' }],
    },
    {
        id: 'stellarium', name: 'Stellarium', disc: 'astronomy', icon: 'globe',
        about: 'قبة سماوية افتراضية مفتوحة المصدر تعرض سماء واقعية ثلاثية الأبعاد كما تراها بالعين المجردة أو المنظار أو التلسكوب، من أي مكان وزمان.',
        uses: ['استكشاف النجوم والكوكبات والكواكب', 'محاكاة السماء في أي تاريخ وموقع', 'التخطيط للرصد الفلكي', 'التعلم الذاتي للفلك العملي'],
        specs: ['فلك وأرصاد', 'الفيزياء', 'أندية الفلك الطلابية'],
        requirements: 'Windows / macOS / Linux — مجاني ومفتوح المصدر، وخفيف نسبيًا؛ توجد نسخة ويب للتجربة السريعة.',
        site: 'https://stellarium.org/', siteLabel: 'stellarium.org',
        learn: [{ label: 'الموقع الرسمي — التحميل ودليل الاستخدام', url: 'https://stellarium.org/' }],
    },
    {
        id: 'ds9', name: 'SAOImage DS9', disc: 'astronomy', icon: 'globe',
        about: 'الأداة القياسية في الفلك الاحترافي لعرض وتحليل الصور الفلكية بصيغة FITS، من مركز هارفارد-سميثسونيان للفيزياء الفلكية.',
        uses: ['عرض وتحليل صور FITS الفلكية', 'القياسات الضوئية (Photometry)', 'تحليل بيانات التلسكوبات والمسوح الفلكية', 'معالجة البيانات الرصدية'],
        specs: ['فلك وأرصاد', 'البحث الفلكي', 'تحليل البيانات الرصدية'],
        requirements: 'Windows / macOS / Linux — مجاني ومفتوح المصدر.',
        site: 'https://ds9.si.edu', siteLabel: 'ds9.si.edu',
        learn: [{ label: 'الموقع الرسمي — التحميل والتوثيق', url: 'https://ds9.si.edu' }],
    },
    {
        id: 'geogebra', name: 'GeoGebra', disc: 'math-cs', icon: 'sigma',
        about: 'منصة رياضيات ديناميكية مجانية تجمع الهندسة والجبر والجداول والتفاضل والإحصاء في بيئة تفاعلية واحدة، مثالية للفهم والتدريس.',
        uses: ['الهندسة التفاعلية والرسم البياني', 'استكشاف الدوال والتفاضل والتكامل', 'بناء نماذج ومحاكاة رياضية', 'إنشاء أنشطة تعليمية تفاعلية'],
        specs: ['الرياضيات', 'الإعداد للتدريس', 'كل تخصص يدرس رياضيات'],
        requirements: 'يعمل من المتصفح مباشرة، وتوجد تطبيقات لكل الأنظمة — مجاني تمامًا.',
        site: 'https://www.geogebra.org/', siteLabel: 'geogebra.org',
        learn: [{ label: 'الموقع الرسمي — الأدوات والموارد الجاهزة', url: 'https://www.geogebra.org/' }],
    },
    {
        id: 'python', name: 'Python', disc: 'math-cs', icon: 'code',
        about: 'لغة البرمجة الأولى في العلوم: سهلة التعلم وبمكتبات ضخمة للحوسبة العلمية وتحليل البيانات والذكاء الاصطناعي (NumPy, SciPy, pandas, Matplotlib).',
        uses: ['الحوسبة العلمية وتحليل البيانات', 'أتمتة المعامل والتجارب', 'التعلم الآلي والذكاء الاصطناعي', 'الرسوميات العلمية'],
        specs: ['علوم الحاسب', 'الرياضيات', 'كل التخصصات البحثية', 'البرامج المتميزة'],
        requirements: 'Windows / macOS / Linux — مجاني ومفتوح المصدر؛ يُنصح بتوزيعة مثل Anaconda للعلوم.',
        site: 'https://www.python.org/', siteLabel: 'python.org',
        learn: [{ label: 'الجولة الرسمية في بايثون (The Python Tutorial)', url: 'https://docs.python.org/3/tutorial/' }],
    },
    {
        id: 'r-lang', name: 'R', disc: 'math-cs', icon: 'sigma',
        about: 'لغة وبيئة متخصصة في الحوسبة الإحصائية والرسوميات، المعيار في تحليل البيانات الإحصائية والبحث العلمي الكمي.',
        uses: ['التحليل الإحصائي للبيانات', 'بناء النماذج الإحصائية', 'الرسوميات العلمية (ggplot2)', 'تحليل بيانات التجارب'],
        specs: ['الرياضيات (إحصاء)', 'البيولوجي (إحصاء حيوي)', 'تحليل البيانات البحثية'],
        requirements: 'Windows / macOS / Linux — مجاني ومفتوح المصدر؛ يُستخدم عادة مع بيئة RStudio/Posit.',
        site: 'https://www.r-project.org/', siteLabel: 'r-project.org',
        learn: [{ label: 'الأدلة الرسمية (R Manuals)', url: 'https://cran.r-project.org/manuals.html' }],
    },
    {
        id: 'avogadro', name: 'Avogadro', disc: 'chemistry', icon: 'flask',
        about: 'محرر جزيئات مجاني ومفتوح المصدر لبناء وعرض الجزيئات ثلاثية الأبعاد وتحسين بنيتها، مدخل سهل للكيمياء الحاسوبية.',
        uses: ['بناء وعرض الجزيئات ثلاثية الأبعاد', 'تحسين البنية الجزيئية (Optimization)', 'تجهيز مدخلات برامج الكيمياء الكمية', 'التعلم البصري للتراكيب الكيميائية'],
        specs: ['الكيمياء', 'الكيمياء الحيوية', 'برامج الكيمياء المتميزة'],
        requirements: 'Windows / macOS / Linux — مجاني ومفتوح المصدر.',
        site: 'https://avogadro.cc/', siteLabel: 'avogadro.cc',
        learn: [{ label: 'توثيق Avogadro الرسمي', url: 'https://avogadro.cc' }],
    },
    {
        id: 'chemdraw', name: 'ChemDraw', disc: 'chemistry', icon: 'flask',
        about: 'الأداة القياسية في الكيمياء لرسم التراكيب الجزيئية ومعادلات التفاعلات برسومات احترافية جاهزة للنشر العلمي.',
        uses: ['رسم التراكيب الجزيئية بدقة نشر', 'رسم معادلات وميكانيزمات التفاعلات', 'تسمية المركبات تلقائيًا', 'تجهيز الرسومات للأبحاث والتقارير'],
        specs: ['الكيمياء', 'الكيمياء العضوية والحيوية', 'كتابة الأبحاث الكيميائية'],
        requirements: 'Windows / macOS — ترخيص مدفوع (تتوفر خصومات وتراخيص طلابية عبر بعض الجامعات).',
        site: 'https://revvitysignals.com/products/research/chemdraw', siteLabel: 'revvitysignals.com',
        learn: [{ label: 'الموقع الرسمي — المنتج والتجربة المجانية', url: 'https://revvitysignals.com/products/research/chemdraw' }],
    },
    {
        id: 'qgis', name: 'QGIS', disc: 'geology', icon: 'rock',
        about: 'نظام معلومات جغرافية (GIS) احترافي مجاني ومفتوح المصدر لإنتاج الخرائط وتحليل البيانات المكانية والجيولوجية.',
        uses: ['إنتاج الخرائط الجيولوجية والطبوغرافية', 'تحليل البيانات المكانية والاستشعار عن بعد', 'إدارة طبقات البيانات الجغرافية', 'مشروعات التخرج الميدانية'],
        specs: ['الجيولوجيا', 'فلك وأرصاد (التحليل المكاني)', 'الدراسات البيئية'],
        requirements: 'Windows / macOS / Linux — مجاني ومفتوح المصدر.',
        site: 'https://qgis.org/', siteLabel: 'qgis.org',
        learn: [{ label: 'QGIS Training Manual — دليل تدريبي رسمي خطوة بخطوة', url: 'https://www.qgis.org/en/site/forusers/trainingmaterial/index.html' }],
    },
    {
        id: 'google-earth', name: 'Google Earth', disc: 'geology', icon: 'globe',
        about: 'استكشاف الأرض بصور الأقمار الصناعية والتضاريس ثلاثية الأبعاد — أداة أساسية للمعاينة الميدانية الأولية ودراسة التضاريس والتراكيب السطحية.',
        uses: ['المعاينة الميدانية الأولية للمواقع', 'دراسة التضاريس والتراكيب السطحية', 'القياسات المكانية البسيطة', 'توثيق مواقع العينات'],
        specs: ['الجيولوجيا', 'الدراسات الميدانية', 'البيئة'],
        requirements: 'يعمل من المتصفح، وتوجد نسخة احترافية للحاسوب — مجاني.',
        site: 'https://earth.google.com/', siteLabel: 'earth.google.com',
        learn: [{ label: 'مركز مساعدة Google Earth الرسمي', url: 'https://support.google.com/earth' }],
    },
    {
        id: 'blast', name: 'BLAST', disc: 'biology', icon: 'leaf',
        about: 'أداة المرجعية العالمية من NCBI لمقارنة تسلسلات الأحماض النووية والبروتينات وإيجاد التشابهات عبر قواعد البيانات الحيوية.',
        uses: ['مقارنة التسلسلات الجينية والبروتينية', 'البحث عن التشابهات في قواعد البيانات', 'تحليل التطور الجزيئي', 'أبحاث الميكروبيولوجي والتكنولوجيا الحيوية'],
        specs: ['البيولوجي', 'ميكروبيولوجي', 'التكنولوجيا الحيوية', 'التحاليل البيولوجية'],
        requirements: 'يعمل بالكامل من المتصفح عبر موقع NCBI — مجاني، بلا تحميل.',
        site: 'https://blast.ncbi.nlm.nih.gov/Blast.cgi', siteLabel: 'blast.ncbi.nlm.nih.gov',
        learn: [{ label: 'دليل مساعدة BLAST الرسمي', url: 'https://blast.ncbi.nlm.nih.gov/doc/blast-help' }],
    },
    {
        id: 'imagej', name: 'ImageJ', disc: 'biology', icon: 'microscope',
        about: 'برنامج معالجة وتحليل الصور العلمية الأشهر في الأحياء: قياسات المجهر، عد الخلايا، تحليل الرقائق (Gels) — مجاني ومفتوح المصدر.',
        uses: ['تحليل صور المجهر والأنسجة', 'عد الخلايا وقياس المساحات', 'تحليل رقائق الفصل (Gels/Blots)', 'معالجة الصور العلمية كميًا'],
        specs: ['البيولوجي', 'ميكروبيولوجي', 'الأنسجة والهستولوجي', 'معامل الأبحاث'],
        requirements: 'Windows / macOS / Linux — مجاني ومفتوح المصدر؛ توجد توزيعة Fiji المحملة بالإضافات.',
        site: 'https://imagej.net/', siteLabel: 'imagej.net',
        learn: [{ label: 'ImageJ Learn — شروحات رسمية بالأمثلة', url: 'https://imagej.net/learn/' }],
    },
];


/* ---------- Shared site structure ---------- */

export type Faculty = { id: string; ar: string; en: string; city: string };

export const FACULTIES: Faculty[] = [
    { id: 'boys-cairo', ar: 'علوم بنين', en: 'Science — Boys', city: 'القاهرة' },
    { id: 'girls-cairo', ar: 'علوم بنات', en: 'Science — Girls', city: 'القاهرة' },
    { id: 'boys-assiut', ar: 'علوم بنين', en: 'Science — Boys', city: 'أسيوط' },
    { id: 'girls-assiut', ar: 'علوم بنات', en: 'Science — Girls', city: 'أسيوط' },
];

export const YEAR_NAMES: Record<number, string> = { 1: 'First year', 2: 'Second year', 3: 'Third year', 4: 'Fourth year' };
export const TERM_NAMES: Record<number, string> = { 1: 'First semester', 2: 'Second semester' };

/* Destination for Contact / Report messages; empty until an official address is set. */
export const CONTACT_EMAIL: string = 'darsh.nassar.cr7@gmail.com';

/* Special programs per faculty. Girls Cairo has three (stated by Mustafa, not from the bylaws). */
const GIRLS_CAIRO_PROGRAMS = ['chem-industrial', 'rad-physics', 'bio-analysis'];
export function programsFor(facultyId: string): Program[] {
    if (facultyId === 'girls-cairo') return GIRLS_CAIRO_PROGRAMS.map((id) => PROGRAMS.find((p) => p.id === id)!).filter(Boolean);
    return PROGRAMS;
}
