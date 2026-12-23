/* Research Hub — content model.
   Every platform here was checked against its live page before it went in;
   access type and level are a plain reading of what the site itself offers,
   not a guess. Sources are the official home pages. */

export type ResLevel = 'beginner' | 'intermediate' | 'advanced';
export type ResAccess = 'free' | 'subscription';
export type ResKind = 'database' | 'repository' | 'publisher' | 'data' | 'tool' | 'course' | 'index' | 'opportunity';

export const ACCESS_LABEL: Record<ResAccess, { ar: string; en: string; cls: string }> = {
    free: { ar: 'مجاني', en: 'Free', cls: 'is-free' },
    subscription: { ar: 'اشتراك', en: 'Subscription', cls: 'is-sub' },
};

export const LEVEL_LABEL: Record<ResLevel, { ar: string; en: string; cls: string }> = {
    beginner: { ar: 'مبتدئ', en: 'Beginner', cls: 'is-l1' },
    intermediate: { ar: 'متوسط', en: 'Intermediate', cls: 'is-l2' },
    advanced: { ar: 'متقدم', en: 'Advanced', cls: 'is-l3' },
};

export const KIND_LABEL: Record<ResKind, { ar: string; en: string; cls: string; icon: string }> = {
    database: { ar: 'قاعدة بيانات', en: 'Database', cls: 'is-k-db', icon: 'database' },
    repository: { ar: 'مستودع', en: 'Repository', cls: 'is-k-rep', icon: 'books' },
    publisher: { ar: 'مجلة / ناشر', en: 'Journal / Publisher', cls: 'is-k-pub', icon: 'journal' },
    data: { ar: 'بيانات', en: 'Data', cls: 'is-k-data', icon: 'globe' },
    tool: { ar: 'أداة', en: 'Tool', cls: 'is-k-tool', icon: 'code' },
    course: { ar: 'مقرر', en: 'Course', cls: 'is-k-course', icon: 'cap' },
    index: { ar: 'دليل / فهرس', en: 'Index / Guide', cls: 'is-k-index', icon: 'shield' },
    opportunity: { ar: 'تمويل', en: 'Funding', cls: 'is-k-opp', icon: 'briefcase' },
};

export type Discipline = { id: string; ar: string; en: string; icon: string; blurb: string };

export const RESEARCH_DISCIPLINES: Discipline[] = [
    { id: 'physics', ar: 'الفيزياء', en: 'Physics', icon: 'atom', blurb: 'Physics research, particle physics, and physical measurements and standards.' },
    { id: 'math', ar: 'الرياضيات', en: 'Mathematics', icon: 'sigma', blurb: 'Mathematics research and mathematical review indexes.' },
    { id: 'chemistry', ar: 'الكيمياء', en: 'Chemistry', icon: 'flask', blurb: 'Compounds and their properties, chemical databases, and chemistry journals.' },
    { id: 'biology', ar: 'الأحياء', en: 'Biology', icon: 'dna', blurb: 'Biological and medical research, genomics, and biological databases.' },
    { id: 'botany', ar: 'علم النبات', en: 'Botany', icon: 'leaf', blurb: 'Plant names and classification, and plant diversity data.' },
    { id: 'zoology', ar: 'علم الحيوان', en: 'Zoology', icon: 'paw', blurb: 'Animal diversity data, taxonomy, and scientific collections.' },
    { id: 'astro', ar: 'الفلك والأرصاد الجوية', en: 'Astronomy & Meteorology', icon: 'planet', blurb: 'Astronomical objects and data, and weather and climate data.' },
    { id: 'cs', ar: 'علوم الحاسب', en: 'Computer Science', icon: 'chip', blurb: 'Computing, software and network research.' },
    { id: 'ai', ar: 'الذكاء الاصطناعي', en: 'Artificial Intelligence', icon: 'brain', blurb: 'Artificial intelligence research, open models, and datasets.' },
];

export const discById = (id: string) => RESEARCH_DISCIPLINES.find(d => d.id === id);
export const discAr = (id: string) => discById(id)?.ar ?? id;

export type Resource = {
    id: string;
    name: string;
    ar: string;
    url: string;
    kind: ResKind;
    access: ResAccess;
    level: ResLevel;
    disc: string[];
    about: string;
    uses: string[];
    note?: string;
};

export const RESOURCES: Resource[] = [
    /* ---------- Physics ---------- */
    {
        id: 'arxiv-physics', name: 'arXiv Physics', ar: 'arXiv Physics', url: 'https://arxiv.org/archive/physics',
        kind: 'repository', access: 'free', level: 'advanced', disc: ['physics'],
        about: 'An open repository of research preprints across the branches of physics. Papers there have not been through full peer review, so treat them as a primary source, not a final truth.',
        uses: ['Reach the newest research before it appears in journals', 'Follow developments across the different branches of physics', 'Read a preprint and discuss it with your supervisor'],
    },
    {
        id: 'inspire-hep', name: 'INSPIRE-HEP', ar: 'INSPIRE-HEP', url: 'https://inspirehep.net/',
        kind: 'database', access: 'free', level: 'advanced', disc: ['physics'],
        about: 'A database dedicated to particle and high-energy physics: papers, researchers, citations and conferences.',
        uses: ['Search particle physics literature', 'Find the most cited papers on a topic', 'Follow a researcher or a research group'],
    },
    {
        id: 'nist-pml', name: 'NIST Physical Measurement Laboratory', ar: 'NIST Physical Measurement Laboratory', url: 'https://www.nist.gov/pml',
        kind: 'data', access: 'free', level: 'intermediate', disc: ['physics'],
        about: 'Reference data for physical measurements, standards and constants from the US National Institute of Standards and Technology.',
        uses: ['Get reference values for physical constants', 'Look up precise properties and measurement data', 'Use as a calibration reference in lab work'],
    },

    /* ---------- Mathematics ---------- */
    {
        id: 'zbmath', name: 'zbMATH Open', ar: 'zbMATH Open', url: 'https://zbmath.org/',
        kind: 'database', access: 'free', level: 'advanced', disc: ['math'],
        about: 'A mathematics index with reviews and abstracts of mathematics research, searchable by subject, author and classification.',
        uses: ['Find prior studies on a mathematical topic', 'Read a short review before reading the full paper', 'Follow specialised mathematical subjects'],
    },
    {
        id: 'arxiv-math', name: 'arXiv Mathematics', ar: 'arXiv Mathematics', url: 'https://arxiv.org/archive/math',
        kind: 'repository', access: 'free', level: 'advanced', disc: ['math'],
        about: 'Mathematics research preprints on arXiv, open to read and download.',
        uses: ['Follow recent mathematics research', 'Reach preprints before formal publication', 'Search across the different branches of mathematics'],
    },
    {
        id: 'mathscinet', name: 'MathSciNet', ar: 'MathSciNet', url: 'https://mathscinet.ams.org/',
        kind: 'database', access: 'subscription', level: 'advanced', disc: ['math'],
        about: 'The mathematics review database of the American Mathematical Society. Access is usually through a university subscription.',
        uses: ['Detailed reviews of mathematics research', 'Track citations in mathematics', 'Advanced search by author and classification'],
    },

    /* ---------- Chemistry ---------- */
    {
        id: 'pubchem', name: 'PubChem', ar: 'PubChem', url: 'https://pubchem.ncbi.nlm.nih.gov/',
        kind: 'database', access: 'free', level: 'beginner', disc: ['chemistry'],
        about: 'A database of chemical compounds: structure, properties, safety data and biological links.',
        uses: ['Look up a chemical compound and its properties', 'See the molecular composition and structure', 'Check safety data and safe handling notes'],
    },
    {
        id: 'chemspider', name: 'ChemSpider', ar: 'ChemSpider', url: 'https://www.chemspider.com/',
        kind: 'database', access: 'free', level: 'intermediate', disc: ['chemistry'],
        about: 'A chemistry database from the Royal Society of Chemistry (RSC) that gathers compound information from many sources.',
        uses: ['Link compounds to different data sources', 'Search by chemical structure', 'Compare information on the same compound across sources'],
    },
    {
        id: 'rsc-pubs', name: 'RSC Publishing', ar: 'RSC Publishing', url: 'https://pubs.rsc.org/',
        kind: 'publisher', access: 'subscription', level: 'advanced', disc: ['chemistry'],
        about: 'Journals of the Royal Society of Chemistry. Some articles are open access, others require a subscription.',
        uses: ['Reach published chemistry research', 'Read paper abstracts for free', 'Follow publishing guidelines for chemistry journals'],
    },

    /* ---------- Biology ---------- */
    {
        id: 'pubmed', name: 'PubMed', ar: 'PubMed', url: 'https://pubmed.ncbi.nlm.nih.gov/',
        kind: 'database', access: 'free', level: 'beginner', disc: ['biology'],
        about: 'The largest index of medical and life-science research, with abstracts and links to full text where available.',
        uses: ['Search biological and medical literature', 'Read abstracts of earlier studies', 'Reach full text from the original source'],
    },
    {
        id: 'ncbi', name: 'NCBI', ar: 'NCBI', url: 'https://www.ncbi.nlm.nih.gov/',
        kind: 'database', access: 'free', level: 'intermediate', disc: ['biology', 'zoology'],
        about: 'A family of biological databases: genomes, sequences, proteins and scientific articles.',
        uses: ['Search genetic databases', 'Download sequences and biological data', 'Study cells, molecules and living systems'],
    },
    {
        id: 'europepmc', name: 'Europe PMC', ar: 'Europe PMC', url: 'https://europepmc.org/',
        kind: 'database', access: 'free', level: 'intermediate', disc: ['biology'],
        about: 'A European index of life-science and medical research, giving open full text for millions of articles.',
        uses: ['Reach open full texts', 'Search biological and medical literature', 'Get to earlier studies quickly'],
    },

    /* ---------- Botany ---------- */
    {
        id: 'powo', name: 'Plants of the World Online', ar: 'Plants of the World Online', url: 'https://powo.science.kew.org/',
        kind: 'database', access: 'free', level: 'beginner', disc: ['botany'],
        about: 'The Royal Botanic Gardens, Kew database of plant names, distribution and taxonomic status.',
        uses: ['Identify plant species and their classification', 'Find the accepted scientific name of a plant', 'Look at geographic distribution data'],
    },
    {
        id: 'gbif', name: 'GBIF', ar: 'GBIF', url: 'https://www.gbif.org/',
        kind: 'data', access: 'free', level: 'intermediate', disc: ['botany', 'zoology'],
        about: 'A global network of biodiversity data: species occurrence records worldwide, open to search and download.',
        uses: ['See how species are distributed geographically', 'Analyse biodiversity in a given area', 'Download occurrence records for a research project'],
    },
    {
        id: 'ipni', name: 'IPNI', ar: 'IPNI', url: 'https://www.ipni.org/',
        kind: 'database', access: 'free', level: 'advanced', disc: ['botany'],
        about: 'The International Plant Names Index: the reference for published plant names and the source of each name.',
        uses: ['Check whether a scientific name is valid', 'Find where a plant name was published', 'Resolve confusion between synonymous names'],
    },

    /* ---------- Zoology ---------- */
    {
        id: 'smithsonian', name: 'Smithsonian Institution', ar: 'Smithsonian Institution', url: 'https://www.si.edu/',
        kind: 'database', access: 'free', level: 'beginner', disc: ['zoology'],
        about: 'Collections, museums and scientific resources from the Smithsonian Institution, including natural history collections.',
        uses: ['Look through documented scientific collections', 'Sources for animal taxonomy and description', 'Educational and museum material'],
    },

    /* ---------- Astronomy & Meteorology ---------- */
    {
        id: 'nasa-ads', name: 'NASA ADS', ar: 'NASA ADS', url: 'https://ui.adsabs.harvard.edu/',
        kind: 'database', access: 'free', level: 'advanced', disc: ['astro'],
        about: 'NASA\'s astrophysics data system: papers, citations and astronomical data. It requires a free account.',
        note: 'Free, but it requires creating a free account.',
        uses: ['Search astronomical literature', 'Track citations on an astronomy topic', 'Reach astronomical data and sources'],
    },
    {
        id: 'simbad', name: 'SIMBAD', ar: 'SIMBAD', url: 'https://simbad.cds.unistra.fr/',
        kind: 'database', access: 'free', level: 'intermediate', disc: ['astro'],
        about: 'An astronomical database of celestial objects: identification, coordinates and observational data.',
        uses: ['Look up data for a celestial object', 'Get coordinates and observational data', 'Link objects to published research about them'],
    },
    {
        id: 'noaa-ncei', name: 'NOAA NCEI', ar: 'NOAA NCEI', url: 'https://www.ncei.noaa.gov/',
        kind: 'data', access: 'free', level: 'intermediate', disc: ['astro'],
        about: 'The US National Centers for Environmental Information: weather, climate and ocean data.',
        uses: ['Historical weather and climate data', 'Analyse climate trends', 'Download data for a study or project'],
    },
    {
        id: 'copernicus-cds', name: 'Copernicus Climate Data Store', ar: 'Copernicus Climate Data Store', url: 'https://cds.climate.copernicus.eu/',
        kind: 'data', access: 'free', level: 'advanced', disc: ['astro'],
        about: 'Global climate data from the European Copernicus programme, with analysis tools. It requires a free account.',
        note: 'Free, but it requires creating a free account.',
        uses: ['Trustworthy global climate data', 'Analyse climate variables over time periods', 'Use the processing and charting tools'],
    },

    /* ---------- Computer Science ---------- */
    {
        id: 'acm-dl', name: 'ACM Digital Library', ar: 'ACM Digital Library', url: 'https://dl.acm.org/',
        kind: 'database', access: 'subscription', level: 'advanced', disc: ['cs'],
        about: 'The ACM Digital Library: computer science research and conference papers.',
        uses: ['Software engineering and computing research', 'Specialised conference papers', 'Follow developments in a field'],
    },
    {
        id: 'ieee-xplore', name: 'IEEE Xplore', ar: 'IEEE Xplore', url: 'https://ieeexplore.ieee.org/',
        kind: 'database', access: 'subscription', level: 'advanced', disc: ['cs'],
        about: 'IEEE research in engineering, computing and networks. Abstracts are browsable; full text is usually subscription-only.',
        uses: ['Network and computer engineering research', 'Conference papers in your specialisation', 'Follow recent technical research'],
    },
    {
        id: 'dblp', name: 'DBLP', ar: 'DBLP', url: 'https://dblp.org/',
        kind: 'database', access: 'free', level: 'intermediate', disc: ['cs'],
        about: 'An open index of computer science publications: authors, conferences and journals.',
        uses: ['See a researcher\'s publications', 'Find the main conferences in a field', 'Follow a line of research on a topic'],
    },

    /* ---------- Artificial Intelligence ---------- */
    {
        id: 'arxiv-ai', name: 'arXiv cs.AI', ar: 'arXiv cs.AI', url: 'https://arxiv.org/list/cs.AI/recent',
        kind: 'repository', access: 'free', level: 'advanced', disc: ['ai'],
        about: 'The newest artificial intelligence preprints on arXiv, ordered by date added.',
        uses: ['Follow AI research daily', 'Pick a recent research topic', 'Read preprints before publication'],
    },
    {
        id: 'huggingface', name: 'Hugging Face', ar: 'Hugging Face', url: 'https://huggingface.co/',
        kind: 'repository', access: 'free', level: 'intermediate', disc: ['ai'],
        about: 'A platform for open models, datasets and code in machine learning. Browsing is open; downloading and use need a free account.',
        note: 'Free, but it requires creating a free account.',
        uses: ['Download ready models to try', 'Reach datasets', 'See the code and research applications'],
    },
    {
        id: 'hf-papers', name: 'Hugging Face Papers', ar: 'Hugging Face Papers', url: 'https://huggingface.co/papers',
        kind: 'database', access: 'free', level: 'advanced', disc: ['ai'],
        about: 'The artificial intelligence papers trending each day.',
        uses: ['See which AI research is drawing attention', 'Pick recent readings', 'Connect a paper to an available model or code'],
        note: 'Papers with Code has been merged into Hugging Face Papers; the old paperswithcode.com link redirects here.',
    },

    /* ---------- Research tools ---------- */
    {
        id: 'ekb', name: 'Egyptian Knowledge Bank (EKB)', ar: 'بنك المعرفة المصري',
        url: 'https://www.ekb.eg/', kind: 'database', access: 'free', level: 'beginner', disc: [],
        about: 'Egypt\'s national digital library: a very large collection of journals, books and databases, opened free of charge to every Egyptian. It is organised into portals — Readers, Scientific Research & Higher Education, Basic Education and Kids — plus a section for Egyptian research output. Registration is free: Register → Scientific Research & Higher Education → University Student.',
        uses: ['Reach paid journals and databases your university does not subscribe to', 'Search the Scientific Research & Higher Education portal for your field', 'Follow Egyptian research output in your discipline', 'To register: Register → Scientific Research & Higher Education → University Student'],
    },
    {
        id: 'google-scholar', name: 'Google Scholar', ar: 'Google Scholar', url: 'https://scholar.google.com/',
        kind: 'tool', access: 'free', level: 'beginner', disc: [],
        about: 'A search engine for scientific papers and studies that also shows who cited each paper.',
        uses: ['Search for papers by topic or author', 'Find the most cited papers', 'Reach an available copy of the paper'],
    },
    {
        id: 'semantic-scholar', name: 'Semantic Scholar', ar: 'Semantic Scholar', url: 'https://www.semanticscholar.org/',
        kind: 'tool', access: 'free', level: 'intermediate', disc: [],
        about: 'A search engine that understands paper content and shows the relationships and citations between papers.',
        uses: ['Discover papers related to your topic', 'Understand how papers relate', 'Read focused summaries'],
    },
    {
        id: 'zotero', name: 'Zotero', ar: 'Zotero', url: 'https://www.zotero.org/',
        kind: 'tool', access: 'free', level: 'beginner', disc: [],
        about: 'A free, open-source tool for managing references and organising citations, working with Word and Google Docs.',
        uses: ['Keep your research references in one place', 'Generate citations and a reference list automatically', 'Organise PDFs with your notes'],
    },
    {
        id: 'crossref', name: 'Crossref', ar: 'Crossref', url: 'https://www.crossref.org/',
        kind: 'tool', access: 'free', level: 'intermediate', disc: [],
        about: 'Publication data for scientific work and the official DOI identifiers.',
        uses: ['Verify a reference\'s data (DOI)', 'Get accurate publication details for a paper', 'Link references to their original sources'],
    },
    {
        id: 'orcid', name: 'ORCID', ar: 'ORCID', url: 'https://orcid.org/',
        kind: 'tool', access: 'free', level: 'intermediate', disc: [],
        about: 'A permanent digital identifier for a researcher that sets you apart from any other researcher with the same name.',
        note: 'Free, but it requires creating a free account.',
        uses: ['Create a digital research identity', 'Link your papers to your correct name', 'Use it when applying for grants and journals'],
    },
    {
        id: 'overleaf', name: 'Overleaf', ar: 'Overleaf', url: 'https://www.overleaf.com/',
        kind: 'tool', access: 'free', level: 'beginner', disc: [],
        about: 'A LaTeX editor in the browser, with nothing to install. The free plan is enough to start; advanced features need a subscription.',
        uses: ['Write a paper in a structured scientific format', 'Use ready-made journal templates', 'Work on the same file with a team'],
    },
    {
        id: 'colab', name: 'Google Colab', ar: 'Google Colab', url: 'https://colab.research.google.com/',
        kind: 'tool', access: 'free', level: 'intermediate', disc: ['cs', 'ai'],
        about: 'Python notebooks in the cloud for analysing data and running machine learning models without setting up your own machine.',
        uses: ['Analyse experiment or survey data', 'Plot your results', 'Try ready-made code and models'],
    },
    {
        id: 'datawrapper', name: 'Datawrapper', ar: 'Datawrapper', url: 'https://www.datawrapper.de/',
        kind: 'tool', access: 'free', level: 'beginner', disc: [],
        about: 'A tool for clear, publishable charts. Basic use is free.',
        uses: ['Turn a table of numbers into a clear chart', 'Present results in a readable way', 'Export the chart as an image or page'],
    },
    {
        id: 'connected-papers', name: 'Connected Papers', ar: 'Connected Papers', url: 'https://www.connectedpapers.com/',
        kind: 'tool', access: 'free', level: 'intermediate', disc: [],
        about: 'A visual map of the papers connected to a research paper, useful for a literature review. Free use is limited in maps per month.',
        uses: ['See the papers connected to your topic', 'Get a quick picture of a research field', 'Discover similar studies'],
    },

    {
        id: 'chemrxiv', name: 'ChemRxiv', ar: 'ChemRxiv', url: 'https://chemrxiv.org/',
        kind: 'repository', access: 'free', level: 'intermediate', disc: ['chemistry'],
        about: 'A free preprint repository for chemistry in all its branches, before publication in journals.',
        uses: ['Read the newest chemistry research before publication', 'Post your own preprint', 'Browse by branch'],
    },
    {
        id: 'biorxiv', name: 'bioRxiv', ar: 'bioRxiv', url: 'https://www.biorxiv.org/',
        kind: 'repository', access: 'free', level: 'intermediate', disc: ['biology', 'botany', 'zoology'],
        about: 'A preprint repository for the life sciences, with sections for biology, plants and zoology. Preprints have not yet been peer reviewed.',
        uses: ['Follow the newest biology research', 'Browse by section', 'Post a preprint'],
    },
    {
        id: 'arxiv-astro', name: 'arXiv Astrophysics', ar: 'arXiv Astrophysics', url: 'https://arxiv.org/archive/astro-ph',
        kind: 'repository', access: 'free', level: 'intermediate', disc: ['astro'],
        about: 'An open archive of astrophysics research since 1992, with new and monthly listings.',
        uses: ['Follow new research daily', 'Browse a given month', 'Read the full text for free'],
    },
    {
        id: 'arxiv-cs', name: 'arXiv Computer Science', ar: 'arXiv Computer Science', url: 'https://arxiv.org/archive/cs',
        kind: 'repository', access: 'free', level: 'intermediate', disc: ['cs'],
        about: 'An open archive of computer science research since 1993, with new and monthly listings.',
        uses: ['Follow new research', 'Browse a given month', 'Read the full text for free'],
    },
    {
        id: 'lmfdb', name: 'LMFDB', ar: 'LMFDB', url: 'https://www.lmfdb.org/',
        kind: 'data', access: 'free', level: 'advanced', disc: ['math'],
        about: 'An open mathematics database of elliptic curves, modular forms, L-functions and other objects in number theory.',
        uses: ['Look up a curve or a modular form', 'Collect data to test a hypothesis', 'Explore worked examples'],
    },
    {
        id: 'nist-webbook', name: 'NIST Chemistry WebBook', ar: 'NIST Chemistry WebBook', url: 'https://webbook.nist.gov/chemistry/',
        kind: 'data', access: 'free', level: 'intermediate', disc: ['chemistry'],
        about: 'Reference chemistry and physics data from the US National Institute of Standards (SRD 69): thermodynamics, spectra and properties.',
        uses: ['Search by name or formula', 'Spectra and thermodynamics data', 'Trustworthy reference values'],
    },
    {
        id: 'uniprot', name: 'UniProt', ar: 'UniProt', url: 'https://www.uniprot.org/',
        kind: 'data', access: 'free', level: 'advanced', disc: ['biology'],
        about: 'A reference database of protein sequences and functions.',
        uses: ['Look up a protein, its sequence and function', 'Download data for analysis', 'Link a protein to references'],
    },
    {
        id: 'uci-ml', name: 'UCI Machine Learning Repository', ar: 'UCI Machine Learning Repository', url: 'https://archive.ics.uci.edu/',
        kind: 'data', access: 'free', level: 'beginner', disc: ['cs', 'ai'],
        about: 'Ready-made datasets for machine learning experiments, from small classic sets to very large ones.',
        uses: ['Run machine learning experiments on ready data', 'Learn classification and regression', 'Compare your results with baselines'],
    },
    {
        id: 'plos-one', name: 'PLOS ONE', ar: 'PLOS ONE', url: 'https://journals.plos.org/plosone/',
        kind: 'publisher', access: 'free', level: 'intermediate', disc: [],
        about: 'A peer-reviewed open access journal (Gold OA) covering all scientific fields. Reading is free, but publishing carries a processing fee for the researcher.',
        uses: ['Read full articles without a subscription', 'See what a scientific paper looks like', 'Publish your research (for a fee)'],
    },
    /* ---------- Learning paths ---------- */
    {
        id: 'inasp', name: 'INASP Learn', ar: 'INASP Learn', url: 'https://learn.inasp.info/',
        kind: 'course', access: 'free', level: 'beginner', disc: [],
        about: 'Free courses in research skills and academic publishing.',
        uses: ['Research basics from scratch', 'Academic reading and writing skills', 'Preparing to publish'],
    },
    {
        id: 'coursera', name: 'Coursera', ar: 'Coursera', url: 'https://www.coursera.org/',
        kind: 'course', access: 'subscription', level: 'beginner', disc: [],
        about: 'University courses in research methods and analysis. Some courses are free to audit; the certificate or full content is usually paid.',
        uses: ['Courses in research methods', 'Courses in data analysis', 'Follow a complete specialisation in order'],
    },
    {
        id: 'edraak', name: 'Edraak', ar: 'Edraak', url: 'https://www.edraak.org/',
        kind: 'course', access: 'free', level: 'beginner', disc: [],
        about: 'An Arabic open-education platform with tracks in research and study skills.',
        uses: ['Learn in Arabic with no language barrier', 'Research and writing basics', 'Study skills and time management'],
    },
    {
        id: 'rwaq', name: 'Rwaq', ar: 'Rwaq', url: 'https://www.rwaq.org/',
        kind: 'course', access: 'subscription', level: 'beginner', disc: [],
        about: 'An Arabic platform for open courses, with courses in research methods and academic writing.',
        note: 'Some courses are paid (the academic skills course, for example, at SAR 34.5), so check the course page before registering.',
        uses: ['Arabic courses in research methods', 'Training in academic writing', 'An introduction to statistics and analysis'],
    },
    {
        id: 'daad-egypt', name: 'DAAD Egypt', ar: 'DAAD Egypt', url: 'https://www.daad-egypt.org/',
        kind: 'opportunity', access: 'free', level: 'advanced', disc: [],
        about: 'Scholarships, research funding and study opportunities for Egyptian researchers from the German Academic Exchange Service.',
        uses: ['Study and research scholarships', 'Funding for research projects', 'Training and exchange opportunities'],
    },

    /* ---------- Arabic-language sources ---------- */
    {
        id: 'e-marefa', name: 'e-Marefa', ar: 'e-Marefa', url: 'https://www.e-marefa.net/',
        kind: 'database', access: 'subscription', level: 'intermediate', disc: [],
        about: 'An Arabic database of peer-reviewed journals and articles. Access is usually through an institutional subscription.',
        uses: ['Peer-reviewed research and articles in Arabic', 'Search Arabic journals', 'Cite trustworthy Arabic sources'],
    },
    {
        id: 'mandumah', name: 'Dar Almandumah', ar: 'Dar Almandumah', url: 'https://mandumah.com/',
        kind: 'database', access: 'subscription', level: 'intermediate', disc: [],
        about: 'Arabic databases of university theses and journals. Subscription is usually institutional.',
        uses: ['Arabic university theses', 'Arabic scientific journals', 'Search by topic or researcher'],
    },
    {
        id: 'almanhal', name: 'Al Manhal', ar: 'Al Manhal', url: 'https://www.almanhal.com/',
        kind: 'database', access: 'subscription', level: 'intermediate', disc: [],
        about: 'An Arabic digital library of books, journals and university theses.',
        uses: ['Arabic books and references', 'Journals and theses', 'Search inside Arabic texts'],
    },
    {
        id: 'sdl', name: 'Saudi Digital Library', ar: 'Saudi Digital Library', url: 'https://sdl.edu.sa/',
        kind: 'database', access: 'subscription', level: 'intermediate', disc: [],
        about: 'A digital library with Arabic and foreign sources, usually available through subscribing universities.',
        uses: ['Arabic and foreign sources in one place', 'Access through a university subscription', 'Many journals and databases'],
    },

    /* ---------- Journal guidance and indexes ---------- */
    {
        id: 'doaj', name: 'DOAJ', ar: 'DOAJ', url: 'https://doaj.org/',
        kind: 'index', access: 'free', level: 'beginner', disc: [],
        about: 'The directory of open access journals: it shows which peer-reviewed journals make their content free.',
        uses: ['Find a peer-reviewed open access journal', 'Publish without fees', 'Check a journal\'s open access policy'],
    },
    {
        id: 'thinkchecksubmit', name: 'Think.Check.Submit.', ar: 'Think.Check.Submit.', url: 'https://thinkchecksubmit.org/',
        kind: 'index', access: 'free', level: 'beginner', disc: [],
        about: 'A short checklist for making sure a journal is trustworthy before you send your paper.',
        uses: ['Check whether a journal is trustworthy', 'Avoid predatory journals', 'Review the journal before submitting'],
    },
    {
        id: 'cope', name: 'COPE', ar: 'COPE', url: 'https://publicationethics.org/',
        kind: 'index', access: 'free', level: 'intermediate', disc: [],
        about: 'The Committee on Publication Ethics: guidance on research, peer review and publishing ethics.',
        uses: ['Learn the rules of publishing ethics', 'Understand the peer review process', 'Handle authorship and citation problems'],
    },
    {
        id: 'mjl', name: 'Master Journal List', ar: 'Master Journal List', url: 'https://mjl.clarivate.com/',
        kind: 'index', access: 'free', level: 'intermediate', disc: [],
        about: 'The list of journals indexed in Web of Science, useful for checking whether a journal is accredited and indexed.',
        uses: ['Check whether a journal is indexed', 'Compare journals before publishing', 'Verify a journal\'s official name'],
    },

    /* ---------- Publishers ---------- */
    {
        id: 'nature', name: 'Nature', ar: 'Nature', url: 'https://www.nature.com/',
        kind: 'publisher', access: 'subscription', level: 'advanced', disc: [],
        about: 'Nature\'s science journals in the natural and life sciences. Many articles are subscription-only, some are open access.',
        uses: ['Read high-impact research', 'Follow science news', 'See how scientific writing reads'],
    },
    {
        id: 'science', name: 'Science (AAAS)', ar: 'Science (AAAS)', url: 'https://www.science.org/',
        kind: 'publisher', access: 'subscription', level: 'advanced', disc: [],
        about: 'Science journal from the American Association for the Advancement of Science. Full content is subscription-only.',
        uses: ['Research across all branches of science', 'Science news and reports', 'High-impact references'],
    },
    {
        id: 'acs', name: 'ACS Publications', ar: 'ACS Publications', url: 'https://pubs.acs.org/',
        kind: 'publisher', access: 'subscription', level: 'advanced', disc: ['chemistry'],
        about: 'Journals of the American Chemical Society in chemistry and related sciences.',
        uses: ['Published chemistry research', 'Publishing guidelines in chemistry', 'Specialised reviews'],
    },
    {
        id: 'aps', name: 'APS Journals', ar: 'APS Journals', url: 'https://journals.aps.org/',
        kind: 'publisher', access: 'subscription', level: 'advanced', disc: ['physics'],
        about: 'Journals of the American Physical Society, including Physical Review.',
        uses: ['Fundamental physics research', 'Reviews in physics', 'Follow condensed matter physics research'],
    },
    {
        id: 'iop', name: 'IOPscience', ar: 'IOPscience', url: 'https://iopscience.iop.org/',
        kind: 'publisher', access: 'subscription', level: 'advanced', disc: ['physics'],
        about: 'The journal platform of the UK Institute of Physics (IOP).',
        uses: ['Applied physics research', 'Sources for astrophysics and environmental physics', 'Publishing guidelines'],
    },
    {
        id: 'sciencedirect', name: 'ScienceDirect (Elsevier)', ar: 'ScienceDirect (Elsevier)', url: 'https://www.sciencedirect.com/',
        kind: 'publisher', access: 'subscription', level: 'advanced', disc: [],
        about: 'Elsevier\'s platform for science, engineering and medical research. Abstracts are available; full text is subscription-only.',
        uses: ['Search millions of articles', 'Read abstracts for free', 'Full access through a university subscription'],
    },
    {
        id: 'springer', name: 'SpringerLink', ar: 'SpringerLink', url: 'https://link.springer.com/',
        kind: 'publisher', access: 'subscription', level: 'advanced', disc: [],
        about: 'Springer\'s platform for scientific journals and books.',
        uses: ['Journals and books in the sciences', 'Chapters of reference books', 'Abstracts and introductions to specialised topics'],
    },
    {
        id: 'wiley', name: 'Wiley Online Library', ar: 'Wiley Online Library', url: 'https://onlinelibrary.wiley.com/',
        kind: 'publisher', access: 'subscription', level: 'advanced', disc: [],
        about: 'Wiley journals and books in science, engineering and medicine.',
        uses: ['Research across many disciplines', 'Reference books', 'Scientific reviews'],
    },
    {
        id: 'oup', name: 'Oxford Academic', ar: 'Oxford Academic', url: 'https://academic.oup.com/',
        kind: 'publisher', access: 'subscription', level: 'advanced', disc: [],
        about: 'Oxford University Press journals and books.',
        uses: ['Journals in the basic sciences', 'Academic books', 'Specialised reviews'],
    },
    {
        id: 'tandf', name: 'Taylor & Francis Online', ar: 'Taylor & Francis Online', url: 'https://www.tandfonline.com/',
        kind: 'publisher', access: 'subscription', level: 'advanced', disc: [],
        about: 'The Taylor & Francis platform for scientific journals across many disciplines.',
        uses: ['Journals in science and environment', 'Applied research', 'Publishing guidelines'],
    },
];

/* ---------- Courses ----------
   Each course page was opened and its free status read from the provider's own
   pages. Access is stated exactly as the provider states it. */

export type CourseLang = 'ar' | 'en' | 'both';
export type CourseTopic = 'basics' | 'writing' | 'stats' | 'data';
export const COURSE_TOPIC: Record<CourseTopic, string> = {
    basics: 'Research basics and method',
    writing: 'Writing and publishing',
    stats: 'Statistics and data analysis',
    data: 'Programming and data tools',
};
export const COURSE_LANG: Record<CourseLang, string> = { ar: 'English', en: 'English', both: 'AR / EN' };

export type Course = {
    id: string; title: string; provider: string; providerAr: string; url: string;
    lang: CourseLang; level: ResLevel; access: ResAccess; topic: CourseTopic;
    about: string; note: string;
};

export const COURSES: Course[] = [
    {
        id: 'c-arps-method', title: 'Research methodology programmes (short diploma and specialist preparation)', provider: 'ARPS', providerAr: 'ARPS',
        url: 'https://arps.cc/ar/domains/k14/', lang: 'both', level: 'beginner', access: 'free', topic: 'basics',
        about: 'Programmes in research methodology, qualitative research, literature review and critical thinking, in Arabic and English.',
        note: 'All lessons and exercises are free and the certificate is optional, per the platform page.',
    },
    {
        id: 'c-edraak-prbs', title: 'Principles of Research in Biological Sciences', provider: 'Edraak', providerAr: 'Edraak',
        url: 'https://www.edraak.org/en/programs/course/prbs100-v2018-sp-2/', lang: 'ar', level: 'beginner', access: 'free', topic: 'basics',
        about: 'An introduction to the principles of research in the biological sciences from the Edraak platform.',
        note: 'Edraak states that enrolling in any course is free and includes a free certificate.',
    },
    {
        id: 'c-elsevier-ra', title: 'Elsevier Researcher Academy', provider: 'Elsevier', providerAr: 'Elsevier',
        url: 'https://researcheracademy.elsevier.com/', lang: 'en', level: 'intermediate', access: 'free', topic: 'writing',
        about: 'A complete track: preparing research, writing, the publishing process, peer review, and communicating research. More than 140 modules.',
        note: 'The site itself describes these as free e-learning resources.',
    },
    {
        id: 'c-ocw-1805', title: 'Introduction to Probability and Statistics (18.05)', provider: 'MIT OpenCourseWare', providerAr: 'MIT OpenCourseWare',
        url: 'https://ocw.mit.edu/courses/18-05-introduction-to-probability-and-statistics-spring-2022/', lang: 'en', level: 'intermediate', access: 'free', topic: 'stats',
        about: 'A full university course in probability and statistics: lectures, assignments and open notes.',
        note: 'Open materials with no registration and no certificate.',
    },
    {
        id: 'c-khan-stats', title: 'Statistics and Probability', provider: 'Khan Academy', providerAr: 'Khan Academy',
        url: 'https://www.khanacademy.org/math/statistics-probability', lang: 'en', level: 'beginner', access: 'free', topic: 'stats',
        about: 'A simple explanation of statistics and probability with video and exercises, a good start before analysing research data.',
        note: 'Khan Academy is a non-profit and the content is free.',
    },
    {
        id: 'c-delft-rm', title: 'Multidisciplinary Research Methods for Engineers', provider: 'DelftX on edX', providerAr: 'DelftX on edX',
        url: 'https://www.edx.org/learn/engineering/delft-university-of-technology-multidisciplinary-research-methods-for-engineers', lang: 'en', level: 'intermediate', access: 'free', topic: 'basics',
        about: 'Multidisciplinary research methods: study design and data collection.',
        note: 'The free audit track is available for a limited time; the certificate and assessments are paid, per edX policy.',
    },
    {
        id: 'c-carpentries', title: 'The Carpentries lessons (Data Carpentry and Software Carpentry)', provider: 'The Carpentries', providerAr: 'The Carpentries',
        url: 'https://carpentries.org/lessons/', lang: 'en', level: 'intermediate', access: 'free', topic: 'data',
        about: 'Hands-on lessons in Python, R, SQL and the shell for cleaning and analysing research data.',
        note: 'The lessons are licensed under Creative Commons and open to everyone.',
    },
    {
        id: 'c-cs50p', title: "CS50's Introduction to Programming with Python", provider: 'Harvard CS50', providerAr: 'Harvard CS50',
        url: 'https://cs50.harvard.edu/python/', lang: 'en', level: 'beginner', access: 'free', topic: 'data',
        about: 'A ten-week course in programming with Python from scratch, with lectures and exercises, suitable before any data analysis.',
        note: 'The page says anyone can take the course free through OpenCourseWare. The verified edX certificate is optional and paid.',
    },
    {
        id: 'c-kaggle-learn', title: 'Kaggle Learn (Python, Pandas, Data Visualization, Intro to ML)', provider: 'Kaggle', providerAr: 'Kaggle',
        url: 'https://www.kaggle.com/learn', lang: 'en', level: 'beginner', access: 'free', topic: 'data',
        about: 'Short hands-on lessons in Python, Pandas, data visualization and an introduction to machine learning.',
        note: 'The page says the courses cost you nothing.',
    },
    {
        id: 'c-ocw-6001', title: 'Introduction to Computer Science and Programming in Python (6.0001)', provider: 'MIT OpenCourseWare', providerAr: 'MIT OpenCourseWare',
        url: 'https://ocw.mit.edu/courses/6-0001-introduction-to-computer-science-and-programming-in-python-fall-2016/', lang: 'en', level: 'beginner', access: 'free', topic: 'data',
        about: 'A full university course in programming fundamentals in Python for people with no previous experience.',
        note: 'Open materials under a CC BY-NC-SA licence, without a certificate.',
    },
    {
        id: 'c-r4ds', title: 'R for Data Science (2nd edition)', provider: 'Hadley Wickham et al.', providerAr: 'Hadley Wickham et al.',
        url: 'https://r4ds.hadley.nz/', lang: 'en', level: 'intermediate', access: 'free', topic: 'data',
        about: 'A practical book on importing, cleaning, analysing and charting data in R.',
        note: 'The site says it is free and will stay free (CC BY-NC-ND 3.0 licence).',
    },
    {
        id: 'c-progit', title: 'Pro Git (the full book)', provider: 'Git', providerAr: 'Git',
        url: 'https://git-scm.com/book/en/v2', lang: 'en', level: 'beginner', access: 'free', topic: 'data',
        about: 'A complete book on Git for managing versions of code and research files.',
        note: 'The whole book is available under a Creative Commons licence, per the page.',
    },
    {
        id: 'c-psu-stat200', title: 'STAT 200: Elementary Statistics', provider: 'Penn State', providerAr: 'Penn State',
        url: 'https://online.stat.psu.edu/stat200/', lang: 'en', level: 'beginner', access: 'free', topic: 'stats',
        about: 'Course notes for introductory statistics from the Statistics Department at Penn State.',
        note: 'The page says the notes are free under CC BY-NC 4.0. Official enrolment in the course is something else.',
    },
    {
        id: 'c-ocw-18650', title: 'Statistics for Applications (18.650)', provider: 'MIT OpenCourseWare', providerAr: 'MIT OpenCourseWare',
        url: 'https://ocw.mit.edu/courses/18-650-statistics-for-applications-fall-2016/', lang: 'en', level: 'advanced', access: 'free', topic: 'stats',
        about: 'An advanced course in applied statistics, for readers with a grounding in probability.',
        note: 'Open materials with no registration and no certificate.',
    },
    {
        id: 'c-rising-scholars', title: 'Rising Scholars (research communication and proposal writing)', provider: 'INASP AuthorAID', providerAr: 'INASP AuthorAID',
        url: 'https://www.authoraid.info/en/', lang: 'en', level: 'beginner', access: 'free', topic: 'writing',
        about: 'Online courses in research communication and writing research proposals.',
        note: 'The page says the courses are free and run on Moodle. I have not verified the specific topics and dates.',
    },
    {
        id: 'c-overleaf-latex', title: 'Learn LaTeX in 30 minutes', provider: 'Overleaf', providerAr: 'Overleaf',
        url: 'https://www.overleaf.com/learn/latex/Learn_LaTeX_in_30_minutes', lang: 'en', level: 'beginner', access: 'free', topic: 'writing',
        about: 'A quick guide to writing your first LaTeX file for papers and reports.',
        note: 'A free guide on the Overleaf site, not a course with a certificate.',
    },
];

RESOURCES.push(...COURSES.map((c): Resource => ({
    id: c.id, name: c.title, ar: `${c.providerAr} — ${COURSE_LANG[c.lang]}`, url: c.url,
    kind: 'course', access: c.access, level: c.level, disc: [],
    about: c.about, uses: [], note: c.note,
})));

export const resourceById = (id: string) => RESOURCES.find(r => r.id === id);

/* ---------- Research Academy ---------- */

export type Stage = { id: string; n: number; en: string; ar: string; level: ResLevel; bullets: string[]; outcome: string };

export const ACADEMY_STAGES: Stage[] = [
    {
        id: 'intro', n: 1, en: 'Introduction to Scientific Research', ar: 'Introduction to Scientific Research', level: 'beginner',
        bullets: ['What scientific research is and why it matters', 'Types of scientific research', 'The difference between academic research and a course project', 'The steps of preparing a research paper'],
        outcome: 'You know what scientific research is, how it differs from a course project, and the steps from the first idea to the final submission.',
    },
    {
        id: 'skills', n: 2, en: 'Research Skills', ar: 'Research Skills', level: 'beginner',
        bullets: ['How to choose a suitable research topic', 'Defining the research problem', 'Writing research questions and objectives', 'How to find a research idea you can actually carry out'],
        outcome: 'You come out with a clear research topic, a research question and specific objectives you can finish in the time you have.',
    },
    {
        id: 'literature', n: 3, en: 'Literature Review', ar: 'Literature Review', level: 'intermediate',
        bullets: ['Searching for earlier studies', 'Reading scientific papers', 'Analysing and evaluating earlier studies', 'Identifying the research gap'],
        outcome: 'You can read a paper quickly and know its parts, and identify the gap your research will fill.',
    },
    {
        id: 'methodology', n: 4, en: 'Research Methodology', ar: 'Research Methodology', level: 'intermediate',
        bullets: ['Designing scientific experiments', 'Choosing the right methodology', 'Collecting and documenting data', 'Basics of handling samples and measurements'],
        outcome: 'You choose a methodology that fits your research question and design an experiment or study you can repeat and document.',
    },
    {
        id: 'analysis', n: 5, en: 'Data Analysis', ar: 'Data Analysis', level: 'intermediate',
        bullets: ['Basics of data analysis', 'Getting to know the software used for analysis', 'Presenting results as charts', 'Interpreting scientific results'],
        outcome: 'You turn your data into understandable numbers and charts, and interpret them without going beyond what the data says.',
    },
    {
        id: 'writing', n: 6, en: 'Scientific Writing', ar: 'Scientific Writing', level: 'intermediate',
        bullets: ['How to write a scientific paper', 'Writing the abstract', 'Introduction, methodology, results and discussion', 'Writing references and scientific citations'],
        outcome: 'You write a full paper with its sections and consistent references, with no citation mistakes.',
    },
    {
        id: 'publishing', n: 7, en: 'Publishing & Academic Ethics', ar: 'Publishing & Academic Ethics', level: 'advanced',
        bullets: ['Choosing the right scientific journal', 'Understanding peer review', 'Publishing requirements', 'Research ethics', 'Avoiding plagiarism'],
        outcome: 'You know how to pick a trustworthy journal, understand the review process, and avoid plagiarism and predatory journals.',
    },
];

export const ACADEMY_FORMATS = [
    'Structured teaching courses',
    'Videos and lectures',
    'Written articles and guides',
    'Teaching PDFs',
    'Hands-on practice and training projects',
];

/* ---------- Tool functions ---------- */

export const TOOL_FUNCTIONS: { id: string; en: string; ar: string; note: string; ids: string[] }[] = [
    { id: 'discovery', en: 'Research Discovery', ar: 'الوصول للأبحاث', note: 'Use these to find the papers that fit your topic.', ids: ['google-scholar', 'semantic-scholar', 'connected-papers', 'crossref'] },
    { id: 'refs', en: 'Reference Management', ar: 'إدارة المراجع', note: 'Use these to gather sources and produce a reference list.', ids: ['zotero'] },
    { id: 'writing', en: 'Academic Writing', ar: 'Academic Writing', note: 'Use these to write your paper in a structured scientific format.', ids: ['overleaf'] },
    { id: 'analysis', en: 'Data Analysis', ar: 'Data Analysis', note: 'Use these to analyse data and run models.', ids: ['colab'] },
    { id: 'viz', en: 'Visualization', ar: 'Visualization', note: 'Use these to produce clear charts of your results.', ids: ['datawrapper'] },
    { id: 'identity', en: 'Research Identity', ar: 'Research Identity', note: 'Use these to make your name as a researcher distinct and to link your papers.', ids: ['orcid'] },
];

/* ---------- Journal guidance ---------- */

export const JOURNAL_CHECKS: { q: string; a: string }[] = [
    { q: 'Is the journal listed in a recognised directory?', a: 'Look for the journal name in DOAJ if it is open access, and in the Master Journal List if you are checking Web of Science indexing.'},
    { q: 'Who is the publisher?', a: 'A known publisher with a clear scientific body is a reassuring sign. An unknown publisher with no history and no known editorial members is a red flag.'},
    { q: 'Is the editorial board real and known?', a: 'Check the editorial board names, their affiliations and their papers. Names you cannot find, or fake affiliations, mean a predatory journal.'},
    { q: 'Is peer review clearly described?', a: 'A peer-reviewed journal explains the review process and how long it takes. If there is no detail about review at all, be careful.'},
    { q: 'Are the fees clear before you submit?', a: 'Fees must be stated before you submit. Asking for large fees after acceptance, or before review without explanation, is a red flag.'},
    { q: 'Does the site look professional?', a: 'Many language errors, stolen images, adverts and vague addresses are all signs the journal is not serious.'},
    { q: 'Do they promise very fast acceptance?', a: 'Promises like "published in 48 hours" or guaranteed acceptance with no real review are a strong sign of a predatory journal.'},
];

export const JOURNAL_TYPES: { ar: string; en: string; text: string }[] = [
    { ar: 'Peer-reviewed journal', en: 'Peer-reviewed journal', text: 'Experts in the field review the research before publication. This is the primary source to rely on.' },
    { ar: 'Preprint repository', en: 'Preprint repository', text: 'Like arXiv: research is posted before review. Useful for following quickly, but not peer-reviewed research.' },
    { ar: 'Open access journal', en: 'Open access journal', text: 'Content is free for the reader, and the publisher usually charges a publication fee to the researcher or their institution.' },
    { ar: 'Predatory journal', en: 'Predatory journal', text: 'It charges fees without real review. Its name resembles known journals and its promises are big.' },
];

/* ---------- Journey ---------- */

export const JOURNEY: { n: number; title: string; text: string; to: string; cta: string }[] = [
    { n: 1, title: 'Start with the basics', text: 'Read the first two stages of the Research Academy: what scientific research is, and how to choose a topic and a research question.', to: '/research/academy', cta: 'Research Academy' },
    { n: 2, title: 'Choose your field', text: 'Open your field and see the databases and repositories that serve it.', to: '/research/resources', cta: 'Science library' },
    { n: 3, title: 'Read and evaluate', text: 'Learn to read a scientific paper and identify the research gap, and use the research discovery tools.', to: '/research/tools', cta: 'Researcher tools' },
    { n: 4, title: 'Write and document', text: 'Write with the sections of a scientific paper, organise your references with Zotero and write in Overleaf.', to: '/research/tools', cta: 'Writing tools' },
    { n: 5, title: 'Publish safely', text: 'Before you send to any journal, make sure it is trustworthy and not predatory, and know the difference between peer-reviewed and preprint.', to: '/research/journals', cta: 'Publishing guide' },
];

export const FEATURED_IDS = ['google-scholar', 'pubmed', 'arxiv-physics', 'zotero', 'doaj', 'hf-papers'];

/* ---------- Internal search ---------- */

const norm = (s: string) => s.toLowerCase()
    .replace(/[ً-ْٰـ]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ').trim();

export type ResearchHit = { id: string; title: string; sub: string; to: string; kind: string };

export const RESEARCH_INDEX: ResearchHit[] = (() => {
    const hits: ResearchHit[] = [];
    for (const r of RESOURCES) {
        hits.push({
            id: `res-${r.id}`,
            title: r.name,
            sub: [r.ar, KIND_LABEL[r.kind].ar, r.disc.length ? r.disc.map(discAr).join(' · ') : 'All fields'].join(' — '),
            to: r.disc.length ? `/research/discipline/${r.disc[0]}` : '/research/resources',
            kind: 'Scientific source',
        });
    }
    for (const s of ACADEMY_STAGES) {
        hits.push({ id: `stage-${s.id}`, title: `Stage ${s.n}: ${s.en}`, sub: s.en, to: '/research/academy', kind: 'Research academy' });
    }
    for (const d of RESEARCH_DISCIPLINES) {
        hits.push({ id: `disc-${d.id}`, title: d.en, sub: `${d.en} — ${d.blurb}`, to: `/research/discipline/${d.id}`, kind: 'Field' });
    }
    return hits;
})();

export function searchResearch(query: string, limit = 8): ResearchHit[] {
    const tokens = norm(query).split(' ').filter(Boolean);
    if (!tokens.length) return [];
    const scored = RESEARCH_INDEX
        .map(h => {
            const k = norm(`${h.title} ${h.sub} ${h.kind}`);
            if (!tokens.every(t => k.includes(t))) return null;
            const titleHit = tokens.every(t => norm(h.title).includes(t));
            return { h, score: titleHit ? 2 : 1 };
        })
        .filter((x): x is { h: ResearchHit; score: number } => x !== null)
        .sort((a, b) => b.score - a.score);
    return scored.slice(0, limit).map(x => x.h);
}
