/* Scholarships: content model.
   Every entry was read from the programme's own official page on CHECKED.
   Where a detail was not on the official page it is left out or marked as
   "see the official page"; deadlines appear only when the page states them. */

export const CHECKED = '2026-11-29';
export const CHECKED_AR = '29 November 2026';

export type SchId = 'physics' | 'math' | 'chemistry' | 'astromet' | 'geology' | 'zoology' | 'botmicro';
export interface SchSection { id: SchId; ar: string; en: string; icon: string; blurb: string }

export const SCH_SECTIONS: SchSection[] = [
    { id: 'physics', ar: 'الفيزياء', en: 'Physics', icon: 'atom', blurb: 'Master and doctoral scholarships in physics, nuclear physics and theoretical physics.' },
    { id: 'math', ar: 'الرياضيات', en: 'Mathematics', icon: 'sigma', blurb: 'Master scholarships in pure and applied mathematics and modelling.' },
    { id: 'chemistry', ar: 'الكيمياء', en: 'Chemistry', icon: 'flask', blurb: 'Master scholarships in chemistry, theoretical chemistry and computational chemistry.' },
    { id: 'astromet', ar: 'الفلك والأرصاد', en: 'Astronomy and Meteorology', icon: 'planet', blurb: 'Scholarships in astronomy, astrophysics, and atmospheric and Earth sciences.' },
    { id: 'geology', ar: 'الجيولوجيا', en: 'Geology', icon: 'rock', blurb: 'Master scholarships in geology and Earth resources.' },
    { id: 'zoology', ar: 'علم الحيوان', en: 'Zoology', icon: 'paw', blurb: 'Master scholarships in animal science, biodiversity and genomics.' },
    { id: 'botmicro', ar: 'النبات والميكروبيولوجي', en: 'Botany and Microbiology', icon: 'leaf', blurb: 'Scholarships in plant science, crops and microbiology.' },
];

export type SchLevel = 'master' | 'phd' | 'diploma' | 'research';
export const LEVEL_AR: Record<SchLevel, string> = { master: 'Master', phd: 'PhD', diploma: 'Postgraduate diploma', research: 'Research' };

export interface Scholarship {
    id: string;
    /** countries used by the filter chips */
    cc: string[];
    name: string;
    ar: string;
    country: string;
    levels: SchLevel[];
    /** section ids, or 'all' for programmes open to every field */
    fields: SchId[] | 'all';
    coverage: string[];
    eligibility: string[];
    conditions: string[];
    /** only text the official page states; empty means "see the official page" */
    deadline: string;
    status?: string;
    url: string;
    extraUrl?: { label: string; url: string };
}

/* The list itself lives in the database (table `scholarships`, see schStore.ts).
   This file keeps only the structure and the labels the code needs. */

export const COUNTRY_EN: Record<string, string> = {
    "أستراليا": "Australia",
    "أفريقيا (مراكز AIMS)": "Africa (AIMS centres)",
    "ألمانيا وتشيلي": "Germany and Chile",
    "ألمانيا": "Germany",
    "أوروبا": "Europe",
    "أيرلندا": "Ireland",
    "إسبانيا وأوروبا": "Spain and Europe",
    "إسبانيا وفرنسا": "Spain and France",
    "إستونيا والسويد وفرنسا وفنلندا": "Estonia, Sweden, France and Finland",
    "إيطاليا (تريستا)": "Italy (Trieste)",
    "إيطاليا وأوروبا": "Italy and Europe",
    "السعودية": "Saudi Arabia",
    "السويد": "Sweden",
    "الصين": "China",
    "المجر": "Hungary",
    "المملكة المتحدة": "United Kingdom",
    "النمسا": "Austria",
    "الولايات المتحدة": "United States",
    "اليابان": "Japan",
    "بلجيكا وأوروبا": "Belgium and Europe",
    "تركيا": "Turkiye",
    "دولة نامية أخرى غير دولتك": "Another developing country, not your own",
    "سويسرا": "Switzerland",
    "فرنسا وأوروبا": "France and Europe",
    "فرنسا": "France",
    "كندا": "Canada",
    "كوريا الجنوبية": "South Korea",
    "ماليزيا": "Malaysia",
    "هولندا وأوروبا": "Netherlands and Europe",
    "هولندا": "Netherlands",
};


export function sectionById(id: string) { return SCH_SECTIONS.find(s => s.id === id); }
/* The live list, filled from the published rows (see schStore.ts). */
/* Read-only fallback: the same 41 entries the table holds, used only when the table cannot be read.
   Never edited here; the table is the source. */
export const SCHOLARSHIPS: Scholarship[] = [
    {
        id: 'fulbright-ma', cc: ['United States'], name: 'Fulbright Egypt Master\'s Scholarship', ar: 'منحة فولبرايت مصر للماجستير', country: 'United States',
        levels: ['master'], fields: 'all',
        coverage: ['Fully funded for up to two years', 'Monthly stipend, tuition, health insurance and a travel ticket'],
        eligibility: ['An Egyptian citizen resident in Egypt', 'In the sciences, at least a very good grade average', 'English: TOEFL iBT 80, IELTS 6.5, ITP 550 or Duolingo 105 at minimum'],
        conditions: ['Apply through the Fulbright Egypt website'],
        deadline: 'The 2028-2029 call opens in February 2027 (exact dates are not stated on the page)',
        url: 'https://fulbright-egypt.org/program/student/',
    },
    {
        id: 'fulbright-js', cc: ['United States'], name: 'Fulbright Egypt PhD Joint Supervision', ar: 'فولبرايت الإشراف المشترك للدكتوراه', country: 'United States',
        levels: ['phd'], fields: 'all',
        coverage: ['Fully funded (see the programme page for the allowance details)'],
        eligibility: ['A student enrolled in a PhD programme at an Egyptian university', 'A co-supervisor at a US university'],
        conditions: ['A research stay in the US for a set period, then a return to finish the PhD in Egypt'],
        deadline: '', url: 'https://fulbright-egypt.org/program/js/',
    },
    {
        id: 'gates-cambridge', cc: ['United Kingdom'], name: 'Gates Cambridge Scholarship', ar: 'منحة جيتس كامبريدج', country: 'United Kingdom',
        levels: ['phd', 'master'], fields: 'all',
        coverage: ['Covers the full cost of study at Cambridge', 'Living allowance, plus optional extra funding (conference attendance, children\'s allowance)'],
        eligibility: ['A citizen of any country outside the UK', 'Study at the University of Cambridge: PhD, MLitt or a one-year master\'s'],
        conditions: ['Does not cover lab and equipment fees (the department covers those)'],
        deadline: '', url: 'https://www.gatescambridge.org/programme/the-scholarship/',
        extraUrl: { label: 'Application conditions', url: 'https://www.gatescambridge.org/apply/eligibility/' },
    },
    {
        id: 'chevening', cc: ['United Kingdom'], name: 'Chevening Scholarships', ar: 'منحة شيفنينج', country: 'United Kingdom',
        levels: ['master'], fields: 'all',
        coverage: ['Tuition fees', 'Monthly stipend', 'An economy return ticket, arrival and departure allowance and the visa cost'],
        eligibility: ['A one-year master\'s', 'Two years of work experience (2,800 hours)', 'Return to your country for two years after the scholarship'],
        conditions: ['The Egypt page lists country-specific conditions and dates'],
        deadline: '', status: 'The 2027-2028 application round is currently closed',
        url: 'https://www.chevening.org/scholarship/egypt/',
        extraUrl: { label: 'What the scholarship covers', url: 'https://www.chevening.org/faqs/what-does-a-chevening-scholarship-cover/' },
    },
    {
        id: 'swiss-esks', cc: ['Switzerland'], name: 'Swiss Government Excellence Scholarships', ar: 'المنحة الممتازة للحكومة السويسرية', country: 'Switzerland',
        levels: ['phd', 'research'], fields: 'all',
        coverage: ['CHF 2,450 per month', 'PhD up to 36 months, or research up to 12 months'],
        eligibility: ['Hold a master\'s degree', 'Aged 35 or under', 'Egypt is among the participating countries'],
        conditions: ['There are no master\'s scholarships under this programme for Egypt', 'Deadlines vary by country (see the embassy page)'],
        deadline: '', url: 'https://www.sbfi.admin.ch/en/swiss-government-excellence-scholarships',
        extraUrl: { label: 'Swiss embassy page in Egypt', url: 'https://www.schweiz-aegypten.eda.admin.ch/en/scholarships' },
    },
    {
        id: 'eiffel', cc: ['France'], name: 'Eiffel Excellence Scholarship', ar: 'منحة إيفل للتميز', country: 'France',
        levels: ['master', 'phd'], fields: 'all',
        coverage: ['A French government scholarship (amounts are in the official programme schedule)'],
        eligibility: ['Master\'s: aged 29 or under', 'PhD: aged 35 or under'],
        conditions: ['The student does not apply: nomination comes from the French institution that admitted you'],
        deadline: 'Institutions\' nomination deadline for the 2027 round: 6 January 2027',
        url: 'https://www.campusfrance.org/en/france-excellence-eiffel-scholarship-program',
        extraUrl: { label: '2027 programme schedule (PDF)', url: 'https://www.campusfrance.org/system/files/medias/documents/2026-10/reglementation_bourse_eiffel_2027_EN.pdf' },
    },
    {
        id: 'si-global', cc: ['Sweden'], name: 'Swedish Institute Scholarships for Global Professionals', ar: 'منحة المعهد السويدي للمهنيين', country: 'Sweden',
        levels: ['master'], fields: 'all',
        coverage: ['Fully funded: full tuition fees', 'SEK 12,000 per month', 'SEK 15,000 for travel'],
        eligibility: ['Egypt is among the eligible countries', 'A master\'s in fields including STEM', '3,000 hours of work experience before February 2027'],
        conditions: ['Two steps: apply to the university first, then the Swedish Institute portal'],
        deadline: 'University application: 16 October 2026 to 15 January 2027. Institute portal: 8 to 24 February 2027 (14:59 CET). Results 22 April 2027',
        url: 'https://si.se/en/apply/scholarships/swedish-institute-scholarships-for-global-professionals/',
    },
    {
        id: 'stipendium-hungaricum', cc: ['Hungary'], name: 'Stipendium Hungaricum', ar: 'المنحة المجرية', country: 'Hungary',
        levels: ['master', 'phd'], fields: 'all',
        coverage: ['Tuition-free study', 'Master\'s: HUF 43,700 per month', 'Free accommodation or HUF 40,000 per month, and health insurance'],
        eligibility: ['Egypt is among the sending countries in the 2026/27 call'],
        conditions: ['The official site announced on 26 November 2026 that the 2027/28 application will open soon (no date). The amounts above are from the 2026/27 call', 'PhD has a separate call'],
        deadline: '', url: 'https://stipendiumhungaricum.hu/wp-content/uploads/2025/10/BA_MA_OTM_Call_for_Applications_2026_27.pdf',
        extraUrl: { label: 'PhD call 2026/27 (PDF)', url: 'https://stipendiumhungaricum.hu/wp-content/uploads/2025/10/PhD_Call_for_Applications_2026_27.pdf' },
    },
    {
        id: 'turkiye', cc: ['Turkiye'], name: 'Turkiye Scholarships (YTB)', ar: 'منحة تركيا', country: 'Turkiye',
        levels: ['master', 'phd'], fields: 'all',
        coverage: ['Placement at a university and department', 'Tuition, accommodation and health insurance', 'One year of Turkish language, and a travel ticket once at the start and once at graduation', 'Monthly stipend: master\'s TRY 9,500, PhD TRY 13,000 (amounts per the page)'],
        eligibility: ['Grade and language conditions vary by programme (see the official page)'],
        conditions: ['Apply through the TBBS system'],
        deadline: 'The annual application window: 10 January to 20 February (per the page)',
        url: 'https://www.turkiyeburslari.gov.tr/fulltimeprograms',
    },
    {
        id: 'daad-stem', cc: ['Germany'], name: 'DAAD Study Scholarships for STEM Disciplines', ar: 'منح DAAD لماجستير العلوم والتقنية', country: 'Germany',
        levels: ['master'], fields: 'all',
        coverage: ['EUR 992 per month', 'Health, accident and liability insurance', 'A travel allowance (on request)', 'A yearly study allowance of EUR 460', 'Does not cover tuition: the master\'s programme must be fee-free'],
        eligibility: ['High-achieving students from developing and emerging countries (Egypt\'s presence on the list is not documented here, see the page)', 'A full-time master\'s in mathematics, computer science, natural sciences or engineering at a German state university', 'Last degree no more than about 6 years ago', 'Not open to applicants who already hold a master\'s'],
        conditions: ['Funding runs 10 to 24 months depending on programme length', 'The student is responsible for applying for admission to the German university', 'Apply through the DAAD portal'],
        deadline: 'Updated yearly. Check the scholarship database for the current round\'s date',
        url: 'https://www2.daad.de/deutschland/stipendium/datenbank/en/21148-scholarship-database/?detail=57742130',
    },
    {
        id: 'daad-master', cc: ['Germany'], name: 'DAAD Study Scholarships: Master Studies, All Disciplines', ar: 'منح DAAD للماجستير في كل التخصصات', country: 'Germany',
        levels: ['master'], fields: 'all',
        coverage: ['EUR 992 per month', 'Health insurance, travel allowance and German language support'],
        eligibility: ['You must have finished your bachelor\'s before the funding starts', 'DAAD\'s general page says master\'s scholarships are aimed mainly at citizens of industrialised countries, so Egyptian eligibility is unconfirmed and needs checking in the scholarship database'],
        conditions: ['The current round funds from October 2027 for 10 to 24 months'],
        deadline: '', status: 'The 2027 round deadline was 30 October 2026 and has passed. The next round is set yearly',
        url: 'https://www2.daad.de/deutschland/stipendium/datenbank/en/21148-scholarship-database?detail=50026200',
    },
    {
        id: 'daad-phd', cc: ['Germany'], name: 'DAAD Doctoral Programmes in Germany', ar: 'منح DAAD للدكتوراه في ألمانيا', country: 'Germany',
        levels: ['phd'], fields: 'all',
        coverage: ['EUR 1,400 per month', 'Health, accident and liability insurance', 'A travel allowance (on request)', 'A yearly research allowance of EUR 460'],
        eligibility: ['A master\'s with an above-average grade (or a bachelor\'s in exceptional cases)', 'Last degree no more than about 6 years ago', 'Not resident in Germany for more than 15 months at the deadline'],
        conditions: ['Up to 4 years (3 years first, then a possible extension)', 'A doctoral project under supervision, or a structured doctoral programme', 'DAAD\'s general page says full doctoral scholarships are offered to most countries, especially developing and emerging ones'],
        deadline: 'Applications from 1 June until the deadline stated in the scholarship database (updated yearly)',
        url: 'https://www2.daad.de/deutschland/stipendium/datenbank/en/21148-scholarship-database/?detail=57135739',
        extraUrl: { label: 'DAAD scholarships overview', url: 'https://www.daad.de/en/studying-in-germany/scholarships/daad-scholarships/' },
    },
    {
        id: 'daad-research', cc: ['Germany'], name: 'DAAD Research Grants in Germany', ar: 'منح DAAD للبحث في ألمانيا', country: 'Germany',
        levels: ['research'], fields: 'all',
        coverage: ['EUR 1,400 per month', 'Health insurance and a travel allowance (on request if the stay is over 6 months)'],
        eligibility: ['A doctoral student outside Germany, or a PhD holder from the last 4 years or less', 'A research project agreed with an academic supervisor in Germany'],
        conditions: ['Doctoral students: 2 to 12 months. Postdocs: 2 to 6 months', 'Not for those doing the whole PhD at a German university'],
        deadline: 'Updated yearly. Check the scholarship database',
        url: 'https://www2.daad.de/deutschland/stipendium/datenbank/en/21148-scholarship-database.pdf?detail=57742121',
    },
    {
        id: 'ernst-mach', cc: ['Austria'], name: 'Ernst Mach Grant (worldwide)', ar: 'منحة إرنست ماخ', country: 'Austria',
        levels: ['phd', 'research'], fields: 'all',
        coverage: ['A research grant of 1 to 9 months at an Austrian university (the amount is not stated on the page we read, see the official page)', 'The FAQ warns the grant may not cover all costs'],
        eligibility: ['Doctoral students, graduates and postdocs from universities outside Austria, in all disciplines', 'Aged up to 35', 'Not for regular students at Austrian universities'],
        conditions: ['No extensions', 'A separate supplementary programme for universities of applied sciences for students from outside Europe (deadline 1 February 2027)'],
        deadline: '1 December 2026 at 23:59 CET (for stays in the 2027/28 academic year)',
        url: 'https://oead.at/en/study-research-teaching/overview-grants-and-scholarships/ernst-mach-grant/faq-ernst-mach-grant-worldwide',
        extraUrl: { label: 'OeAD announcement for 2027/28 scholarships', url: 'https://oead.at/en/news/article/2026/09/oead-scholarship-programmes-and-further-grants-to-austria-for-2027-28' },
    },
    {
        id: 'gks', cc: ['South Korea'], name: 'Global Korea Scholarship (GKS) Graduate Degrees', ar: 'المنحة الكورية العالمية للدراسات العليا', country: 'South Korea',
        levels: ['master', 'phd'], fields: 'all',
        coverage: ['A flight ticket', 'Korean language training', 'Tuition fees', 'A monthly stipend'],
        eligibility: ['Aged under 40', 'A bachelor\'s or a master\'s', 'An average of at least 80% in the last stage of study'],
        conditions: ['A two-year master\'s and a three-year PhD, after one year of language', 'Apply through the embassy track or the university track (see the page)', 'Egypt\'s participation in the embassy track and its details are not documented here'],
        deadline: 'The official page states the application window in months only (February to March) without an exact date',
        url: 'https://www.studyinkorea.go.kr/en/plan/scholarship.do',
    },
    {
        id: 'mext', cc: ['Japan'], name: 'Japanese Government (MEXT) Scholarship: Research Students', ar: 'منحة الحكومة اليابانية (مونبوكاغاكوشو) لطلاب الأبحاث', country: 'Japan',
        levels: ['master', 'phd', 'research'], fields: 'all',
        coverage: ['JPY 143,000 to 145,000 per month', 'A tuition waiver', 'A return flight ticket', 'Up to 6 months of Japanese language training where needed'],
        eligibility: ['Aged under 35', 'Eligible for admission to a master\'s or PhD at a Japanese university', 'Qualifying exams in Japanese and English when nominated through the embassy'],
        conditions: ['Nomination through the Japanese embassy in your country or through the university', 'Application details and dates are set by the Japanese embassy in Cairo (not documented here)'],
        deadline: '', url: 'https://www.studyinjapan.go.jp/en/planning/scholarships/mext-scholarships/',
        extraUrl: { label: '2027 application guide for research students (PDF)', url: 'https://www.studyinjapan.go.jp/en/_mt/2026/04/01-2027_Research_Guidelines_E.pdf' },
    },
    {
        id: 'kaust', cc: ['Saudi Arabia'], name: 'KAUST Fellowship (MS and PhD)', ar: 'زمالة جامعة الملك عبد الله (كاوست)', country: 'Saudi Arabia',
        levels: ['master', 'phd'], fields: 'all',
        coverage: ['Full tuition fees', 'An annual stipend of USD 20,000 for the master\'s and 25,000 to 30,000 for the PhD', 'Basic housing, health insurance and relocation costs'],
        eligibility: ['A bachelor\'s in a related field for the master\'s, and a master\'s for the PhD', 'A GPA of at least 3.0 out of 4', 'Proof of English', 'Aged at least 18'],
        conditions: ['Every admitted student receives the fellowship automatically (may not include those with external funding)', 'Available specialisations are on the university site'],
        deadline: 'Fall 2027 (MS, MS/PhD and PhD): 3 January 2027 (the schedule is approximate and may change)',
        url: 'https://admissions.kaust.edu.sa/fees-funding',
        extraUrl: { label: 'Admission timelines', url: 'https://admissions.kaust.edu.sa/how-to-apply/admission-timelines' },
    },
    {
        id: 'australia-awards', cc: ['Australia'], name: 'Australia Awards Scholarships (Africa)', ar: 'منح أستراليا (أفريقيا)', country: 'Australia',
        levels: ['master'], fields: 'all',
        coverage: ['Full tuition fees', 'A contribution to living costs', 'A preparatory academic programme', 'Overseas student health cover for the whole scholarship'],
        eligibility: ['Egypt is among the eligible African countries', 'Aged at least 25 on 1 February 2027', 'At least 5 years of work experience after graduation in the field of study, and employed at the time of application', 'Not holding a master\'s'],
        conditions: ['A master\'s by study at an Australian university', 'Priority fields: agriculture and food security, climate change, foreign policy, gender and disability, mining and energy'],
        deadline: '', status: 'The 2027 intake call closed on 30 April 2026. The official page refers 2027 dates to the local contact',
        url: 'https://www.dfat.gov.au/sites/default/files/australia-awards-africa-information-for-intake.pdf',
        extraUrl: { label: 'Eligible countries', url: 'https://www.dfat.gov.au/people-to-people/australia-awards/participating-countries' },
    },
    {
        id: 'nl-scholarship', cc: ['Netherlands'], name: 'NL Scholarship', ar: 'منحة هولندا NL', country: 'Netherlands',
        levels: ['master'], fields: 'all',
        coverage: ['EUR 5,000 in the first year. Not a full fee scholarship (partial support)'],
        eligibility: ['A nationality outside the European Economic Area', 'Applying for a full-time master\'s (or bachelor\'s) at a participating Dutch university', 'Not holding a degree from a Dutch institution', 'The university\'s own conditions'],
        conditions: ['Funded by the Dutch Ministry of Education and participating universities'],
        deadline: 'The 2027-2028 application round is open. The date is set by each university (not stated on the page)',
        url: 'https://www.studyinnl.org/finances/nl-scholarship',
    },
    {
        id: 'malaysia-mis', cc: ['Malaysia'], name: 'Malaysia International Scholarship (MIS)', ar: 'المنحة الماليزية الدولية', country: 'Malaysia',
        levels: ['master', 'phd'], fields: 'all',
        coverage: ['Tuition fees paid directly to the university', 'A monthly stipend of MYR 1,500', 'Travel and accommodation are not covered'],
        eligibility: ['Egypt is among the eligible countries for 2026/2027', 'Aged up to 40 for the master\'s and 45 for the PhD', 'Master\'s: a GPA of 3.0 or a 2nd Class Upper in the bachelor\'s. PhD: a GPA of 3.0 or excellent results in the master\'s', 'IELTS 6.0 or above (or equivalent per the guidelines)'],
        conditions: ['Full-time study only, any accredited programme, with priority for fields named in the guidelines', 'No obligation to work in Malaysia after graduation'],
        deadline: '', status: 'The 2026/2027 application window ran from 4 March to 3 April 2026 and has closed. The next round\'s date is not announced yet',
        url: 'https://biasiswa.mohe.gov.my/INTER/doc/MIS/FAQ%20MIS%202026.pdf',
        extraUrl: { label: '2026 scholarship guidelines (PDF)', url: 'https://biasiswa.mohe.gov.my/INTER/doc/MIS/Guidelines%20MIS%202026.pdf' },
    },
    {
        id: 'ireland-goi-ies', cc: ['Ireland'], name: 'Government of Ireland International Education Scholarship', ar: 'منحة الحكومة الأيرلندية للتعليم الدولي', country: 'Ireland',
        levels: ['master', 'phd', 'diploma'], fields: 'all',
        coverage: ['EUR 10,000 for one academic year as a contribution to costs and living', 'A fee waiver at the host university (per the call text)', 'Partial support, not a full scholarship'],
        eligibility: ['Normally resident outside the EU, Switzerland and the UK', 'You must already hold an offer of a place on a full-time master\'s, postgraduate diploma or PhD at an eligible Irish institution'],
        conditions: ['Applying for admission is separate from applying for the scholarship', 'No extension beyond one year (the university may extend the fee waiver)'],
        deadline: '', status: 'The 2026 call closed on 12 March 2026. The 2027 call date is not stated on the page',
        url: 'https://hea.ie/policy/internationalisation/goi-ies/',
        extraUrl: { label: '2026 call document (PDF)', url: 'https://hea.ie/assets/uploads/2026/01/2026-GOI-IES-Call-Document.pdf' },
    },
    {
        id: 'ictp-step', cc: ['Italy (Trieste)'], name: 'ICTP/IAEA Sandwich Training Educational Programme (STEP)', ar: 'برنامج STEP للدكتوراه (ICTP والوكالة الدولية للطاقة الذرية)', country: 'Italy (Trieste)',
        levels: ['phd'], fields: ['physics', 'math', 'astromet'],
        coverage: ['A fellowship funding a 3-month visit each year for up to 3 consecutive years, with the PhD awarded by your home university (the amount is not stated on the page)'],
        eligibility: ['A doctoral student registered at a university in a developing country (Egypt\'s inclusion is not documented here)', 'A thesis project proposed by the student and their supervisor at home', 'IAEA funding requires your country to be a member and an official endorsement from it', 'ICTP fields: condensed matter and statistical physics, high energy and cosmology, mathematics, Earth system physics'],
        conditions: ['Apply online, then the supervisor completes the second part', 'An English language certificate is required'],
        deadline: '', url: 'https://www.ictp.it/opportunity/ictpiaea-sandwich-training-education-programme',
    },
    {
        id: 'eso-studentship', cc: ['Germany and Chile'], name: 'ESO Studentship Programme', ar: 'برنامج طلاب الدكتوراه في المرصد الأوروبي الجنوبي', country: 'Germany and Chile',
        levels: ['phd'], fields: ['astromet'],
        coverage: ['A training period of one to two years at the observatory site in Germany or Chile. The page says these are not three-year funded PhD positions (the stipend amount is not stated on the page)'],
        eligibility: ['Enrolled in a PhD programme at a university', 'Priority for students from observatory member states, but not required'],
        conditions: ['You apply to a specific advertised project'],
        deadline: 'Two deadlines a year: 20 April and 20 October', url: 'https://eso.org/sci/activities/fellowships-and-studentships/FeSt-overview/ESOstudentship.html',
    },
    {
        id: 'twas-fellowship', cc: ['Another developing country, not your own'], name: 'TWAS Fellowships for Research and Advanced Training', ar: 'زمالات TWAS للبحث والتدريب المتقدم', country: 'Another developing country, not your own',
        levels: ['research'], fields: 'all',
        coverage: ['An economy travel ticket and a living contribution of at most USD 300 per month. TWAS does not cover other costs'],
        eligibility: ['At least a master\'s in any natural science', 'A citizen of a developing country employed at a research institution in a developing country (Egypt\'s inclusion is not documented here)', 'No age limit, with priority for early-career researchers'],
        conditions: ['3 to 12 months at a research institution in another developing country', 'Chinese Academy of Sciences institutes are not eligible as hosts'],
        deadline: '', status: 'Applications are currently closed per the page. The yearly deadline stated in the conditions: early October',
        url: 'https://twas.org/opportunity/twas-fellowships-research-and-advanced-training',
    },
    {
        id: 'each', cc: ['Estonia, Sweden, France and Finland'], name: 'EACH Excellence in Analytical Chemistry (Erasmus Mundus)', ar: 'ماجستير الكيمياء التحليلية', country: 'Estonia, Sweden, France and Finland',
        levels: ['master'], fields: ['chemistry'],
        coverage: ['Erasmus Mundus scholarships, fee-waiver places and fee-paying places (details on the programme\'s scholarships and fees page)'],
        eligibility: ['A two-year joint master\'s taught in English (detailed admission conditions are on the programme\'s admission page and I have not verified them)'],
        conditions: ['Universities: Tartu, Uppsala, Lyon 1, Abo Akademi'],
        deadline: '5 November 2026 to 5 January 2027', url: 'https://each.ut.ee/EACH/apply-for-the-each-programme-intake-2027/',
    },
    {
        id: 'sucat', cc: ['Europe'], name: 'SuCat Sustainable Catalysis (Erasmus Mundus)', ar: 'ماجستير الحفز المستدام', country: 'Europe',
        levels: ['master'], fields: ['chemistry'],
        coverage: ['An Erasmus Mundus scholarship (the amount is not stated on the application page)'],
        eligibility: ['A bachelor\'s of at least 180 credits in chemistry, biochemistry, biotechnology, chemical engineering, pharmaceutical sciences or applied chemistry', 'Good English'],
        conditions: ['The page notes the competition is very high'],
        deadline: 'Until 19 February 2027', url: 'https://www.master-sucat.eu/how-to-apply/',
    },
    {
        id: 'groundwatch', cc: ['Netherlands and Europe'], name: 'GroundwatCh Groundwater and Global Change (Erasmus Mundus)', ar: 'ماجستير المياه الجوفية والتغير العالمي', country: 'Netherlands and Europe',
        levels: ['master'], fields: ['geology'],
        coverage: ['Full coverage of participation costs and insurance', 'EUR 1,400 per month for living, travel and setup across two years', 'Around 15 scholarships a year'],
        eligibility: ['A two-year joint master\'s (detailed bachelor\'s conditions are on the admission page and I have not verified them)', 'Anyone who has already held an Erasmus Mundus master\'s scholarship cannot apply for another'],
        conditions: ['There is no separate scholarship application: you select the Erasmus Mundus scholarship in the form'],
        deadline: 'For non-European applicants: 3 January 2027', url: 'https://www.groundwatermaster.eu/scholarships',
    },
    {
        id: 'membiomed', cc: ['France and Europe'], name: 'MemBioMed Erasmus Mundus Joint Master', ar: 'ماجستير بيولوجيا الأغشية والطب الحيوي', country: 'France and Europe',
        levels: ['master'], fields: ['botmicro', 'zoology'],
        coverage: ['Erasmus Mundus scholarships available to all nationalities (the amount is not stated on the application page)'],
        eligibility: ['A science bachelor\'s in biology or life sciences with advanced courses in cell biology, biochemistry, genetics and molecular biology, at least 180 credits', 'Graduated in 2023 or later', 'A cumulative average of at least 65% of the maximum grade', 'An official English language certificate'],
        conditions: ['CV in Europass format only', 'Documents after the deadline are not accepted'],
        deadline: 'For non-European countries: 28 February 2027', url: 'https://life.univ-cotedazur.eu/international/membiomed/how-to-apply',
    },
    {
        id: 'murcs', cc: ['Europe'], name: 'MUrCS Urban Climate and Sustainability (Erasmus Mundus)', ar: 'ماجستير المناخ الحضري والاستدامة', country: 'Europe',
        levels: ['master'], fields: ['astromet'],
        coverage: ['An Erasmus Mundus scholarship (the amount is not stated on the conditions page)'],
        eligibility: ['A bachelor\'s in a field related to urban climate or sustainability', 'Two years of full-time work experience after the degree', 'IELTS 6.5, TOEFL or C1'],
        conditions: ['Close to atmospheric science, but more planning and sustainability than pure meteorology'],
        deadline: '15 January 2027', url: 'https://murcs.eu/how-to-apply/eligibility/',
    },
    {
        id: 'csc', cc: ['China'], name: 'Chinese Government Scholarship (CSC)', ar: 'المنحة الحكومية الصينية', country: 'China',
        levels: ['master', 'phd'], fields: 'all',
        coverage: ['Details are in the official conditions file on campuschina.org'],
        eligibility: ['Apply online through campuschina.org', 'A preliminary acceptance letter from at least one Chinese university', 'Master\'s and PhD taught in Chinese require HSK-4'],
        conditions: ['Check Egypt\'s application dates with the Chinese embassy'],
        deadline: '', status: 'Egypt\'s deadline is not documented. The attached official announcement comes from the Chinese embassy in the Maldives for the 2027/2028 round and is a reference for the general procedure', url: 'https://mv.china-embassy.gov.cn/eng/sgsd/202610/t20261025_12046428.htm',
    },
    {
        id: 'ictp-pgd', cc: ['Italy (Trieste)'], name: 'ICTP Postgraduate Diploma Programme', ar: 'دبلوم الدراسات العليا في ICTP', country: 'Italy (Trieste)',
        levels: ['diploma'], fields: ['physics', 'math', 'astromet'],
        coverage: ['Tuition-free study', 'Around 10 scholarships per field covering travel and living costs'],
        eligibility: ['A master\'s or equivalent, or an outstanding bachelor\'s', 'Usually aged under 28'],
        conditions: ['One year', 'Fields: high energy and cosmology, condensed matter, Earth system physics, mathematics, quantitative life sciences'],
        deadline: '28 February 2027', url: 'https://www.ictp.it/opportunity/ictp-postgraduate-diploma-programme',
        extraUrl: { label: 'Call for applications announcement', url: 'https://www.ictp.it/news/2026/11/call-applications-postgraduate-diploma-programme' },
    },
    {
        id: 'psi', cc: ['Canada'], name: 'Perimeter Scholars International', ar: 'برنامج بيريميتر الدولي', country: 'Canada',
        levels: ['master'], fields: ['physics'],
        coverage: ['An MSc in Physics from the University of Waterloo', 'Full scholarships: tuition, housing, meals, stipend, insurance and travel'],
        eligibility: ['A physics degree is not a strict requirement per the FAQ'],
        conditions: ['Scholarships cover up to all admitted students'],
        deadline: '24 January 2027', url: 'https://perimeterinstitute.ca/training/masters-program/psi-financial-support',
    },
    {
        id: 'nucphys', cc: ['Spain and France'], name: 'Erasmus Mundus Master in Nuclear Physics', ar: 'ماجستير إيراسموس موندوس في الفيزياء النووية', country: 'Spain and France',
        levels: ['master'], fields: ['physics'],
        coverage: ['A two-year programme (120 credits)', 'Participation cost EUR 18,000 for the whole programme, and the scholarship amount is not stated on the page (see the official page)'],
        eligibility: ['See the admission conditions on the application page'],
        conditions: ['The 2027-2029 intake is the eleventh'],
        deadline: 'Per the FAQ: the call opens in autumn 2026 and closes at the end of the year',
        url: 'https://emm-nucphys.eu/en/application-admission/application-procedure',
        extraUrl: { label: 'Fees and funding', url: 'https://www.emm-nucphys.eu/en/application-admission/fees-funding' },
    },
    {
        id: 'intermaths', cc: ['Italy and Europe'], name: 'InterMaths Erasmus Mundus Joint Master', ar: 'ماجستير إنترماثس إيراسموس موندوس', country: 'Italy and Europe',
        levels: ['master'], fields: ['math'],
        coverage: ['18 full scholarships', 'EUR 1,400 per month', 'Participation cost EUR 33,600'],
        eligibility: ['A bachelor\'s in mathematics, applied mathematics, physics, engineering or similar with a strong mathematical background', 'One application covers three master\'s programmes'],
        conditions: ['Anyone who has previously held an Erasmus Mundus master\'s scholarship cannot apply for a second one'],
        deadline: '17 February 2027 at 1 pm CET',
        url: 'https://www.intermaths.eu/erasmus-mundus/apply',
    },
    {
        id: 'mathsdisc', cc: ['Europe'], name: 'MATHS-DISC Erasmus Mundus Joint Master', ar: 'ماجستير ماثس ديسك إيراسموس موندوس', country: 'Europe',
        levels: ['master'], fields: ['math'],
        coverage: ['Around 15 Erasmus Mundus scholarships and 4 for target regions each year', 'EUR 1,400 per month for 24 months', 'No fees, with full insurance'],
        eligibility: ['A bachelor\'s of at least 180 credits in mathematics or a nearby field (physics, engineering, computing, economics, statistics) with a strong mathematical background'],
        conditions: ['Scholarships are awarded in order of admission, with geographic and gender balance in mind'],
        deadline: 'Opens 16 December 2026 and closes 26 February 2027 at 17:00 CET',
        url: 'https://www.mathsdisc.eu/study-programme/scholarships-maths-master-degree/',
        extraUrl: { label: 'How to apply', url: 'https://www.mathsdisc.eu/admission/how-to-apply/' },
    },
    {
        id: 'aims', cc: ['Africa (AIMS centres)'], name: 'AIMS Structured Master\'s in Mathematical Sciences', ar: 'ماجستير AIMS في العلوم الرياضية', country: 'Africa (AIMS centres)',
        levels: ['master'], fields: ['math'],
        coverage: ['Full scholarships for African students: travel, housing and stipend, with no tuition fees'],
        eligibility: ['A four-year degree in mathematics or a science with substantial mathematical content', 'Egyptian eligibility specifically is not documented, see the page'],
        conditions: ['August intake: apply by 31 March. January intake: by 31 October. Applications open on 1 December'],
        deadline: '', url: 'https://aims.ac.za/faqs/',
    },
    {
        id: 'tccm', cc: ['Europe'], name: 'TCCM Erasmus Mundus Master', ar: 'ماجستير الكيمياء النظرية والحسابية', country: 'Europe',
        levels: ['master'], fields: ['chemistry', 'physics'],
        coverage: ['15 fully funded scholarships a year', 'Registration fees, health insurance and a living allowance of EUR 1,400 per month'],
        eligibility: ['A bachelor\'s, or a final-year student, in chemistry, physics or materials science', 'Other specialisations are accepted with bridging courses', 'A language certificate: IELTS 6.5 or equivalent; a degree taught in English is exempt'],
        conditions: ['Anyone who has previously held an Erasmus Mundus master\'s scholarship is not eligible'],
        deadline: 'The application window runs from November to February (the exact closing date is not stated on the page)',
        url: 'https://www.emtccm.org/scholarships/',
        extraUrl: { label: 'Erasmus Mundus scholarship conditions', url: 'https://www.emtccm.org/scholarship-call/' },
    },
    {
        id: 'mass', cc: ['Europe'], name: 'MASS Erasmus Mundus Astrophysics and Space Science', ar: 'ماجستير الفيزياء الفلكية وعلوم الفضاء', country: 'Europe',
        levels: ['master'], fields: ['astromet'],
        coverage: ['An Erasmus Mundus scholarship: participation costs, insurance and EUR 1,400 per month'],
        eligibility: ['See the official page'],
        conditions: ['A new call for funding is planned in 2027'],
        deadline: '', status: 'Not accepting applications at the moment because of a funding shortfall',
        url: 'https://www.master-mass.eu/call-for-applications/',
    },
    {
        id: 'emerald', cc: ['Belgium and Europe'], name: 'EMerald Erasmus Mundus in Georesources Engineering', ar: 'ماجستير هندسة الموارد الأرضية', country: 'Belgium and Europe',
        levels: ['master'], fields: ['geology'],
        coverage: ['An Erasmus Mundus scholarship (its value is not confirmed on the FAQ page)'],
        eligibility: ['An engineering bachelor\'s with geology basics (3 years or 180 credits), or mining, chemical, geological or minerals engineering, or a master\'s in geology', 'At least 22.5 credits of university mathematics is required'],
        conditions: ['The programme awards an engineering diploma'],
        deadline: 'Scholarship: 28 February 2027. Non-EU self-funded: 30 April 2027',
        url: 'https://www.emerald.uliege.be/faqs/',
    },
    {
        id: 'emabg', cc: ['Europe'], name: 'EMABG Animal Biodiversity and Genomics', ar: 'ماجستير التنوع الحيوي الحيواني والجينوميات', country: 'Europe',
        levels: ['master'], fields: ['zoology'],
        coverage: ['Erasmus Mundus scholarships (see the scholarships page for their value and structure)'],
        eligibility: ['A bachelor\'s of at least 180 credits in animal science', 'IELTS Academic 7 (6.5 in speaking) or TOEFL iBT 92 (23 in speaking)'],
        conditions: ['The third intake'],
        deadline: '15 September 2026 to 15 January 2027',
        url: 'https://www.emabg.eu/application/admission-requirements/',
        extraUrl: { label: 'Scholarships page', url: 'https://www.emabg.eu/scholarships/' },
    },
    {
        id: 'planthealth', cc: ['Spain and Europe'], name: 'PlantHealth Erasmus Mundus Master', ar: 'ماجستير صحة النبات وأنظمة المحاصيل المستدامة', country: 'Spain and Europe',
        levels: ['master'], fields: ['botmicro'],
        coverage: ['Erasmus Mundus scholarships are available (the value is not stated on the announcement page)'],
        eligibility: ['See the official page'],
        conditions: ['Intake 12 (2027-2029)'],
        deadline: '1 October 2026 to 31 December 2026',
        url: 'https://planthealth.upv.es/web/news/first_call_for_applications_master_intake_12_2027_2029/',
    },
];

let CURRENT: Scholarship[] = SCHOLARSHIPS;
export function setScholarships(list: Scholarship[]) { CURRENT = list; }
export function currentScholarships() { return CURRENT; }
export function forSection(id: SchId) { return CURRENT.filter(s => Array.isArray(s.fields) && s.fields.includes(id)); }
export function openToAll() { return CURRENT.filter(s => s.fields === 'all'); }

export interface CountryNote { country: string; countryAr: string; text: string; textAr: string; url: string }
/** Official findings that a country has no scholarship open to Egyptians, so nobody wastes time. */
export const COUNTRY_NOTES: CountryNote[] = [
    { country: 'Finland', countryAr: 'فنلندا', text: 'There are no Finnish government scholarships for bachelor\'s or master\'s study. Some universities offer their own fee waivers, and any claim of fully funded Finnish government scholarships is misleading according to the official site.', textAr: 'فنلندا مفيش منح حكومية فنلندية للبكالوريوس أو الماجستير. بعض الجامعات بتقدم إعفاءات من مصاريفها، وأي كلام عن منح حكومية فنلندية كاملة التمويل مضلل حسب الموقع الرسمي.', url: 'https://www.studyinfinland.fi/news-events/scholarship-facts' },
    { country: 'Italy (Invest Your Talent)', countryAr: 'إيطاليا (Invest Your Talent)', text: 'The Italian embassy scholarship in Cairo (9 months) covers only advanced engineering and technology programmes, architecture and economics, and does not include the basic sciences. The 2026 round deadline was 11 May 2026 and has passed.', textAr: 'منحة السفارة الإيطالية في القاهرة (9 شهور) بتغطي برامج الهندسة والتكنولوجيا المتقدمة والعمارة والاقتصاد بس، ومش من ضمنها العلوم الأساسية. الموعد النهائي لدورة 2026 كان 11 مايو 2026 وعدّى.', url: 'https://ambilcairo.esteri.it/it/news/dall_ambasciata/2026/04/invest-your-talent-in-italy-applications-open-deadline-may-11th/' },
    { country: 'Norway', countryAr: 'النرويج', text: 'The Norwegian government does not offer individual scholarships to degree students. What is available to students of any country is only the joint Erasmus Mundus scholarships, which are in the list above.', textAr: 'الحكومة النرويجية مش بتقدم منح فردية لطلاب الدرجات العلمية. اللي متاح لأي طالب من أي بلد هو منح Erasmus Mundus المشتركة بس، وهي موجودة في القائمة فوق.', url: 'https://studyinnorway.no/scholarships-degree-students' },
    { country: 'Czechia', countryAr: 'التشيك', text: 'Czech government scholarships for developing countries in 2027/2028 are limited to 13 countries and Egypt is not among them.', textAr: 'منح الحكومة التشيكية للدول النامية 2027/2028 محصورة في 13 دولة ومصر مش من ضمنهم.', url: 'https://profesnirozvoj.msmt.gov.cz/media/wp-content/uploads/2026/08/FAQ_2026-1.pdf' },
    { country: 'Poland', countryAr: 'بولندا', text: 'The Banach (NAWA) master\'s programme for 2026/27 is limited to a list of countries that does not include Egypt.', textAr: 'برنامج Banach (NAWA) للماجستير 2026/27 محصور في قائمة دول مش من ضمنها مصر.', url: 'https://nawa.gov.pl/en/students/foreign-students/the-banach-scholarship-programme/information-for-applicants' },
];

export function countriesOf(list: Scholarship[]): { name: string; n: number }[] {
    const m = new Map<string, number>();
    for (const s of list) for (const c of s.cc) m.set(c, (m.get(c) || 0) + 1);
    return [...m.entries()].map(([name, n]) => ({ name, n })).sort((a, b) => b.n - a.n || a.name.localeCompare(b.name, 'en'));
}
