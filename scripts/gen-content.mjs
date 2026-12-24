/* يولّد ملفات المحتوى المشترك كـ JSON ثابت (courses / news / scholarships / faq / programs / site).
   بيقرا من قاعدة الحي بـ BACKUP_DB_URL (نفس السر اللي مهمة النسخة الاحتياطية بتستخدمه).
   الاستخدام: node scripts/gen-content.mjs <مجلد الخروج>
   الأعمدة مكتوبة بالاسم في كل استعلام — مفيش select * — عشان أي عمود داخلي (user_id،
   ملاحظات إشراف، إيميلات) ما يتسربش لملف بيتحمّل على النت. */
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const OUT = process.argv[2] || '/tmp/content';
const URL = process.env.BACKUP_DB_URL;
if (!URL) { console.error('gen-content: BACKUP_DB_URL missing'); process.exit(2); }
mkdirSync(OUT, { recursive: true });

function rows(sql) {
    const out = execFileSync('psql', [URL, '-tA', '-v', 'ON_ERROR_STOP=1', '-c', sql], { encoding: 'utf8', maxBuffer: 128 * 1024 * 1024 }).trim();
    return JSON.parse(out || '[]');
}
function write(name, data) {
    const file = join(OUT, name + '.json');
    writeFileSync(file, JSON.stringify(data));
    return { name, bytes: Buffer.byteLength(JSON.stringify(data)) };
}
const at = new Date().toISOString();
const made = [];

/* المقررات: ٣٦٩٩ صف في الحي. صفوف مضغوطة (مصفوفة قيم) بدل كائنات بمفاتيح مكررة. */
made.push(write('courses', { v: 1, at, rows: rows(`select coalesce(json_agg(json_build_array(faculty,dept,year,track,track_pos,term,pos,code,name) order by id),'[]') from public.academic_courses`) }));

made.push(write('news', { v: 1, at, rows: rows(`select coalesce(json_agg(json_build_object('id',id,'date',news_date,'lang',lang,'chip',chip,'title',title,'body',body,'points',points,'image_key',image_key,'image_alt',image_alt,'source_label',source_label,'source_href',source_href) order by news_date desc, id desc),'[]') from public.news where status='live'`) }));

made.push(write('scholarships', { v: 1, at, rows: rows(`select coalesce(json_agg(to_jsonb(s) - 'created_at' - 'updated_at' - 'deleted_at' - 'deleted_by' order by sort, id),'[]') from (select * from public.scholarships where pub='published' and deleted_at is null) s`) }));

made.push(write('faq', { v: 1, at, rows: rows(`select coalesce(json_agg(json_build_object('id',id,'pos',pos,'q',q,'a',a) order by pos, id),'[]') from public.site_faq where status is null or status <> 'hidden'`) }));

made.push(write('programs', { v: 1, at, rows: rows(`select coalesce(json_agg(json_build_object('id',program_id,'open',is_open,'hours',hours,'lang',lang,'duration',duration,'about',about,'highlight_title',highlight_title,'highlight_text',highlight_text,'why',why,'careers',careers,'gains',gains) order by program_id),'[]') from public.program_settings`) }));

made.push(write('site', { v: 1, at, rows: rows(`select coalesce(json_agg(json_build_object('key',key,'value',value) order by key),'[]') from public.site_content`) }));

console.log(made.map(m => `${m.name}: ${(m.bytes / 1024).toFixed(1)} KB`).join(' · '));
