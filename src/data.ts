import { yearLabel, termLabel } from './labels';
/* AZU Science — real content from Mustafa's infographics & brochures (25 Nov 2026) */

export type SpecDetail = { desc?: string; req?: string; study?: string[]; careers?: string[] };
export type Track = { name: string; req?: string; desc?: string; careers?: string[] };
export type Term = { title: string; courses: { name: string; note?: string }[] };
export type ListSection = { title: string; items: string[] };
export type Dept = { introAr?: string;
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
        intro: 'The Physics and Mathematics department at Al-Azhar University in Cairo covers four main specialisations and combines theoretical study with practical work, opening wide prospects in research, industry and community service.', introAr: 'قسم الفيزياء والرياضيات بجامعة الأزهر بالقاهرة يغطي أربع شعب رئيسية، ويجمع بين الدراسة النظرية والعمل العملي، ويفتح آفاقًا واسعة في البحث العلمي والصناعة وخدمة المجتمع.',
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
        intro: 'Chemistry is the highest department by entry grade because of the very high demand for it.', introAr: 'الكيمياء أعلى الأقسام في مجموع القبول بسبب الإقبال الشديد عليه.',
        terms: [
            { title: 'First term', courses: [
                { name: 'كيميا عضوية' },
                { name: 'كيميا عامة وفيزيائية', note: 'A course that runs all year' },
                { name: 'فيزياء عامة' },
                { name: 'نبات وميكروبايولوجي' },
                { name: 'تفاضل وتكامل' },
                { name: 'فقه' },
            ] },
            { title: 'Second term', courses: [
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
        intro: 'Geology is the Earth sciences specialisation: it studies everything about the Earth, its mountains, seas and oceans and their history, and looks for the most important natural resources such as oil, minerals, water, rocks and fossils.', introAr: 'الجيولوجيا هي تخصص علوم الأرض: تدرس كل ما يتعلق بالأرض وجبالها وبحارها ومحيطاتها وتاريخها، وتبحث عن أهم الثروات الطبيعية مثل البترول والمعادن والمياه والصخور والحفريات.',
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
        intro: 'Biology means the science of life in all its detail: cells, living organisms, humans, plants, chemistry and more. The Biology department is the second highest in the faculty after Chemistry.', introAr: 'علم الأحياء هو علم الحياة بتفاصيلها: الخلية والكائنات الحية والإنسان والنبات والكيمياء وغيرها. وقسم الأحياء هو الثاني في الكلية بعد الكيمياء من حيث مجموع القبول.',
        terms: [
            { title: 'First term', courses: [
                { name: 'علم الحيوان', note: 'Cytology — parasitology — classification of kingdoms — histology' },
                { name: 'علم النبات', note: 'Internal anatomy and morphology; the practical applies the lectures' },
                { name: 'كيمياء عامة وفيزيائية', note: 'A heavy course that needs study; the practical is easy' },
                { name: 'جيولوجيا', note: 'Its content is easy but it has a lot of terminology' },
                { name: 'الفقه', note: 'An easy course' },
            ] },
            { title: 'Second term', courses: [
                { name: 'فيزياء عامة', note: 'The hardest course of the term; the practical is experiments you memorise' },
                { name: 'رياضة', note: 'A great lecturer and easy questions' },
                { name: 'فسيولوجي', note: 'Haematology — digestive — circulatory — reproductive — excretory; the practical is analyses' },
                { name: 'نبات', note: 'The microbial kingdom: bacteria, fungi, algae, viruses and yeasts' },
                { name: 'العقيدة', note: 'An easy course' },
                { name: 'القرآن الكريم', note: 'From the start of Juz Amma to Al-Ahqaf' },
                { name: 'الإنجليزي', note: 'A subsidiary course' },
            ] },
        ],
        tracks: {
            2: [
                { name: 'بيولوجي خاص', desc: 'You take only the Biology department courses.' },
                { name: 'بيولوجي كيمياء (مزدوج)', req: 'Admission condition: high Good or above', desc: '50% biology + 50% chemistry.' },
            ],
        },
        yearGroups: {
            3: [
                { title: 'Biology sections (single)', items: BIO_SPECIAL },
                { title: 'Biology and chemistry sections (double)', items: BIO_DOUBLE },
            ],
            4: [
                { title: 'Biology sections (single)', items: BIO_SPECIAL },
                { title: 'Biology and chemistry sections (double)', items: BIO_DOUBLE },
            ],
        },
        careers: [
            { title: 'Public sector', items: ['The central laboratories of the Ministry of Health and the drug authority', 'The serum and vaccine institute (VACSERA)', 'Research centres (agricultural, veterinary, aquatic)', 'The environmental protection authority', 'Government hospitals and medical laboratories', 'School and university teaching after postgraduate study'] },
            { title: 'Private sector', items: ['Pharmaceutical and biological product companies', 'Private medical analysis laboratories', 'Food and beverage companies', 'Agriculture, livestock and poultry companies', 'Biotechnology and aquaculture companies', 'Pest control, feed, irrigation and quality management companies'] },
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
        degree: 'بكالوريوس العلوم في الكيمياء والكيمياء الحيوية', hours: '138 credit hours', lang: 'English', duration: 'Four academic years (four levels) — 8 semesters',
        about: 'Chemistry and biochemistry are core specialisations in developing drugs, treatments and medical diagnosis, and feed into many industries such as food, chemicals and the environment. The programme prepares you to understand and apply the modern analyses and techniques used in scientific, industrial and health fields.',
        careers: ['Pharmaceutical plants and food industries', 'Quality control and laboratory analysis', 'Medical diagnosis and medical laboratories', 'Chemical and petrochemical industries', 'Research in universities and research centres', 'Environmental work and pollutant treatment'],
        gains: ['Analytical and practical skills using the latest techniques', 'A strong foundation that opens varied fields'],
    },
    {
        id: 'chem-industrial', ar: 'الكيمياء التطبيقية الصناعية', en: 'Industrial Applied Chemistry',
        degree: 'بكالوريوس العلوم في الكيمياء التطبيقية الصناعية', hours: '138 credit hours', lang: 'English', duration: 'Four academic years (four levels) — 8 semesters',
        about: 'Industrial applied chemistry feeds many vital industries such as oil, petrochemicals, pharmaceuticals and advanced materials, and is one of the core sectors of the economy.',
        careers: ['Petrochemical industries and basic chemicals', 'Pharmaceutical and food industries', 'Plastics and polymers industries', 'Cement, glass, paints and construction materials', 'Quality control and product analysis', 'Research and development in industry', 'Technical consultancy and occupational safety'],
        gains: ['Analytical and practical skills in industrial fields', 'Experience with modern techniques and instruments'],
    },
    {
        id: 'nuclear-physics', ar: 'الفيزياء النووية والمفاعلات', en: 'Nuclear Physics & Reactors',
        degree: 'بكالوريوس العلوم في الفيزياء النووية والمفاعلات', hours: '138 credit hours', lang: 'English', duration: 'Four academic years (four levels) — 8 semesters',
        about: 'With Egypt expanding into nuclear power and the El-Dabaa plant project, demand is growing for specialists in nuclear physics and reactors. The programme prepares you to understand and apply nuclear energy science in vital areas such as reactor operation, radiation protection and research, supporting national and international needs in this sector.',
        careers: ['Nuclear power plants and reactors', 'Nuclear safety and regulatory bodies', 'Radiation applications in medicine and industry', 'Research in nuclear physics', 'Universities and research centres', 'Measurement, radiation and environment'],
        gains: ['Skills in operating nuclear systems and analysing data', 'Contributing to national projects that support energy security and development'],
    },
    {
        id: 'rad-physics', ar: 'الفيزياء الإشعاعية والطبية', en: 'Radiation & Medical Physics',
        degree: 'بكالوريوس العلوم في الفيزياء الإشعاعية والطبية', hours: '138 credit hours', lang: 'English', duration: 'Four academic years (four levels) — 8 semesters (plus a summer term where applicable)',
        about: 'A programme focused on applying the principles of physics to radiation and medical work, including medical imaging, radiotherapy, nuclear medicine and health physics. It combines scientific study with hands-on training on instruments, measurements, quality control and radiation safety.',
        highlight: { title: 'Physics in the service of human health', text: 'The programme studies the principles of physics and their application in medical imaging, radiotherapy and nuclear medicine, with hands-on training on modern equipment, supporting diagnosis, treatment, quality control and radiation safety.' },
        careers: ['Hospitals and medical imaging, radiotherapy and nuclear medicine departments', 'Oncology centres', 'Research centres', 'Equipment manufacturing, sales, technical support, maintenance and training', 'Regulatory authorities', 'Radiation protection and quality control', 'Teaching', 'Work linked to uranium mining'],
        why: ['A focus on radiation safety and equipment quality', 'Specialist preparation in medical imaging, radiotherapy and nuclear medicine', 'Hands-on training inside laboratories and medical centres', 'Using modern techniques in medical image analysis'],
    },
    {
        id: 'biotech', ar: 'التكنولوجيا الحيوية والكيمياء الحيوية الجزيئية', en: 'Biotechnology & Molecular Biochemistry',
        degree: 'بكالوريوس العلوم في التكنولوجيا الحيوية والكيمياء الحيوية الجزيئية', hours: '138 credit hours', lang: 'English', duration: 'Four academic years (four levels) — 8 semesters (plus a summer term where applicable)',
        about: 'A programme that brings biotechnology and molecular biochemistry together in a theoretical, practical and research framework, with training in nucleic acid, cell, tissue culture and protein techniques. It aims to prepare graduates able to apply biotechnology in medical, pharmaceutical, environmental and industrial work.',
        highlight: { title: 'From the molecule to a better life', text: 'The programme studies the fundamentals and techniques of biotechnology and molecular biochemistry, with practical applications in medicine, industry and the environment, contributing scientific solutions to health, food and environmental challenges.' },
        careers: ['Food manufacturing companies', 'Agricultural research stations', 'Pharmaceutical companies', 'Research centres', 'Ministry of Health laboratories', 'Analysis laboratories'],
        why: ['Contributes to vital fields that serve society and the environment', 'Links basic science with practical application', 'Hands-on training and modern techniques in advanced laboratories', 'A developing scientific field with many applications'],
    },
    {
        id: 'micro-biochem', ar: 'الميكروبيولوجي والكيمياء الحيوية', en: 'Microbiology & Biochemistry',
        degree: 'بكالوريوس العلوم في الميكروبيولوجي والكيمياء الحيوية', hours: '138 credit hours', lang: 'English', duration: 'Four academic years (four levels) — 8 semesters',
        careers: ['Medical and biological laboratories', 'Pharmaceutical and vaccine industries', 'Food industries and quality control', 'Research laboratories and development centres', 'Environmental work and pollutant treatment', 'Teaching and training'],
        gains: ['Practical skills in microscopic analysis and modern techniques', 'Knowledge of the basic and applied science of the field'],
    },
    {
        id: 'smart-computing', ar: 'بكالوريوس العلوم في الحوسبة الذكية', en: 'Intelligent Computing',
        degree: 'بكالوريوس العلوم في الحوسبة الذكية', hours: '138 credit hours', lang: 'English', duration: 'Four academic years (four levels) — 8 semesters',
        about: 'A multidisciplinary programme that prepares graduates to design, develop and run intelligent systems built on artificial intelligence and data science, cloud computing and the Internet of Things. It combines computer science with applied mathematics, statistics and algorithms, with practical work that supports digital transformation and community service.',
        highlight: { title: 'A smarter future starts here', text: 'Turn your passion for technology into achievement and help build the future, with an academic programme for a smart future.' },
        careers: ['Building artificial intelligence applications', 'Data analysis and data science', 'Cybersecurity and information protection', 'The Internet of Things and smart systems', 'Software development and technical solutions', 'Technology startups', 'Research centres and universities'],
        why: ['A developing, multidisciplinary field', 'Opens paths in artificial intelligence and modern technologies', 'Contributes practical solutions to real-world challenges'],
    },
    {
        id: 'bio-analysis', ar: 'التحاليل البيولوجية والكيمياء', en: 'Biological & Chemical Analysis',
        hours: '138 credit hours', duration: 'Four levels — 8 semesters',
        about: 'A programme that prepares you for medical, research and industrial analysis, from diagnostic laboratories to pharmaceutical, food and forensic companies.',
        careers: ['Medical laboratories', 'Research laboratories', 'Pharmaceutical industries', 'Food and beverage companies', 'Environmental and biological laboratories', 'Biotechnology companies', 'Forensic laboratories and forensic medicine', 'Fertility and IVF laboratories', 'Transfusion centres and blood banks', 'Tissue and stem cell banks', 'Biomedical vaccine development', 'Production and manufacture of biological products', 'Laboratory equipment and supplies companies', 'Regulatory and quality bodies', 'Public health programmes', 'Infection control centres', 'Postgraduate study and research', 'Entrepreneurship', 'Consultancy work', 'The industrial sector', 'Manufacturing and technology companies'],
    },
];

export const COMPARE_PROGRAMS = [
    {
        name: 'رياضيات وحاسب', tag: 'The broadest and strongest — a core department',
        study: 'Advanced mathematics plus computer science: a very strong mathematical base with programming and deep analysis.',
        careers: ['Software developer', 'Data analyst', 'Data scientist', 'Machine learning engineer', 'Software tester (QA)', 'Systems analyst', 'Cybersecurity', 'Quantitative analysis (quant)'],
        verdict: 'The strongest specialisation in programming and software',
    },
    {
        name: 'علوم حاسب', tag: 'Special programme',
        study: 'Programming, algorithms, databases, networks, operating systems, software engineering.',
        careers: ['Software developer', 'Web and app developer', 'Systems analyst', 'Machine learning engineer', 'Software tester (QA)', 'Database administrator', 'Cybersecurity', 'Technology entrepreneurship'],
    },
    {
        name: 'ذكاء اصطناعي', tag: 'Special programme — a specialisation of the future',
        study: 'Programming, mathematics and data analysis, focused on building intelligent systems and solutions: machine learning, deep learning, data science, computer vision and natural language processing.',
        careers: ['AI engineer', 'Data scientist', 'Machine learning engineer', 'Computer vision engineer', 'Advanced data analyst', 'AI researcher'],
        verdict: 'A very advanced specialisation with high future demand',
    },
];

/* ================= Student Tools: Academic Calculator ================= */

export type Grade = { en: string; letter: string; pts: number; min: number };

// نظام التقديرات وفق النموذج المعتمد في لوائح الساعات المعتمدة لكليات العلوم المصرية
// (لائحة كلية العلوم جامعة أسيوط بنظام الساعات المعتمدة وتعديلاتها — مادة 18)
export const GRADES: Grade[] = [
    { en: 'Excellent', letter: 'A', pts: 4.0, min: 90 },
    { en: 'Excellent', letter: 'A-', pts: 3.7, min: 85 },
    { en: 'Very good', letter: 'B+', pts: 3.3, min: 80 },
    { en: 'Very good', letter: 'B', pts: 3.0, min: 75 },
    { en: 'Very good', letter: 'B-', pts: 2.7, min: 70 },
    { en: 'Good', letter: 'C+', pts: 2.3, min: 65 },
    { en: 'Good', letter: 'C', pts: 2.0, min: 60 },
    { en: 'Pass', letter: 'C-', pts: 1.7, min: 57 },
    { en: 'Pass', letter: 'D+', pts: 1.3, min: 55 },
    { en: 'Pass', letter: 'D', pts: 1.0, min: 50 },
    { en: 'Fail', letter: 'F', pts: 0.0, min: 0 },
];

/* المقياس النشط: بيتبدّل من جدول grade_scale على القاعدة (لو موجود)، وبيرجع
   للقائمة المثبتة فوق لو الجدول مش موجود — فالصفحة بتشتغل في الحالتين. */
export let ACTIVE_GRADES: Grade[] = GRADES;
export function setActiveGrades(list: Grade[] | null): void {
    ACTIVE_GRADES = list && list.length ? [...list].sort((a, b) => b.min - a.min) : GRADES;
}

export function gradeFromPercent(pct: number): Grade {
    const scale = ACTIVE_GRADES;
    for (const g of scale) if (pct >= g.min) return g;
    return scale[scale.length - 1];
}

export function gradeFromGPA(gpa: number): string {
    if (gpa >= 3.7) return 'Excellent';
    if (gpa >= 2.7) return 'Very good';
    if (gpa >= 2.0) return 'Good';
    if (gpa >= 1.0) return 'Pass';
    return 'Below the minimum';
}

export const MARK_SPLIT = [
    { label: 'Coursework', pct: '20%' },
    { label: 'Midterm exam', pct: '20%' },
    { label: 'Oral exam', pct: '10%' },
    { label: 'Final exam', pct: '50%' },
];

export const CALC_NOTE = 'Results are for guidance only and are no substitute for official results. The calculator follows the model used in the credit-hour regulations of Egyptian science faculties, and the details of your own faculty or programme regulation may differ. Check with the faculty academic affairs office to be sure.';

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
        about: 'A computing and programming environment for numerical work, data analysis and simulation, and one of the most widely used tools in physics, engineering and applied mathematics.',
        uses: ['Numerical computation and solving equations', 'Data analysis and plotting curves', 'Simulating physical systems', 'Signal and image processing'],
        specs: ['الفيزياء', 'الرياضيات', 'فلك وأرصاد', 'البرامج المتميزة الفيزيائية'],
        requirements: 'Windows / macOS / Linux — 8GB of memory or more is preferred, plus storage for the packages. See the official site for the exact requirements of each release.',
        site: 'https://www.mathworks.com/products/matlab.html', siteLabel: 'mathworks.com',
        learn: [{ label: 'MATLAB Academy — free self-paced courses', url: 'https://matlabacademy.mathworks.com' }],
    },
    {
        id: 'mathematica', name: 'Wolfram Mathematica', disc: 'physics', icon: 'sigma',
        about: 'A powerful symbolic and numerical computing system that combines symbolic mathematics, graphics and programming in one environment, used in research and teaching.',
        uses: ['Symbolic mathematics, differentiation and integration', 'Solving differential equations', 'Advanced scientific graphics', 'Modelling and simulation'],
        specs: ['الفيزياء', 'الرياضيات', 'الفيزياء النظرية والرياضيات البحتة'],
        requirements: 'Windows / macOS / Linux — a paid licence (a free, reduced Wolfram Engine is available for developers).',
        site: 'https://www.wolfram.com/mathematica/', siteLabel: 'wolfram.com',
        learn: [{ label: 'Wolfram U — official learning paths', url: 'https://www.wolfram.com/wolfram-u/' }],
    },
    {
        id: 'comsol', name: 'COMSOL Multiphysics', disc: 'physics', icon: 'atom',
        about: 'A multiphysics simulation platform for modelling coupled physical phenomena with finite elements: heat, electromagnetics, mechanics and fluids.',
        uses: ['Simulating coupled physical phenomena', 'Finite element modelling (FEM)', 'Designing and testing models before building', 'Applied physics research'],
        specs: ['الفيزياء', 'الفيزياء التطبيقية', 'البحث العلمي'],
        requirements: 'Windows / macOS / Linux — a paid licence; a well-specced machine is needed for large models.',
        site: 'https://www.comsol.com', siteLabel: 'comsol.com',
        learn: [{ label: 'COMSOL Learning Center — articles and teaching videos', url: 'https://www.comsol.com/learning-center' }],
    },
    {
        id: 'stellarium', name: 'Stellarium', disc: 'astronomy', icon: 'globe',
        about: 'An open-source virtual planetarium that shows a realistic three-dimensional sky as seen with the naked eye, binoculars or a telescope, from any place and time.',
        uses: ['Exploring stars, constellations and planets', 'Simulating the sky at any date and place', 'Planning observing sessions', 'Self-study of practical astronomy'],
        specs: ['فلك وأرصاد', 'الفيزياء', 'أندية الفلك الطلابية'],
        requirements: 'Windows / macOS / Linux — free and open source, and fairly light; a web version is available for a quick try.',
        site: 'https://stellarium.org/', siteLabel: 'stellarium.org',
        learn: [{ label: 'Official site — download and user guide', url: 'https://stellarium.org/' }],
    },
    {
        id: 'ds9', name: 'SAOImage DS9', disc: 'astronomy', icon: 'globe',
        about: 'The standard tool in professional astronomy for viewing and analysing astronomical images in FITS format, from the Harvard-Smithsonian Center for Astrophysics.',
        uses: ['Viewing and analysing FITS astronomical images', 'Photometry', 'Analysing telescope and survey data', 'Processing observational data'],
        specs: ['فلك وأرصاد', 'البحث الفلكي', 'تحليل البيانات الرصدية'],
        requirements: 'Windows / macOS / Linux — free and open source.',
        site: 'https://ds9.si.edu', siteLabel: 'ds9.si.edu',
        learn: [{ label: 'Official site — download and documentation', url: 'https://ds9.si.edu' }],
    },
    {
        id: 'geogebra', name: 'GeoGebra', disc: 'math-cs', icon: 'sigma',
        about: 'A free dynamic mathematics platform that brings geometry, algebra, spreadsheets, calculus and statistics into one interactive environment, ideal for understanding and teaching.',
        uses: ['Interactive geometry and graphing', 'Exploring functions, differentiation and integration', 'Building models and mathematical simulations', 'Creating interactive teaching activities'],
        specs: ['الرياضيات', 'الإعداد للتدريس', 'كل تخصص يدرس رياضيات'],
        requirements: 'Runs straight in the browser, with apps for every system — completely free.',
        site: 'https://www.geogebra.org/', siteLabel: 'geogebra.org',
        learn: [{ label: 'Official site — tools and ready-made resources', url: 'https://www.geogebra.org/' }],
    },
    {
        id: 'python', name: 'Python', disc: 'math-cs', icon: 'code',
        about: 'The first programming language in science: easy to learn, with huge libraries for scientific computing, data analysis and artificial intelligence (NumPy, SciPy, pandas, Matplotlib).',
        uses: ['Scientific computing and data analysis', 'Automating laboratories and experiments', 'Machine learning and artificial intelligence', 'Scientific graphics'],
        specs: ['علوم الحاسب', 'الرياضيات', 'كل التخصصات البحثية', 'البرامج المتميزة'],
        requirements: 'Windows / macOS / Linux — free and open source; a distribution such as Anaconda is recommended for science work.',
        site: 'https://www.python.org/', siteLabel: 'python.org',
        learn: [{ label: 'The official Python tutorial', url: 'https://docs.python.org/3/tutorial/' }],
    },
    {
        id: 'r-lang', name: 'R', disc: 'math-cs', icon: 'sigma',
        about: 'A language and environment built for statistical computing and graphics, the standard for statistical data analysis and quantitative research.',
        uses: ['Statistical analysis of data', 'Building statistical models', 'Scientific graphics (ggplot2)', 'Analysing experimental data'],
        specs: ['الرياضيات (إحصاء)', 'البيولوجي (إحصاء حيوي)', 'تحليل البيانات البحثية'],
        requirements: 'Windows / macOS / Linux — free and open source; usually used with the RStudio/Posit environment.',
        site: 'https://www.r-project.org/', siteLabel: 'r-project.org',
        learn: [{ label: 'The official R manuals', url: 'https://cran.r-project.org/manuals.html' }],
    },
    {
        id: 'avogadro', name: 'Avogadro', disc: 'chemistry', icon: 'flask',
        about: 'A free open-source molecule editor for building and viewing three-dimensional molecules and optimising their structure, an easy entry into computational chemistry.',
        uses: ['Building and viewing 3D molecules', 'Structural optimisation', 'Preparing input for quantum chemistry programs', 'Visual learning of chemical structures'],
        specs: ['الكيمياء', 'الكيمياء الحيوية', 'برامج الكيمياء المتميزة'],
        requirements: 'Windows / macOS / Linux — free and open source.',
        site: 'https://avogadro.cc/', siteLabel: 'avogadro.cc',
        learn: [{ label: 'Official Avogadro documentation', url: 'https://avogadro.cc' }],
    },
    {
        id: 'chemdraw', name: 'ChemDraw', disc: 'chemistry', icon: 'flask',
        about: 'The standard chemistry tool for drawing molecular structures and reaction equations with professional artwork ready for publication.',
        uses: ['Drawing publication-quality molecular structures', 'Drawing reaction equations and mechanisms', 'Automatic naming of compounds', 'Preparing figures for research and reports'],
        specs: ['الكيمياء', 'الكيمياء العضوية والحيوية', 'كتابة الأبحاث الكيميائية'],
        requirements: 'Windows / macOS — a paid licence (discounts and student licences are available through some universities).',
        site: 'https://revvitysignals.com/products/research/chemdraw', siteLabel: 'revvitysignals.com',
        learn: [{ label: 'Official site — the product and the free trial', url: 'https://revvitysignals.com/products/research/chemdraw' }],
    },
    {
        id: 'qgis', name: 'QGIS', disc: 'geology', icon: 'rock',
        about: 'A professional free and open-source geographic information system (GIS) for producing maps and analysing spatial and geological data.',
        uses: ['Producing geological and topographic maps', 'Spatial analysis and remote sensing', 'Managing geographic data layers', 'Field graduation projects'],
        specs: ['الجيولوجيا', 'فلك وأرصاد (التحليل المكاني)', 'الدراسات البيئية'],
        requirements: 'Windows / macOS / Linux — free and open source.',
        site: 'https://qgis.org/', siteLabel: 'qgis.org',
        learn: [{ label: 'QGIS Training Manual — an official step-by-step guide', url: 'https://www.qgis.org/en/site/forusers/trainingmaterial/index.html' }],
    },
    {
        id: 'google-earth', name: 'Google Earth', disc: 'geology', icon: 'globe',
        about: 'Explore the Earth with satellite imagery and three-dimensional terrain, a basic tool for first field reconnaissance and for studying landforms and surface structures.',
        uses: ['First field reconnaissance of sites', 'Studying landforms and surface structures', 'Simple spatial measurements', 'Documenting sample locations'],
        specs: ['الجيولوجيا', 'الدراسات الميدانية', 'البيئة'],
        requirements: 'Runs in the browser, with a professional desktop version — free.',
        site: 'https://earth.google.com/', siteLabel: 'earth.google.com',
        learn: [{ label: 'The official Google Earth help centre', url: 'https://www.google.com/earth/about/' }],
    },
    {
        id: 'blast', name: 'BLAST', disc: 'biology', icon: 'leaf',
        about: 'The reference tool from NCBI for comparing nucleic acid and protein sequences and finding similarities across biological databases.',
        uses: ['Comparing genetic and protein sequences', 'Finding similarities in databases', 'Analysing molecular evolution', 'Microbiology and biotechnology research'],
        specs: ['البيولوجي', 'ميكروبيولوجي', 'التكنولوجيا الحيوية', 'التحاليل البيولوجية'],
        requirements: 'Runs entirely in the browser through the NCBI site — free, no download.',
        site: 'https://blast.ncbi.nlm.nih.gov/Blast.cgi', siteLabel: 'blast.ncbi.nlm.nih.gov',
        learn: [{ label: 'The official BLAST help guide', url: 'https://blast.ncbi.nlm.nih.gov/doc/blast-help' }],
    },
    {
        id: 'imagej', name: 'ImageJ', disc: 'biology', icon: 'microscope',
        about: 'The best-known program for processing and analysing scientific images in biology: microscope measurements, cell counting and gel analysis — free and open source.',
        uses: ['Analysing microscope and tissue images', 'Counting cells and measuring areas', 'Analysing gels and blots', 'Quantitative processing of scientific images'],
        specs: ['البيولوجي', 'ميكروبيولوجي', 'الأنسجة والهستولوجي', 'معامل الأبحاث'],
        requirements: 'Windows / macOS / Linux — free and open source; a Fiji distribution comes loaded with plugins.',
        site: 'https://imagej.net/', siteLabel: 'imagej.net',
        learn: [{ label: 'ImageJ Learn — official walkthroughs with examples', url: 'https://imagej.net/learn/' }],
    },
];


/* ---------- Shared site structure ---------- */

export type Faculty = { id: string; ar: string; en: string; city: string };

export const FACULTIES: Faculty[] = [
    { id: 'boys-cairo', ar: 'علوم بنين', en: 'Science — Boys', city: 'Cairo' },
    { id: 'girls-cairo', ar: 'علوم بنات', en: 'Science — Girls', city: 'Cairo' },
    { id: 'boys-assiut', ar: 'علوم بنين', en: 'Science — Boys', city: 'Assiut' },
    { id: 'girls-assiut', ar: 'علوم بنات', en: 'Science — Girls', city: 'Assiut' },
];

/* Read through the translation layer at render time, so every place that
   prints a year name follows the selected language. */
export const YEAR_NAMES: Record<number, string> = {
    get 1() { return yearLabel(1); },
    get 2() { return yearLabel(2); },
    get 3() { return yearLabel(3); },
    get 4() { return yearLabel(4); },
};
export const TERM_NAMES: Record<number, string> = {
    get 1() { return termLabel(1); },
    get 2() { return termLabel(2); },
};

/* Destination for Contact / Report messages; empty until an official address is set. */
export const CONTACT_EMAIL: string = 'darsh.nassar.cr7@gmail.com';

/* Special programs per faculty. Girls Cairo has three (stated by Mustafa, not from the bylaws). */
const GIRLS_CAIRO_PROGRAMS = ['chem-industrial', 'rad-physics', 'bio-analysis'];
export function programsFor(facultyId: string): Program[] {
    if (facultyId === 'girls-cairo') return GIRLS_CAIRO_PROGRAMS.map((id) => PROGRAMS.find((p) => p.id === id)!).filter(Boolean);
    return PROGRAMS;
}
