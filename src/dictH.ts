/* Second batch of dictionary terms: astronomy and meteorology, botany, microbiology,
   mathematics, computer science, geology, zoology. Written from scratch for this site.
   ex = optional worked example, lat = Latin or formal scientific name where it applies. */
import type { Term, Subject } from './dictData';


export const mk = (subject: Subject, area: string) => (en: string, ar: string, def: string, o?: { rel?: string[]; ex?: string; lat?: string }): Term =>
    ({ subject, area, en, ar, def, rel: o?.rel, ex: o?.ex, lat: o?.lat });

export const AS = 'الفلك', ME = 'الأرصاد الجوية';
export const a = mk('astromet', AS), m = mk('astromet', ME);
export const BM = 'التشريح والمورفولوجيا', BP = 'الفسيولوجيا', BT = 'التصنيف والتنوع';
export const b1 = mk('botany', BM), b2 = mk('botany', BP), b3 = mk('botany', BT);
export const MB = 'البكتيريا', MV = 'الفيروسات والمناعة', MM = 'الجزيئية والتطبيقية';
export const c1 = mk('micro', MB), c2 = mk('micro', MV), c3 = mk('micro', MM);
export const MA = 'التحليل', MG = 'الجبر والهندسة', MS = 'الاحتمالات والإحصاء';
export const d1 = mk('math', MA), d2 = mk('math', MG), d3 = mk('math', MS);
export const CP = 'البرمجة وهياكل البيانات', CS = 'النظم والشبكات وقواعد البيانات';
export const e1 = mk('cs', CP), e2 = mk('cs', CS);
export const GM = 'المعادن والصخور', GT = 'التكتونيات والتركيب', GS = 'الطبقات والحفريات';
export const g1 = mk('geology', GM), g2 = mk('geology', GT), g3 = mk('geology', GS);
export const ZA = 'التشريح والتصنيف', ZP = 'الفسيولوجيا والأنسجة', ZE = 'الوراثة والبيئة';
export const z1 = mk('zoology', ZA), z2 = mk('zoology', ZP), z3 = mk('zoology', ZE);

export const AREAS2: Record<string, string[]> = {
    astromet: [AS, ME], botany: [BM, BP, BT], micro: [MB, MV, MM], math: [MA, MG, MS], cs: [CP, CS], geology: [GM, GT, GS], zoology: [ZA, ZP, ZE],
};

export const P = (area: string, en: string, ar: string, def: string, rel?: string[]): Term => ({ subject: 'physics', area, en, ar, def, rel });
export const C = (area: string, en: string, ar: string, def: string, rel?: string[]): Term => ({ subject: 'chemistry', area, en, ar, def, rel });

export const M = 'الميكانيكا', H = 'الحرارة والديناميكا الحرارية', W = 'الموجات والبصريات', E = 'الكهرباء والمغناطيسية', A = 'الذرية والحديثة والكم', N = 'النووية', S = 'الحالة الصلبة والإلكترونيات';
export const G = 'الكيمياء العامة', AN = 'التحليلية', PH = 'الفيزيائية', OR = 'العضوية', IN = 'غير العضوية';


export const AREAS1: Record<string, string[]> = {
    physics: [M, H, W, E, A, N, S],
    chemistry: [G, AN, PH, OR, IN],
};
