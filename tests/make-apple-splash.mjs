/* بيولّد صور بداية آيفون (apple-touch-startup-image) من نفس شكل السبلاش في index.html بالحرف.
   الطريقة: بنقرا الـ<style> وبلوك #azu-splash من index.html نفسه، ونرسمهم في كروم بمقاس كل جهاز،
   فنطلع صورة بنفس البكسلات اللي المتصفح هيرسمها — نفس الخلفية والدواير والظل والخط واللغة العربية.
   التشغيل: node web/scripts/make-apple-splash.mjs  (من جذر المشروع، بعد npm i puppeteer-core) */
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const ROOT = path.resolve(import.meta.dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'web/index.html'), 'utf8');
const style = html.slice(html.indexOf('<style>'), html.indexOf('</style>') + '</style>'.length);
/* الشعار لازم يبقى جوّه الصفحة نفسها (data URI) — الصفحة مش متقدّمة من سيرفر فالمسار النسبي يفشل */
const icon = 'data:image/png;base64,' + fs.readFileSync(path.join(ROOT, 'web/public/icon-192.png')).toString('base64');
const splash = html.slice(html.indexOf('<div id="azu-splash"'), html.indexOf('</div>\n    </div>') + '</div>'.length).replace('</div>\n    </div>', '</div></div>').replace('src="icon-192.png"', `src="${icon}"`);
const fonts = '<link rel="preconnect" href="https://fonts.googleapis.com" /><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin /><link href="https://fonts.googleapis.com/css2?family=Marcellus&family=Almarai:wght@400;700&display=swap" rel="stylesheet" />';

/* المقاسات اللي index.html بيعلنها: [عرض الصورة, ارتفاعها, كثافة البكسل] */
const SIZES = [
    [750, 1334, 2], [828, 1792, 2], [1125, 2436, 3], [1170, 2532, 3], [1179, 2556, 3],
    [1242, 2688, 3], [1284, 2778, 3], [1290, 2796, 3], [1668, 2388, 2], [2048, 2732, 2],
];

const page_html = (lang) => `<!doctype html><html lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}"><head><meta charset="utf-8" />${fonts}${style}<style>html,body{margin:0;height:100%}</style></head><body>${splash}</body></html>`;

const out = path.join(ROOT, 'web/public/splash');
fs.mkdirSync(out, { recursive: true });
const b = await puppeteer.launch({ executablePath: '/opt/google/chrome/chrome', headless: 'new', args: ['--no-sandbox'] });
const p = await b.newPage();
await p.setContent(page_html('ar'), { waitUntil: 'networkidle0' });
await p.evaluate(() => document.fonts.ready);
for (const [w, h, dpr] of SIZES) {
    await p.setViewport({ width: Math.round(w / dpr), height: Math.round(h / dpr), deviceScaleFactor: dpr });
    await new Promise((r) => setTimeout(r, 120));
    /* الدواير بتلف للأبد: بنثبتها عند أول نقطة عشان كل الصور تبقى متطابقة.
       أما حركة الظهور (الشعار والكادر) فبنخلّيها تخلص — لو وقفناها عند الصفر تطلع الشاشة فاضية. */
    await p.evaluate(() => {
        document.getAnimations().forEach((a) => {
            try {
                const t = a.effect && a.effect.getTiming ? a.effect.getTiming() : {};
                if (t.iterations === Infinity) { a.currentTime = 0; a.pause(); } else { a.finish(); }
            } catch { }
        });
    });
    const file = path.join(out, `apple-splash-${w}x${h}.png`);
    await p.screenshot({ path: file, type: 'png' });
    const sz = fs.statSync(file).size;
    console.log(`${path.basename(file)} ${sz} bytes`);
}
await b.close();
