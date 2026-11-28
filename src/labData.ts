/* Lab coverage map. Every chip is either an embedded simulation (runs in the page,
   loaded from the owner's own server) or an external link that opens in a new tab.
   Sources and licenses were read from their own pages; see SOURCES. */

export type Chip =
    | { k: 'phet'; id: string; l: string; ar?: boolean }
    | { k: 'fendt'; f: string; l: string }
    | { k: 'ray'; l: string }
    | { k: 'link'; l: string; u: string; s: string };

export type Row = { t: string; chips: Chip[] };
export type Section = { id: string; ar: string; note?: string; rows: Row[]; missing: string };

const P = (id: string, l: string, ar = true): Chip => ({ k: 'phet', id, l, ar });
const F = (f: string, l: string): Chip => ({ k: 'fendt', f, l });
const L = (l: string, u: string, s: string): Chip => ({ k: 'link', l, u, s });

export const SOURCES: { key: string; name: string; license: string; url: string; mode: string }[] = [
    { key: 'phet', name: 'PhET Interactive Simulations, University of Colorado Boulder', license: 'CC BY-NC 4.0', url: 'https://phet.colorado.edu', mode: 'تشغيل داخل الصفحة' },
    { key: 'fendt', name: 'Walter Fendt, Apps on Physics', license: 'مجاني للاستخدام غير التجاري مع بقاء حقوق النشر والرابط الأصلي', url: 'https://www.walter-fendt.de/html5/phen/', mode: 'تشغيل داخل الصفحة من موقعه الأصلي' },
    { key: 'ray', name: 'Ray Optics Simulation', license: 'Apache 2.0', url: 'https://phydemo.app/ray-optics/', mode: 'تشغيل داخل الصفحة' },
    { key: 'vlab', name: 'Virtual Labs (وزارة التعليم الهندية)', license: 'CC BY-NC-SA 3.0', url: 'https://vlab.co.in/', mode: 'رابط فقط (الموقع كان واقعا وقت الفحص)' },
    { key: 'chemcollective', name: 'ChemCollective, Carnegie Mellon University', license: 'CC BY-NC-ND 3.0', url: 'https://chemcollective.org/vlabs', mode: 'رابط فقط' },
    { key: 'others', name: 'باقي الروابط (oPhysics, Falstad, Tinkercad, ChemReaX, 3Dmol/NGL/Mol*, LabXchange, eSkeletons, DigiMorph, Sketchfab/MorphoSource, معامل الأنسجة، BioDigital، Radiopaedia، NetLogo، Stellarium، NASA، Fast Plants وغيرها)', license: 'لكل موقع شروطه، وبعضها يتطلب حسابا مجانيا', url: '', mode: 'رابط فقط، بيفتح عند صاحبه' },
];

export const SECTIONS: Section[] = [
    {
        id: 'physics', ar: 'الفيزياء',
        rows: [
            { t: 'البندول البسيط وتعيين g', chips: [P('pendulum-lab', 'Pendulum Lab'), F('pendulum_en.htm', 'Simple Pendulum')] },
            { t: 'الزنبرك وقانون هوك', chips: [P('masses-and-springs', 'Masses and Springs'), F('springpendulum_en.htm', 'Spring Pendulum')] },
            { t: 'المستوى المائل والاحتكاك', chips: [P('forces-and-motion-basics', 'Forces and Motion'), P('friction', 'Friction'), F('inclinedplane_en.htm', 'Inclined Plane')] },
            { t: 'حركة بتسارع ثابت', chips: [F('acceleration_en.htm', 'Motion with Constant Acceleration')] },
            { t: 'حركة المقذوفات', chips: [P('projectile-motion', 'Projectile Motion'), F('projectile_en.htm', 'Projectile Motion')] },
            { t: 'قانون نيوتن الثاني وجهاز أتوود', chips: [F('newtonlaw2_en.htm', "Newton's Second Law Experiment")] },
            { t: 'القوى المتزنة وتحليل القوى', chips: [F('equilibriumforces_en.htm', 'Equilibrium of Three Forces'), F('resultant_en.htm', 'Resultant of Forces'), F('forceresolution_en.htm', 'Force Components')] },
            { t: 'العزم والروافع والبكرات', chips: [F('lever_en.htm', 'Lever Principle'), F('pulleysystem_en.htm', 'Pulley System')] },
            { t: 'التصادمات المرنة وغير المرنة', chips: [P('collision-lab', 'Collision Lab'), F('collision_en.htm', 'Elastic and Inelastic Collision'), F('newtoncradle_en.htm', "Newton's Cradle")] },
            { t: 'الحركة الدائرية والقوة المركزية', chips: [F('circularmotion_en.htm', 'Uniform Circular Motion'), F('carousel_en.htm', 'Carousel'), F('looping_en.htm', 'Looping Coaster')] },
            { t: 'الجاذبية وقوانين كبلر', chips: [P('gravity-and-orbits', 'Gravity and Orbits'), F('keplerlaw1_en.htm', "Kepler's First Law"), F('keplerlaw2_en.htm', "Kepler's Second Law"), F('gravity_en.htm', 'Two-Body Problem')] },
            { t: 'ضغط السوائل والطفو', chips: [P('buoyancy', 'Buoyancy'), F('hydrostaticpressure_en.htm', 'Hydrostatic Pressure'), F('buoyantforce_en.htm', 'Buoyant Force')] },
            { t: 'الموجات والأوتار والموجات الواقفة', chips: [P('waves-intro', 'Waves Intro'), P('wave-on-a-string', 'Wave on a String'), F('standingwavereflection_en.htm', 'Standing Wave'), F('standinglongitudinalwaves_en.htm', 'Standing Longitudinal Waves')] },
            { t: 'الرنين والضربات والاهتزازات المقيدة', chips: [F('resonance_en.htm', 'Forced Oscillations'), F('beats_en.htm', 'Beats'), F('coupledpendula_en.htm', 'Coupled Pendula')] },
            { t: 'تأثير دوبلر', chips: [F('dopplereffect_en.htm', 'Doppler Effect')] },
            { t: 'التداخل والحيود', chips: [F('doubleslit_en.htm', 'Double Slit'), F('singleslit_en.htm', 'Single Slit'), F('interference_en.htm', 'Interference of Circular Waves')] },
            { t: 'الانكسار والعدسات والمرايا', chips: [P('bending-light', 'Bending Light'), F('refraction_en.htm', 'Refraction of Light'), F('imageconverginglens_en.htm', 'Converging Lenses'), { k: 'ray', l: 'Ray Optics' }] },
            { t: 'التلسكوب والميكروسكوب', chips: [F('refractor_en.htm', 'Refracting Telescope'), { k: 'ray', l: 'Ray Optics' }] },
            { t: 'الانعكاس الكلي والألياف الضوئية', chips: [{ k: 'ray', l: 'Ray Optics' }, P('bending-light', 'Bending Light')] },
            { t: 'الغازات (بويل وتشارلز والعمليات)', chips: [P('gas-properties', 'Gas Properties'), F('gasprocesses_en.htm', 'Ideal Gas Processes'), F('gas3d_en.htm', 'Particles in an Ideal Gas')] },
            { t: 'الطاقة الحرارية ودورة كارنو', chips: [P('energy-forms-and-changes', 'Energy Forms and Changes'), F('carnotcycle_en.htm', 'Carnot Cycle')] },
            { t: 'الكهرباء الساكنة وكولوم والمجال', chips: [P('balloons-and-static-electricity', 'Balloons and Static Electricity'), P('charges-and-fields', 'Charges and Fields')] },
            { t: 'قانون أوم والتوالي والتوازي', chips: [P('circuit-construction-kit-dc', 'Circuit Construction Kit: DC'), F('ohmslaw_en.htm', "Ohm's Law"), F('combinationresistors_en.htm', 'Combinations of Resistors')] },
            { t: 'قنطرة ويتستون والبوتنشيومتر', chips: [F('wheatstonebridge_en.htm', "Wheatstone's Bridge"), F('potentiometer_en.htm', 'Potentiometer')] },
            { t: 'دوائر التيار المتردد والرنين', chips: [F('accircuits_en.htm', 'Simple AC Circuits'), F('combinationrlc_en.htm', 'RLC Combinations'), F('oscillatingcircuit_en.htm', 'Oscillating Circuit')] },
            { t: 'المغناطيسية وقوة لورنتز', chips: [F('magneticfieldbar_en.htm', 'Bar Magnet Field'), F('magneticfieldwire_en.htm', 'Current-Carrying Wire Field'), F('lorentzforce_en.htm', 'Lorentz Force')] },
            { t: 'المولد والموتور والحث', chips: [P('faradays-law', "Faraday's Law"), F('generator_en.htm', 'Generator'), F('electricmotor_en.htm', 'DC Motor')] },
            { t: 'الموجات الكهرومغناطيسية', chips: [F('electromagneticwave_en.htm', 'Electromagnetic Wave')] },
            { t: 'الإلكترونيات (دايود وترانزستور وبوابات)', chips: [L('Falstad Circuit Simulator', 'https://www.falstad.com/mathphysics.html', 'Falstad'), L('Tinkercad Circuits (حساب مجاني)', 'https://www.tinkercad.com/circuits', 'Autodesk')] },
            { t: 'التأثير الكهروضوئي', chips: [P('photoelectric-effect', 'Photoelectric Effect (English)', false), F('photoeffect_en.htm', 'Photoelectric Effect')] },
            { t: 'نموذج بور وطيف الهيدروجين', chips: [P('models-of-the-hydrogen-atom', 'Models of the Hydrogen Atom'), F('bohrmodel_en.htm', "Bohr's Theory")] },
            { t: 'تجربة رذرفورد', chips: [F('rutherfordscattering_en.htm', 'Rutherford Scattering')] },
            { t: 'التحلل الإشعاعي وعمر النصف', chips: [P('alpha-decay', 'Alpha Decay'), F('lawdecay_en.htm', 'Law of Radioactive Decay'), F('decaychains_en.htm', 'Decay Chains')] },
            { t: 'حيود براج والجوامد', chips: [F('braggreflection_en.htm', 'Bragg Reflection')] },
            { t: 'النسبية وتمدد الزمن', chips: [F('timedilation_en.htm', 'Time Dilation')] },
            { t: 'عزم القصور والطاقة الدورانية', chips: [L('oPhysics', 'https://ophysics.com/', 'oPhysics'), L('myPhysicsLab', 'https://www.myphysicslab.com/', 'myPhysicsLab, Apache 2.0')] },
            { t: 'برنولي والجريان', chips: [L('oPhysics (Fluids)', 'https://ophysics.com/', 'oPhysics')] },
            { t: 'الفلك', chips: [L('Stellarium Web', 'https://stellarium-web.org/', 'Stellarium'), L('NASA Eyes', 'https://eyes.nasa.gov/', 'NASA')] },
        ],
        missing: 'أدوات القياس (فيرنييه وميكرومتر)، معامل يونج، اللزوجة (ستوكس)، التوتر السطحي، المسعر والحرارة النوعية، التوصيل الحراري، الاستقطاب، حلقات نيوتن، الشبكة الحيودية والسبكترومتر، الليزر، e/m، ميليكان، فرانك-هيرتز، تأثير هول، عداد جايجر، أشعة إكس، الرنين المغناطيسي النووي، التوصيل الفائق، الانبعاث الحراري.',
    },
    {
        id: 'chemistry', ar: 'الكيمياء',
        rows: [
            { t: 'حالات المادة', chips: [P('states-of-matter', 'States of Matter')] },
            { t: 'التركيب الذري والنظائر', chips: [P('build-an-atom', 'Build an Atom'), P('isotopes-and-atomic-mass', 'Isotopes and Atomic Mass')] },
            { t: 'أشكال الجزيئات وVSEPR', chips: [P('molecule-shapes', 'Molecule Shapes'), P('build-a-molecule', 'Build a Molecule'), L('Mol* Viewer', 'https://molstar.org/', 'MIT')] },
            { t: 'قطبية الجزيئات', chips: [P('molecule-polarity', 'Molecule Polarity')] },
            { t: 'موازنة المعادلات والمادة المحددة للتفاعل', chips: [P('balancing-chemical-equations', 'Balancing Chemical Equations'), P('reactants-products-and-leftovers', 'Reactants, Products and Leftovers')] },
            { t: 'المولارية والتراكيز', chips: [P('molarity', 'Molarity'), P('concentration', 'Concentration')] },
            { t: 'pH والمحاليل المنظمة', chips: [P('ph-scale', 'pH Scale'), P('acid-base-solutions', 'Acid-Base Solutions')] },
            { t: 'معايرة حمض وقاعدة', chips: [P('acid-base-solutions', 'Acid-Base Solutions'), L('ChemCollective Virtual Lab', 'https://chemcollective.org/vlabs', 'CC BY-NC-ND 3.0'), L('Virtual Labs (India)', 'https://vlab.co.in/', 'CC BY-NC-SA 3.0')] },
            { t: 'معايرة أكسدة واختزال وتكوينية (EDTA)', chips: [L('ChemCollective Virtual Lab', 'https://chemcollective.org/vlabs', 'CC BY-NC-ND 3.0'), L('Virtual Labs (India)', 'https://vlab.co.in/', 'CC BY-NC-SA 3.0')] },
            { t: 'التحليل النوعي للكاتيونات والأنيونات', chips: [L('Virtual Labs: Inorganic Chemistry', 'https://vlab.co.in/', 'CC BY-NC-SA 3.0')] },
            { t: 'الغازات', chips: [P('gas-properties', 'Gas Properties')] },
            { t: 'الاتزان وحركية التفاعل والكيمياء الحرارية', chips: [L('ChemReaX', 'https://www.chemreax.com/', 'ChemReaX'), L('ChemCollective', 'https://chemcollective.org/vlabs', 'CC BY-NC-ND 3.0')] },
            { t: 'قانون بير والامتصاص والفلورة', chips: [P('beers-law-lab', "Beer's Law Lab"), L('Virtual Labs: Spectroscopy', 'https://vlab.co.in/', 'CC BY-NC-SA 3.0')] },
            { t: 'التوصيل الكهربي والبوتنشيومترية والخلايا الكهربية', chips: [L('Virtual Labs: Electroanalytical', 'https://vlab.co.in/', 'CC BY-NC-SA 3.0'), L('ChemCollective', 'https://chemcollective.org/vlabs', 'CC BY-NC-ND 3.0')] },
            { t: 'البروتينات والـDNA (عرض جزيئي)', chips: [L('3Dmol.js', 'https://3dmol.org/', 'BSD-3-Clause'), L('NGL Viewer', 'https://nglviewer.org/ngl/', 'MIT'), L('RCSB PDB', 'https://www.rcsb.org/', 'بيانات مجانية')] },
        ],
        missing: 'التحليل الوزني، التقطير والاستخلاص والتسامي، إعادة التبلور ونقطة الانصهار، الكروماتوغرافيا (ورقية وTLC وعمود)، التحضير العضوي، البلمرات، التحليل الطيفي باللهب وAAS، تفسير IR وNMR وMS، حيود الأشعة السينية، المسعر.',
    },
    {
        id: 'zoology', ar: 'الحيوان والأحياء',
        rows: [
            { t: 'الانتخاب الطبيعي', chips: [P('natural-selection', 'Natural Selection')] },
            { t: 'التعبير الجيني', chips: [P('gene-expression-essentials', 'Gene Expression Essentials')] },
            { t: 'الخلية العصبية', chips: [P('neuron', 'Neuron')] },
            { t: 'الخلية الحيوانية', chips: [L('Biology Simulations: Animal Cell', 'https://biologysimulations.co.uk/simulations/animal-cell/', 'Henry Gauntlett')] },
            { t: 'الانقسام الميتوزي والميوزي', chips: [L('Biology Simulations: Mitosis', 'https://biologysimulations.co.uk/simulations/mitosis/', 'Henry Gauntlett'), L('Biology Simulations: Meiosis', 'https://biologysimulations.co.uk/simulations/meiosis/', 'Henry Gauntlett'), L('DNA Learning Center', 'https://dnalc.cshl.edu/', 'CSHL')] },
            { t: 'القلب والدورة الدموية', chips: [L('Biology Simulations: Heart', 'https://biologysimulations.co.uk/simulations/heart/', 'Henry Gauntlett')] },
            { t: 'الجهاز الهضمي', chips: [L('Biology Simulations: Digestive System', 'https://biologysimulations.co.uk/simulations/digestive-system/', 'Henry Gauntlett')] },
            { t: 'تشريح الضفدع', chips: [L('LabXchange 3D Frog Dissection (حساب مجاني)', 'https://about.labxchange.org/sim-landing-page/3d-virtual-frog-dissection-lab', 'LabXchange'), L('Froggy', 'https://froggy.lbl.gov/cgi-bin/dissect', 'Lawrence Berkeley Lab')] },
            { t: 'الهياكل العظمية والتشريح المقارن', chips: [L('eSkeletons', 'https://www.eskeletons.org/', 'UT Austin'), L('DigiMorph', 'https://www.digimorph.org/index.phtml', 'UT Austin')] },
            { t: 'نماذج ثلاثية الأبعاد للأنواع', chips: [L('MorphoSource', 'https://www.morphosource.org/', 'ترخيص لكل نموذج'), L('Sketchfab', 'https://sketchfab.com/', 'ترخيص لكل نموذج')] },
            { t: 'الأنسجة والشرائح المجهرية', chips: [L('Michigan Histology', 'https://histology.medicine.umich.edu/', 'U. Michigan'), L('IU Virtual Microscopy', 'https://vmicro.iusm.iu.edu/', 'Indiana U.'), L('Iowa Virtual Slidebox', 'https://www.mbfbioscience.com/iowavirtualslidebox/', 'U. Iowa')] },
            { t: 'الأجنة (قنفذ البحر)', chips: [L('Virtual Urchin', 'https://www.stanford.edu/group/Urchin/', 'Stanford')] },
            { t: 'اللافقاريات والتصنيف', chips: [L('Animal Diversity Web', 'https://animaldiversity.org/', 'U. Michigan')] },
            { t: 'الوراثة والتقنيات الجزيئية', chips: [L('Learn.Genetics Virtual Labs', 'https://learn.genetics.utah.edu/content/labs/', 'U. Utah'), L('HHMI BioInteractive', 'https://www.biointeractive.org/', 'HHMI')] },
            { t: 'البيئة والتوزيع', chips: [L('Virtual Biology Lab', 'https://virtualbiologylab.org/', 'Virtual Biology Lab'), L('NetLogo Web', 'https://netlogoweb.org/', 'GPL-2.0')] },
        ],
        missing: 'تشريح حقيقي تفاعلي لأي حيوان غير الضفدع، تشريح الحشرات والأسماك، الطفيليات، تحضير الشرائح بالطرق الميكروتقنية، علم وظائف الأعضاء بالتجربة.',
    },
    {
        id: 'anatomy', ar: 'التشريح',
        rows: [
            { t: 'الهيكل العظمي البشري', chips: [L('eSkeletons', 'https://www.eskeletons.org/', 'UT Austin'), L('BioDigital Human (حساب مجاني)', 'https://human.biodigital.com/', 'BioDigital')] },
            { t: 'الأجهزة الداخلية ثلاثية الأبعاد', chips: [L('Zygote Body', 'https://www.zygotebody.com/', 'Zygote Body'), L('BioDigital Human', 'https://human.biodigital.com/', 'BioDigital'), L('Open Anatomy Project', 'https://www.openanatomy.org/', 'Open Anatomy')] },
            { t: 'العضلات والتشريح السطحي', chips: [L('TeachMeAnatomy', 'https://teachmeanatomy.info/', 'TeachMeAnatomy'), L('GetBodySmart', 'https://www.getbodysmart.com/', 'GetBodySmart')] },
            { t: 'الجهاز العصبي والمخ', chips: [L('BioDigital Human', 'https://human.biodigital.com/', 'BioDigital'), P('neuron', 'PhET: Neuron')] },
            { t: 'الأشعة والمقاطع', chips: [L('Radiopaedia', 'https://radiopaedia.org/', 'Radiopaedia')] },
            { t: 'الأنسجة البشرية', chips: [L('Michigan Histology', 'https://histology.medicine.umich.edu/', 'U. Michigan'), L('Histology Guide', 'https://histologyguide.com/', 'كل الحقوق محفوظة')] },
        ],
        missing: 'مفيش مصدر مجاني لتشريح بشري تفاعلي كامل بمستوى كلية الطب. المتاح نماذج وأطالس للمراجعة والمشاهدة.',
    },
    {
        id: 'botany', ar: 'النبات',
        rows: [
            { t: 'تشريح النبات ثلاثي الأبعاد', chips: [L('VRPlants (CC BY 4.0)', 'https://vrplants.cals.ncsu.edu/pb250/', 'NC State University')] },
            { t: 'تركيب الورقة', chips: [L('Biology Simulations: Leaf Structure', 'https://biologysimulations.co.uk/simulations/leaf-structure/', 'Henry Gauntlett')] },
            { t: 'التصنيف والهيرباريوم', chips: [L('NYBG Virtual Herbarium', 'https://www.nybg.org/plant-research-and-conservation/collections-and-databases/virtual-herbarium/', 'NYBG')] },
            { t: 'الطحالب والفطريات', chips: [L('AlgaeBase', 'https://www.algaebase.org/', 'AlgaeBase'), L('Mushroom Observer', 'https://mushroomobserver.org/', 'Mushroom Observer')] },
            { t: 'نمو النبات ومتابعة تجربة', chips: [L('Fast Plants', 'https://fastplants.org/', 'U. Wisconsin')] },
        ],
        missing: 'النتح والتمثيل الضوئي بمحاكاة تفاعلية، الأنسجة النباتية بالمجهر، زراعة الأنسجة، التصنيف العملي.',
    },
];
