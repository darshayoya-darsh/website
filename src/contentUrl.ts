import { WORKER_BASE } from './auth';

/* ملفات المحتوى المشترك: الـWorker بيولّدها كل دقيقتين ويقدّمها من /content،
   وكاش GitHub Pages فاضي كخط تاني لو الـWorker مش متاح. لو الاتنين فشلوا،
   اللي بينده بيرجع لقاعدة البيانات زي الأول. */
const BASE = (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL || '/website/';

export async function fetchContent<T = Record<string, unknown>>(name: string): Promise<T | null> {
    for (const url of [`${WORKER_BASE}/content/${name}.json`, `${BASE}content/${name}.json`]) {
        try {
            const r = await fetch(url, { cache: 'no-cache' });
            if (!r.ok) continue;
            const j = await r.json();
            if (j && j.v === 1) return j as T;
        } catch { /* try the next source */ }
    }
    return null;
}
