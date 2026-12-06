-- Scholarships: English copy of the text columns (prepared, NOT applied).
-- The `scholarships` table is shared by the test lane and live, so this file is applied
-- only at the live publish, with Mustafa's word. Rows are matched by id.
-- Official Arabic scholarship titles in `ar` stay Arabic by rule; `name` is already English.
-- Generated from src/scholarships.ts (the built-in list) on 2026-12-06.
-- Any row added or edited later from the admin panel is not covered here.

begin;

update public.scholarships set
  country = $en$United States$en$,
  coverage = ARRAY[$en$Fully funded for up to two years$en$, $en$Monthly stipend, tuition, health insurance and a travel ticket$en$]::text[],
  eligibility = ARRAY[$en$An Egyptian citizen resident in Egypt$en$, $en$In the sciences, at least a very good grade average$en$, $en$English: TOEFL iBT 80, IELTS 6.5, ITP 550 or Duolingo 105 at minimum$en$]::text[],
  conditions = ARRAY[$en$Apply through the Fulbright Egypt website$en$]::text[],
  deadline = $en$The 2028-2029 call opens in February 2027 (exact dates are not stated on the page)$en$,
  status_note = NULL,
  extra_label = NULL
where id = 'fulbright-ma';

update public.scholarships set
  country = $en$United States$en$,
  coverage = ARRAY[$en$Fully funded (see the programme page for the allowance details)$en$]::text[],
  eligibility = ARRAY[$en$A student enrolled in a PhD programme at an Egyptian university$en$, $en$A co-supervisor at a US university$en$]::text[],
  conditions = ARRAY[$en$A research stay in the US for a set period, then a return to finish the PhD in Egypt$en$]::text[],
  deadline = $en$$en$,
  status_note = NULL,
  extra_label = NULL
where id = 'fulbright-js';

update public.scholarships set
  country = $en$United Kingdom$en$,
  coverage = ARRAY[$en$Covers the full cost of study at Cambridge$en$, $en$Living allowance, plus optional extra funding (conference attendance, children's allowance)$en$]::text[],
  eligibility = ARRAY[$en$A citizen of any country outside the UK$en$, $en$Study at the University of Cambridge: PhD, MLitt or a one-year master's$en$]::text[],
  conditions = ARRAY[$en$Does not cover lab and equipment fees (the department covers those)$en$]::text[],
  deadline = $en$$en$,
  status_note = NULL,
  extra_label = $en$Application conditions$en$
where id = 'gates-cambridge';

update public.scholarships set
  country = $en$United Kingdom$en$,
  coverage = ARRAY[$en$Tuition fees$en$, $en$Monthly stipend$en$, $en$An economy return ticket, arrival and departure allowance and the visa cost$en$]::text[],
  eligibility = ARRAY[$en$A one-year master's$en$, $en$Two years of work experience (2,800 hours)$en$, $en$Return to your country for two years after the scholarship$en$]::text[],
  conditions = ARRAY[$en$The Egypt page lists country-specific conditions and dates$en$]::text[],
  deadline = $en$$en$,
  status_note = $en$The 2027-2028 application round is currently closed$en$,
  extra_label = $en$What the scholarship covers$en$
where id = 'chevening';

update public.scholarships set
  country = $en$Switzerland$en$,
  coverage = ARRAY[$en$CHF 2,450 per month$en$, $en$PhD up to 36 months, or research up to 12 months$en$]::text[],
  eligibility = ARRAY[$en$Hold a master's degree$en$, $en$Aged 35 or under$en$, $en$Egypt is among the participating countries$en$]::text[],
  conditions = ARRAY[$en$There are no master's scholarships under this programme for Egypt$en$, $en$Deadlines vary by country (see the embassy page)$en$]::text[],
  deadline = $en$$en$,
  status_note = NULL,
  extra_label = $en$Swiss embassy page in Egypt$en$
where id = 'swiss-esks';

update public.scholarships set
  country = $en$France$en$,
  coverage = ARRAY[$en$A French government scholarship (amounts are in the official programme schedule)$en$]::text[],
  eligibility = ARRAY[$en$Master's: aged 29 or under$en$, $en$PhD: aged 35 or under$en$]::text[],
  conditions = ARRAY[$en$The student does not apply: nomination comes from the French institution that admitted you$en$]::text[],
  deadline = $en$Institutions' nomination deadline for the 2027 round: 6 January 2027$en$,
  status_note = NULL,
  extra_label = $en$2027 programme schedule (PDF)$en$
where id = 'eiffel';

update public.scholarships set
  country = $en$Sweden$en$,
  coverage = ARRAY[$en$Fully funded: full tuition fees$en$, $en$SEK 12,000 per month$en$, $en$SEK 15,000 for travel$en$]::text[],
  eligibility = ARRAY[$en$Egypt is among the eligible countries$en$, $en$A master's in fields including STEM$en$, $en$3,000 hours of work experience before February 2027$en$]::text[],
  conditions = ARRAY[$en$Two steps: apply to the university first, then the Swedish Institute portal$en$]::text[],
  deadline = $en$University application: 16 October 2026 to 15 January 2027. Institute portal: 8 to 24 February 2027 (14:59 CET). Results 22 April 2027$en$,
  status_note = NULL,
  extra_label = NULL
where id = 'si-global';

update public.scholarships set
  country = $en$Hungary$en$,
  coverage = ARRAY[$en$Tuition-free study$en$, $en$Master's: HUF 43,700 per month$en$, $en$Free accommodation or HUF 40,000 per month, and health insurance$en$]::text[],
  eligibility = ARRAY[$en$Egypt is among the sending countries in the 2026/27 call$en$]::text[],
  conditions = ARRAY[$en$The official site announced on 26 November 2026 that the 2027/28 application will open soon (no date). The amounts above are from the 2026/27 call$en$, $en$PhD has a separate call$en$]::text[],
  deadline = $en$$en$,
  status_note = NULL,
  extra_label = $en$PhD call 2026/27 (PDF)$en$
where id = 'stipendium-hungaricum';

update public.scholarships set
  country = $en$Turkiye$en$,
  coverage = ARRAY[$en$Placement at a university and department$en$, $en$Tuition, accommodation and health insurance$en$, $en$One year of Turkish language, and a travel ticket once at the start and once at graduation$en$, $en$Monthly stipend: master's TRY 9,500, PhD TRY 13,000 (amounts per the page)$en$]::text[],
  eligibility = ARRAY[$en$Grade and language conditions vary by programme (see the official page)$en$]::text[],
  conditions = ARRAY[$en$Apply through the TBBS system$en$]::text[],
  deadline = $en$The annual application window: 10 January to 20 February (per the page)$en$,
  status_note = NULL,
  extra_label = NULL
where id = 'turkiye';

update public.scholarships set
  country = $en$Germany$en$,
  coverage = ARRAY[$en$EUR 992 per month$en$, $en$Health, accident and liability insurance$en$, $en$A travel allowance (on request)$en$, $en$A yearly study allowance of EUR 460$en$, $en$Does not cover tuition: the master's programme must be fee-free$en$]::text[],
  eligibility = ARRAY[$en$High-achieving students from developing and emerging countries (Egypt's presence on the list is not documented here, see the page)$en$, $en$A full-time master's in mathematics, computer science, natural sciences or engineering at a German state university$en$, $en$Last degree no more than about 6 years ago$en$, $en$Not open to applicants who already hold a master's$en$]::text[],
  conditions = ARRAY[$en$Funding runs 10 to 24 months depending on programme length$en$, $en$The student is responsible for applying for admission to the German university$en$, $en$Apply through the DAAD portal$en$]::text[],
  deadline = $en$Updated yearly. Check the scholarship database for the current round's date$en$,
  status_note = NULL,
  extra_label = NULL
where id = 'daad-stem';

update public.scholarships set
  country = $en$Germany$en$,
  coverage = ARRAY[$en$EUR 992 per month$en$, $en$Health insurance, travel allowance and German language support$en$]::text[],
  eligibility = ARRAY[$en$You must have finished your bachelor's before the funding starts$en$, $en$DAAD's general page says master's scholarships are aimed mainly at citizens of industrialised countries, so Egyptian eligibility is unconfirmed and needs checking in the scholarship database$en$]::text[],
  conditions = ARRAY[$en$The current round funds from October 2027 for 10 to 24 months$en$]::text[],
  deadline = $en$$en$,
  status_note = $en$The 2027 round deadline was 30 October 2026 and has passed. The next round is set yearly$en$,
  extra_label = NULL
where id = 'daad-master';

update public.scholarships set
  country = $en$Germany$en$,
  coverage = ARRAY[$en$EUR 1,400 per month$en$, $en$Health, accident and liability insurance$en$, $en$A travel allowance (on request)$en$, $en$A yearly research allowance of EUR 460$en$]::text[],
  eligibility = ARRAY[$en$A master's with an above-average grade (or a bachelor's in exceptional cases)$en$, $en$Last degree no more than about 6 years ago$en$, $en$Not resident in Germany for more than 15 months at the deadline$en$]::text[],
  conditions = ARRAY[$en$Up to 4 years (3 years first, then a possible extension)$en$, $en$A doctoral project under supervision, or a structured doctoral programme$en$, $en$DAAD's general page says full doctoral scholarships are offered to most countries, especially developing and emerging ones$en$]::text[],
  deadline = $en$Applications from 1 June until the deadline stated in the scholarship database (updated yearly)$en$,
  status_note = NULL,
  extra_label = $en$DAAD scholarships overview$en$
where id = 'daad-phd';

update public.scholarships set
  country = $en$Germany$en$,
  coverage = ARRAY[$en$EUR 1,400 per month$en$, $en$Health insurance and a travel allowance (on request if the stay is over 6 months)$en$]::text[],
  eligibility = ARRAY[$en$A doctoral student outside Germany, or a PhD holder from the last 4 years or less$en$, $en$A research project agreed with an academic supervisor in Germany$en$]::text[],
  conditions = ARRAY[$en$Doctoral students: 2 to 12 months. Postdocs: 2 to 6 months$en$, $en$Not for those doing the whole PhD at a German university$en$]::text[],
  deadline = $en$Updated yearly. Check the scholarship database$en$,
  status_note = NULL,
  extra_label = NULL
where id = 'daad-research';

update public.scholarships set
  country = $en$Austria$en$,
  coverage = ARRAY[$en$A research grant of 1 to 9 months at an Austrian university (the amount is not stated on the page we read, see the official page)$en$, $en$The FAQ warns the grant may not cover all costs$en$]::text[],
  eligibility = ARRAY[$en$Doctoral students, graduates and postdocs from universities outside Austria, in all disciplines$en$, $en$Aged up to 35$en$, $en$Not for regular students at Austrian universities$en$]::text[],
  conditions = ARRAY[$en$No extensions$en$, $en$A separate supplementary programme for universities of applied sciences for students from outside Europe (deadline 1 February 2027)$en$]::text[],
  deadline = $en$1 December 2026 at 23:59 CET (for stays in the 2027/28 academic year)$en$,
  status_note = NULL,
  extra_label = $en$OeAD announcement for 2027/28 scholarships$en$
where id = 'ernst-mach';

update public.scholarships set
  country = $en$South Korea$en$,
  coverage = ARRAY[$en$A flight ticket$en$, $en$Korean language training$en$, $en$Tuition fees$en$, $en$A monthly stipend$en$]::text[],
  eligibility = ARRAY[$en$Aged under 40$en$, $en$A bachelor's or a master's$en$, $en$An average of at least 80% in the last stage of study$en$]::text[],
  conditions = ARRAY[$en$A two-year master's and a three-year PhD, after one year of language$en$, $en$Apply through the embassy track or the university track (see the page)$en$, $en$Egypt's participation in the embassy track and its details are not documented here$en$]::text[],
  deadline = $en$The official page states the application window in months only (February to March) without an exact date$en$,
  status_note = NULL,
  extra_label = NULL
where id = 'gks';

update public.scholarships set
  country = $en$Japan$en$,
  coverage = ARRAY[$en$JPY 143,000 to 145,000 per month$en$, $en$A tuition waiver$en$, $en$A return flight ticket$en$, $en$Up to 6 months of Japanese language training where needed$en$]::text[],
  eligibility = ARRAY[$en$Aged under 35$en$, $en$Eligible for admission to a master's or PhD at a Japanese university$en$, $en$Qualifying exams in Japanese and English when nominated through the embassy$en$]::text[],
  conditions = ARRAY[$en$Nomination through the Japanese embassy in your country or through the university$en$, $en$Application details and dates are set by the Japanese embassy in Cairo (not documented here)$en$]::text[],
  deadline = $en$$en$,
  status_note = NULL,
  extra_label = $en$2027 application guide for research students (PDF)$en$
where id = 'mext';

update public.scholarships set
  country = $en$Saudi Arabia$en$,
  coverage = ARRAY[$en$Full tuition fees$en$, $en$An annual stipend of USD 20,000 for the master's and 25,000 to 30,000 for the PhD$en$, $en$Basic housing, health insurance and relocation costs$en$]::text[],
  eligibility = ARRAY[$en$A bachelor's in a related field for the master's, and a master's for the PhD$en$, $en$A GPA of at least 3.0 out of 4$en$, $en$Proof of English$en$, $en$Aged at least 18$en$]::text[],
  conditions = ARRAY[$en$Every admitted student receives the fellowship automatically (may not include those with external funding)$en$, $en$Available specialisations are on the university site$en$]::text[],
  deadline = $en$Fall 2027 (MS, MS/PhD and PhD): 3 January 2027 (the schedule is approximate and may change)$en$,
  status_note = NULL,
  extra_label = $en$Admission timelines$en$
where id = 'kaust';

update public.scholarships set
  country = $en$Australia$en$,
  coverage = ARRAY[$en$Full tuition fees$en$, $en$A contribution to living costs$en$, $en$A preparatory academic programme$en$, $en$Overseas student health cover for the whole scholarship$en$]::text[],
  eligibility = ARRAY[$en$Egypt is among the eligible African countries$en$, $en$Aged at least 25 on 1 February 2027$en$, $en$At least 5 years of work experience after graduation in the field of study, and employed at the time of application$en$, $en$Not holding a master's$en$]::text[],
  conditions = ARRAY[$en$A master's by study at an Australian university$en$, $en$Priority fields: agriculture and food security, climate change, foreign policy, gender and disability, mining and energy$en$]::text[],
  deadline = $en$$en$,
  status_note = $en$The 2027 intake call closed on 30 April 2026. The official page refers 2027 dates to the local contact$en$,
  extra_label = $en$Eligible countries$en$
where id = 'australia-awards';

update public.scholarships set
  country = $en$Netherlands$en$,
  coverage = ARRAY[$en$EUR 5,000 in the first year. Not a full fee scholarship (partial support)$en$]::text[],
  eligibility = ARRAY[$en$A nationality outside the European Economic Area$en$, $en$Applying for a full-time master's (or bachelor's) at a participating Dutch university$en$, $en$Not holding a degree from a Dutch institution$en$, $en$The university's own conditions$en$]::text[],
  conditions = ARRAY[$en$Funded by the Dutch Ministry of Education and participating universities$en$]::text[],
  deadline = $en$The 2027-2028 application round is open. The date is set by each university (not stated on the page)$en$,
  status_note = NULL,
  extra_label = NULL
where id = 'nl-scholarship';

update public.scholarships set
  country = $en$Malaysia$en$,
  coverage = ARRAY[$en$Tuition fees paid directly to the university$en$, $en$A monthly stipend of MYR 1,500$en$, $en$Travel and accommodation are not covered$en$]::text[],
  eligibility = ARRAY[$en$Egypt is among the eligible countries for 2026/2027$en$, $en$Aged up to 40 for the master's and 45 for the PhD$en$, $en$Master's: a GPA of 3.0 or a 2nd Class Upper in the bachelor's. PhD: a GPA of 3.0 or excellent results in the master's$en$, $en$IELTS 6.0 or above (or equivalent per the guidelines)$en$]::text[],
  conditions = ARRAY[$en$Full-time study only, any accredited programme, with priority for fields named in the guidelines$en$, $en$No obligation to work in Malaysia after graduation$en$]::text[],
  deadline = $en$$en$,
  status_note = $en$The 2026/2027 application window ran from 4 March to 3 April 2026 and has closed. The next round's date is not announced yet$en$,
  extra_label = $en$2026 scholarship guidelines (PDF)$en$
where id = 'malaysia-mis';

update public.scholarships set
  country = $en$Ireland$en$,
  coverage = ARRAY[$en$EUR 10,000 for one academic year as a contribution to costs and living$en$, $en$A fee waiver at the host university (per the call text)$en$, $en$Partial support, not a full scholarship$en$]::text[],
  eligibility = ARRAY[$en$Normally resident outside the EU, Switzerland and the UK$en$, $en$You must already hold an offer of a place on a full-time master's, postgraduate diploma or PhD at an eligible Irish institution$en$]::text[],
  conditions = ARRAY[$en$Applying for admission is separate from applying for the scholarship$en$, $en$No extension beyond one year (the university may extend the fee waiver)$en$]::text[],
  deadline = $en$$en$,
  status_note = $en$The 2026 call closed on 12 March 2026. The 2027 call date is not stated on the page$en$,
  extra_label = $en$2026 call document (PDF)$en$
where id = 'ireland-goi-ies';

update public.scholarships set
  country = $en$Italy (Trieste)$en$,
  coverage = ARRAY[$en$A fellowship funding a 3-month visit each year for up to 3 consecutive years, with the PhD awarded by your home university (the amount is not stated on the page)$en$]::text[],
  eligibility = ARRAY[$en$A doctoral student registered at a university in a developing country (Egypt's inclusion is not documented here)$en$, $en$A thesis project proposed by the student and their supervisor at home$en$, $en$IAEA funding requires your country to be a member and an official endorsement from it$en$, $en$ICTP fields: condensed matter and statistical physics, high energy and cosmology, mathematics, Earth system physics$en$]::text[],
  conditions = ARRAY[$en$Apply online, then the supervisor completes the second part$en$, $en$An English language certificate is required$en$]::text[],
  deadline = $en$$en$,
  status_note = NULL,
  extra_label = NULL
where id = 'ictp-step';

update public.scholarships set
  country = $en$Germany and Chile$en$,
  coverage = ARRAY[$en$A training period of one to two years at the observatory site in Germany or Chile. The page says these are not three-year funded PhD positions (the stipend amount is not stated on the page)$en$]::text[],
  eligibility = ARRAY[$en$Enrolled in a PhD programme at a university$en$, $en$Priority for students from observatory member states, but not required$en$]::text[],
  conditions = ARRAY[$en$You apply to a specific advertised project$en$]::text[],
  deadline = $en$Two deadlines a year: 20 April and 20 October$en$,
  status_note = NULL,
  extra_label = NULL
where id = 'eso-studentship';

update public.scholarships set
  country = $en$Another developing country, not your own$en$,
  coverage = ARRAY[$en$An economy travel ticket and a living contribution of at most USD 300 per month. TWAS does not cover other costs$en$]::text[],
  eligibility = ARRAY[$en$At least a master's in any natural science$en$, $en$A citizen of a developing country employed at a research institution in a developing country (Egypt's inclusion is not documented here)$en$, $en$No age limit, with priority for early-career researchers$en$]::text[],
  conditions = ARRAY[$en$3 to 12 months at a research institution in another developing country$en$, $en$Chinese Academy of Sciences institutes are not eligible as hosts$en$]::text[],
  deadline = $en$$en$,
  status_note = $en$Applications are currently closed per the page. The yearly deadline stated in the conditions: early October$en$,
  extra_label = NULL
where id = 'twas-fellowship';

update public.scholarships set
  country = $en$Estonia, Sweden, France and Finland$en$,
  coverage = ARRAY[$en$Erasmus Mundus scholarships, fee-waiver places and fee-paying places (details on the programme's scholarships and fees page)$en$]::text[],
  eligibility = ARRAY[$en$A two-year joint master's taught in English (detailed admission conditions are on the programme's admission page and I have not verified them)$en$]::text[],
  conditions = ARRAY[$en$Universities: Tartu, Uppsala, Lyon 1, Abo Akademi$en$]::text[],
  deadline = $en$5 November 2026 to 5 January 2027$en$,
  status_note = NULL,
  extra_label = NULL
where id = 'each';

update public.scholarships set
  country = $en$Europe$en$,
  coverage = ARRAY[$en$An Erasmus Mundus scholarship (the amount is not stated on the application page)$en$]::text[],
  eligibility = ARRAY[$en$A bachelor's of at least 180 credits in chemistry, biochemistry, biotechnology, chemical engineering, pharmaceutical sciences or applied chemistry$en$, $en$Good English$en$]::text[],
  conditions = ARRAY[$en$The page notes the competition is very high$en$]::text[],
  deadline = $en$Until 19 February 2027$en$,
  status_note = NULL,
  extra_label = NULL
where id = 'sucat';

update public.scholarships set
  country = $en$Netherlands and Europe$en$,
  coverage = ARRAY[$en$Full coverage of participation costs and insurance$en$, $en$EUR 1,400 per month for living, travel and setup across two years$en$, $en$Around 15 scholarships a year$en$]::text[],
  eligibility = ARRAY[$en$A two-year joint master's (detailed bachelor's conditions are on the admission page and I have not verified them)$en$, $en$Anyone who has already held an Erasmus Mundus master's scholarship cannot apply for another$en$]::text[],
  conditions = ARRAY[$en$There is no separate scholarship application: you select the Erasmus Mundus scholarship in the form$en$]::text[],
  deadline = $en$For non-European applicants: 3 January 2027$en$,
  status_note = NULL,
  extra_label = NULL
where id = 'groundwatch';

update public.scholarships set
  country = $en$France and Europe$en$,
  coverage = ARRAY[$en$Erasmus Mundus scholarships available to all nationalities (the amount is not stated on the application page)$en$]::text[],
  eligibility = ARRAY[$en$A science bachelor's in biology or life sciences with advanced courses in cell biology, biochemistry, genetics and molecular biology, at least 180 credits$en$, $en$Graduated in 2023 or later$en$, $en$A cumulative average of at least 65% of the maximum grade$en$, $en$An official English language certificate$en$]::text[],
  conditions = ARRAY[$en$CV in Europass format only$en$, $en$Documents after the deadline are not accepted$en$]::text[],
  deadline = $en$For non-European countries: 28 February 2027$en$,
  status_note = NULL,
  extra_label = NULL
where id = 'membiomed';

update public.scholarships set
  country = $en$Europe$en$,
  coverage = ARRAY[$en$An Erasmus Mundus scholarship (the amount is not stated on the conditions page)$en$]::text[],
  eligibility = ARRAY[$en$A bachelor's in a field related to urban climate or sustainability$en$, $en$Two years of full-time work experience after the degree$en$, $en$IELTS 6.5, TOEFL or C1$en$]::text[],
  conditions = ARRAY[$en$Close to atmospheric science, but more planning and sustainability than pure meteorology$en$]::text[],
  deadline = $en$15 January 2027$en$,
  status_note = NULL,
  extra_label = NULL
where id = 'murcs';

update public.scholarships set
  country = $en$China$en$,
  coverage = ARRAY[$en$Details are in the official conditions file on campuschina.org$en$]::text[],
  eligibility = ARRAY[$en$Apply online through campuschina.org$en$, $en$A preliminary acceptance letter from at least one Chinese university$en$, $en$Master's and PhD taught in Chinese require HSK-4$en$]::text[],
  conditions = ARRAY[$en$Check Egypt's application dates with the Chinese embassy$en$]::text[],
  deadline = $en$$en$,
  status_note = $en$Egypt's deadline is not documented. The attached official announcement comes from the Chinese embassy in the Maldives for the 2027/2028 round and is a reference for the general procedure$en$,
  extra_label = NULL
where id = 'csc';

update public.scholarships set
  country = $en$Italy (Trieste)$en$,
  coverage = ARRAY[$en$Tuition-free study$en$, $en$Around 10 scholarships per field covering travel and living costs$en$]::text[],
  eligibility = ARRAY[$en$A master's or equivalent, or an outstanding bachelor's$en$, $en$Usually aged under 28$en$]::text[],
  conditions = ARRAY[$en$One year$en$, $en$Fields: high energy and cosmology, condensed matter, Earth system physics, mathematics, quantitative life sciences$en$]::text[],
  deadline = $en$28 February 2027$en$,
  status_note = NULL,
  extra_label = $en$Call for applications announcement$en$
where id = 'ictp-pgd';

update public.scholarships set
  country = $en$Canada$en$,
  coverage = ARRAY[$en$An MSc in Physics from the University of Waterloo$en$, $en$Full scholarships: tuition, housing, meals, stipend, insurance and travel$en$]::text[],
  eligibility = ARRAY[$en$A physics degree is not a strict requirement per the FAQ$en$]::text[],
  conditions = ARRAY[$en$Scholarships cover up to all admitted students$en$]::text[],
  deadline = $en$24 January 2027$en$,
  status_note = NULL,
  extra_label = NULL
where id = 'psi';

update public.scholarships set
  country = $en$Spain and France$en$,
  coverage = ARRAY[$en$A two-year programme (120 credits)$en$, $en$Participation cost EUR 18,000 for the whole programme, and the scholarship amount is not stated on the page (see the official page)$en$]::text[],
  eligibility = ARRAY[$en$See the admission conditions on the application page$en$]::text[],
  conditions = ARRAY[$en$The 2027-2029 intake is the eleventh$en$]::text[],
  deadline = $en$Per the FAQ: the call opens in autumn 2026 and closes at the end of the year$en$,
  status_note = NULL,
  extra_label = $en$Fees and funding$en$
where id = 'nucphys';

update public.scholarships set
  country = $en$Italy and Europe$en$,
  coverage = ARRAY[$en$18 full scholarships$en$, $en$EUR 1,400 per month$en$, $en$Participation cost EUR 33,600$en$]::text[],
  eligibility = ARRAY[$en$A bachelor's in mathematics, applied mathematics, physics, engineering or similar with a strong mathematical background$en$, $en$One application covers three master's programmes$en$]::text[],
  conditions = ARRAY[$en$Anyone who has previously held an Erasmus Mundus master's scholarship cannot apply for a second one$en$]::text[],
  deadline = $en$17 February 2027 at 1 pm CET$en$,
  status_note = NULL,
  extra_label = NULL
where id = 'intermaths';

update public.scholarships set
  country = $en$Europe$en$,
  coverage = ARRAY[$en$Around 15 Erasmus Mundus scholarships and 4 for target regions each year$en$, $en$EUR 1,400 per month for 24 months$en$, $en$No fees, with full insurance$en$]::text[],
  eligibility = ARRAY[$en$A bachelor's of at least 180 credits in mathematics or a nearby field (physics, engineering, computing, economics, statistics) with a strong mathematical background$en$]::text[],
  conditions = ARRAY[$en$Scholarships are awarded in order of admission, with geographic and gender balance in mind$en$]::text[],
  deadline = $en$Opens 16 December 2026 and closes 26 February 2027 at 17:00 CET$en$,
  status_note = NULL,
  extra_label = $en$How to apply$en$
where id = 'mathsdisc';

update public.scholarships set
  country = $en$Africa (AIMS centres)$en$,
  coverage = ARRAY[$en$Full scholarships for African students: travel, housing and stipend, with no tuition fees$en$]::text[],
  eligibility = ARRAY[$en$A four-year degree in mathematics or a science with substantial mathematical content$en$, $en$Egyptian eligibility specifically is not documented, see the page$en$]::text[],
  conditions = ARRAY[$en$August intake: apply by 31 March. January intake: by 31 October. Applications open on 1 December$en$]::text[],
  deadline = $en$$en$,
  status_note = NULL,
  extra_label = NULL
where id = 'aims';

update public.scholarships set
  country = $en$Europe$en$,
  coverage = ARRAY[$en$15 fully funded scholarships a year$en$, $en$Registration fees, health insurance and a living allowance of EUR 1,400 per month$en$]::text[],
  eligibility = ARRAY[$en$A bachelor's, or a final-year student, in chemistry, physics or materials science$en$, $en$Other specialisations are accepted with bridging courses$en$, $en$A language certificate: IELTS 6.5 or equivalent; a degree taught in English is exempt$en$]::text[],
  conditions = ARRAY[$en$Anyone who has previously held an Erasmus Mundus master's scholarship is not eligible$en$]::text[],
  deadline = $en$The application window runs from November to February (the exact closing date is not stated on the page)$en$,
  status_note = NULL,
  extra_label = $en$Erasmus Mundus scholarship conditions$en$
where id = 'tccm';

update public.scholarships set
  country = $en$Europe$en$,
  coverage = ARRAY[$en$An Erasmus Mundus scholarship: participation costs, insurance and EUR 1,400 per month$en$]::text[],
  eligibility = ARRAY[$en$See the official page$en$]::text[],
  conditions = ARRAY[$en$A new call for funding is planned in 2027$en$]::text[],
  deadline = $en$$en$,
  status_note = $en$Not accepting applications at the moment because of a funding shortfall$en$,
  extra_label = NULL
where id = 'mass';

update public.scholarships set
  country = $en$Belgium and Europe$en$,
  coverage = ARRAY[$en$An Erasmus Mundus scholarship (its value is not confirmed on the FAQ page)$en$]::text[],
  eligibility = ARRAY[$en$An engineering bachelor's with geology basics (3 years or 180 credits), or mining, chemical, geological or minerals engineering, or a master's in geology$en$, $en$At least 22.5 credits of university mathematics is required$en$]::text[],
  conditions = ARRAY[$en$The programme awards an engineering diploma$en$]::text[],
  deadline = $en$Scholarship: 28 February 2027. Non-EU self-funded: 30 April 2027$en$,
  status_note = NULL,
  extra_label = NULL
where id = 'emerald';

update public.scholarships set
  country = $en$Europe$en$,
  coverage = ARRAY[$en$Erasmus Mundus scholarships (see the scholarships page for their value and structure)$en$]::text[],
  eligibility = ARRAY[$en$A bachelor's of at least 180 credits in animal science$en$, $en$IELTS Academic 7 (6.5 in speaking) or TOEFL iBT 92 (23 in speaking)$en$]::text[],
  conditions = ARRAY[$en$The third intake$en$]::text[],
  deadline = $en$15 September 2026 to 15 January 2027$en$,
  status_note = NULL,
  extra_label = $en$Scholarships page$en$
where id = 'emabg';

update public.scholarships set
  country = $en$Spain and Europe$en$,
  coverage = ARRAY[$en$Erasmus Mundus scholarships are available (the value is not stated on the announcement page)$en$]::text[],
  eligibility = ARRAY[$en$See the official page$en$]::text[],
  conditions = ARRAY[$en$Intake 12 (2027-2029)$en$]::text[],
  deadline = $en$1 October 2026 to 31 December 2026$en$,
  status_note = NULL,
  extra_label = NULL
where id = 'planthealth';

commit;
