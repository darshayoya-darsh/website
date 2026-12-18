/* Heavy media (course slides, 3D models) is published once, at the site root.
   The trial lane is built under /website/test/, so its BASE_URL would point at
   /website/test/slides/ and force a second 600 MB copy. Stripping the lane
   segment keeps one copy and lets both lanes read it. */
const BASE = (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.BASE_URL || '/website/';

export const MEDIA_BASE = BASE.replace(/test\/$/, '');
