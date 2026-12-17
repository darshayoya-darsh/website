/* Real photographs of the objects in the sky map.
   Every entry carries its own credit, licence and the page it came from, and the
   tool shows those three lines under the picture. Files live in public/sky/ so the
   tool never depends on another site staying up. Licences checked on Wikimedia
   Commons on 16 December 2026. */

export type Photo = {
    src: string;
    credit: string;
    licence: string;
    licenceUrl?: string;
    page: string;
    captionEn: string;
    captionAr: string;
};

export const PHOTOS: Record<string, Photo> = {
    Saturn: {
        src: 'sky/Saturn.jpg',
        credit: 'NASA / JPL-Caltech / Space Science Institute (Cassini)',
        licence: 'Public domain (NASA)',
        page: 'https://commons.wikimedia.org/wiki/File:Saturn_during_Equinox.jpg',
        captionEn: 'Saturn at its equinox: the rings are almost edge-on, so the shadows they cast on the planet are long.',
        captionAr: 'زحل وقت الاعتدال: الحلقات شبه جانبية، فظلالها على الكوكب بتبقى طويلة.',
    },
    Jupiter: {
        src: 'sky/Jupiter.jpg',
        credit: 'NASA, ESA, A. Simon (Goddard Space Flight Center) — Hubble',
        licence: 'Public domain (NASA/ESA)',
        page: 'https://commons.wikimedia.org/wiki/File:Jupiter_and_its_shrunken_Great_Red_Spot.jpg',
        captionEn: 'Jupiter from Hubble. The Great Red Spot is the storm that has been shrinking for a century.',
        captionAr: 'المشتري من تلسكوب هابل. البقعة الحمراء عاصفة بتصغر من قرن.',
    },
    Mars: {
        src: 'sky/Mars.jpg',
        credit: 'ESA & MPS for the OSIRIS team (Mars Express)',
        licence: 'CC BY-SA 3.0 IGO',
        licenceUrl: 'https://creativecommons.org/licenses/by-sa/3.0/igo/',
        page: 'https://commons.wikimedia.org/wiki/File:OSIRIS_Mars_true_color.jpg',
        captionEn: 'Mars in true colour from the Mars Express orbiter: the red is iron oxide dust, the dark patches are rock.',
        captionAr: 'المريخ بلونه الحقيقي من مسبار مارس إكسبريس: الأحمر غبار أكسيد حديد، والبقع الغامقة صخور.',
    },
    Venus: {
        src: 'sky/Venus.jpg',
        credit: 'NASA / Ricardo Nunes',
        licence: 'Public domain (NASA)',
        page: 'https://commons.wikimedia.org/wiki/File:Venus-real_color.jpg',
        captionEn: 'Venus has no visible surface: this is the top of a cloud layer of sulphuric acid.',
        captionAr: 'الزهرة ملهاش سطح ظاهر: اللي بتشوفه سحاب من حمض الكبريتيك.',
    },
    Moon: {
        src: 'sky/Moon.jpg',
        credit: 'Gregory H. Revera',
        licence: 'CC BY-SA 3.0',
        licenceUrl: 'https://creativecommons.org/licenses/by-sa/3.0/',
        page: 'https://commons.wikimedia.org/wiki/File:FullMoon2010.jpg',
        captionEn: 'The full Moon. The dark seas are old lava plains; the bright highlands are older still.',
        captionAr: 'القمر بدر كامل. البحار الغامقة سهول لابة قديمة، والمرتفعات الفاتحة أقدم منها.',
    },
    M42: {
        src: 'sky/OrionNebula.jpg',
        credit: 'NASA, ESA, M. Robberto (STScI/ESA) and the Hubble Orion Treasury Team',
        licence: 'Public domain (NASA/ESA)',
        page: 'https://commons.wikimedia.org/wiki/File:Orion_Nebula_-_Hubble_2006_mosaic_18000.jpg',
        captionEn: 'The Orion Nebula, a nursery where stars are forming right now, 1,344 light years away.',
        captionAr: 'سديم الجبار، حضانة نجوم بتتكوّن دلوقتي، على بعد ١٣٤٤ سنة ضوئية.',
    },
    M31: {
        src: 'sky/Andromeda.jpg',
        credit: 'Adam Evans',
        licence: 'CC BY 2.0',
        licenceUrl: 'https://creativecommons.org/licenses/by/2.0/',
        page: 'https://commons.wikimedia.org/wiki/File:Andromeda_Galaxy_(with_h-alpha).jpg',
        captionEn: 'The Andromeda Galaxy, the farthest thing you can see with the naked eye, 2.5 million light years off.',
        captionAr: 'مجرة أندروميدا، أبعد حاجة تشوفها بعينك المجردة، على بعد ٢٫٥ مليون سنة ضوئية.',
    },
    M45: {
        src: 'sky/Pleiades.jpg',
        credit: 'NASA, ESA, AURA/Caltech, Palomar Observatory',
        licence: 'Public domain (NASA/ESA)',
        page: 'https://commons.wikimedia.org/wiki/File:Pleiades_large.jpg',
        captionEn: 'The Pleiades: young blue stars still wrapped in the dust they formed from.',
        captionAr: 'الثريا: نجوم زرقاء شابة لسه محاطة بالغبار اللي اتكوّنت منه.',
    },
    M57: {
        src: 'sky/RingNebula.jpg',
        credit: 'NASA, ESA, C. Robert O\u2019Dell (Vanderbilt University) — Hubble',
        licence: 'Public domain (NASA/ESA)',
        page: 'https://commons.wikimedia.org/wiki/File:Hubble_image_of_the_Ring_Nebula_(Messier_57).jpg',
        captionEn: 'The Ring Nebula: a Sun-like star that threw off its outer layers and left a white dwarf in the middle.',
        captionAr: 'سديم الحلقة: نجم زي شمسنا رمى طبقاته البرّانية وساب قزم أبيض في النص.',
    },
    M1: {
        src: 'sky/CrabNebula.jpg',
        credit: 'NASA, ESA, J. Hester and A. Loll (Arizona State University) — Hubble',
        licence: 'Public domain (NASA/ESA)',
        page: 'https://commons.wikimedia.org/wiki/File:Crab_Nebula.jpg',
        captionEn: 'The Crab Nebula, the wreck of a star that exploded in 1054 and was recorded by Chinese and Arab astronomers.',
        captionAr: 'سديم السرطان، بقايا نجم انفجر سنة ١٠٥٤ وسجّله فلكيون صينيون وعرب.',
    },
};

/* Deep-sky objects drawn on the map, so the photographs above have something to
   attach to. Right ascension and declination in degrees, magnitude as observed. */
export type Deep = { key: string; en: string; ar: string; ra: number; dec: number; mag: number; photo: string };

export const DEEP: Deep[] = [
    { key: 'M42', en: 'Orion Nebula', ar: 'سديم الجبار', ra: 83.822, dec: -5.391, mag: 4.0, photo: 'M42' },
    { key: 'M31', en: 'Andromeda Galaxy', ar: 'مجرة أندروميدا', ra: 10.685, dec: 41.269, mag: 3.4, photo: 'M31' },
    { key: 'M45', en: 'Pleiades', ar: 'الثريا', ra: 56.871, dec: 24.105, mag: 1.6, photo: 'M45' },
    { key: 'M57', en: 'Ring Nebula', ar: 'سديم الحلقة', ra: 283.396, dec: 33.029, mag: 8.8, photo: 'M57' },
    { key: 'M1', en: 'Crab Nebula', ar: 'سديم السرطان', ra: 83.633, dec: 22.015, mag: 8.4, photo: 'M1' },
];

/* The planets and the Moon have photographs too; the Sun is drawn, not photographed. */
export const BODY_PHOTO: Record<string, string> = {
    Saturn: 'Saturn', Jupiter: 'Jupiter', Mars: 'Mars', Venus: 'Venus', Moon: 'Moon',
};
