/* النص العربي لصفحة المنح (scholarships.ts). المفتاح هو id المنحة،
   وأي منحة لسه مالها مدخل هنا بترجع للإنجليزي. */

export interface SchAr { coverage?: string[]; eligibility?: string[]; conditions?: string[]; deadline?: string; status?: string; extraLabel?: string }

export const SCH_AR: Record<string, SchAr> = {};
