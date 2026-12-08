-- AZU Science - move the built-in news item into the news table, one row per language.
-- Prepared for review; NOT executed. Needs Mustafa's approval before it runs.
-- The row must not run with a null image_key: upload the picture to storage first and put the key
-- the upload returns (news/<...>.webp) in the image_key column below, then run this file.
-- The last statement writes seed.news.ar / seed.news.en. Once those keys exist the news page reads
-- the table only, so a row deleted or hidden there never comes back from the built-in code.
-- Rollback: db/2026-12-09-news-seed-ROLLBACK.sql

begin;

-- Guard: refuse to run twice. If either of the two rows is already there, nothing is inserted.
do $$
declare dup int;
begin
    select count(*) into dup from public.news
     where lang in ('ar','en') and title in (
    'فتح باب التقدم للنداء الخامس من برنامج دعم أبحاث العلوم الأساسية (STDF)',
    'Applications open for the fifth call of the STDF Basic Science Research Support programme'
     );
    if dup > 0 then
        raise exception 'News already seeded: % of the 2 rows already exist in news. Nothing was inserted.', dup;
    end if;
end $$;

insert into news (news_date, chip, title, body, points, image_key, image_alt, source_label, source_href, status, lang) values
('2026-11-29','فرصة تمويل بحثي','فتح باب التقدم للنداء الخامس من برنامج دعم أبحاث العلوم الأساسية (STDF)','أعلنت هيئة تمويل العلوم والتكنولوجيا والابتكار (STDF) فتح باب التقدم للنداء الخامس من برنامج دعم أبحاث العلوم الأساسية في الكيمياء والفيزياء والجيولوجيا والرياضيات، بتمويل يصل إلى ٣ ملايين جنيه للمشروع الواحد. آخر موعد للتقدم ٤ يناير ٢٠٢٧ الساعة ٢:٠٠ ظهرًا بتوقيت القاهرة.',array['الهدف: تشجيع البحث العلمي، وبناء مجموعات بحثية مبتكرة قادرة على مواجهة التحديات، وتطوير القدرات البحثية، وتعزيز تنافسية البحث العلمي في مصر.','المجالات: الكيمياء والفيزياء والجيولوجيا والرياضيات، بأولوية خاصة لأبحاث فيزياء الكم والرياضيات التطبيقية.','الباحث الرئيسي: مصري حاصل على درجة الدكتوراه، منتسب إلى جامعة أو مركز بحوث أو معهد بحثي مصري، وله سجل بحثي متميز.','الفريق البحثي: حامل دكتوراه آخر على الأقل بجانب الباحث الرئيسي، بحد أقصى ٦ أعضاء، بحيث يمثل الباحثون الشباب ٥٠٪ على الأقل من الفريق (طلاب بكالوريوس ودراسات عليا وأعضاء هيئة تدريس شباب).','يجب تحديد أدوار كل عضو ومسؤولياته بوضوح، بما يضمن تكامل التخصصات والخبرات دون تداخل.','التمويل: يصل إلى ٣ ملايين جنيه للمشروع. المدة: من سنتين إلى ثلاث سنوات.','آخر موعد: ٤ يناير ٢٠٢٧، الساعة ٢:٠٠ ظهرًا بتوقيت القاهرة.']::text[],null,'Official STDF announcement (in Arabic): applications open for the Basic Science Research Support program, funding up to EGP 3 million, deadline January 4, 2027','الشروط والأحكام التفصيلية على موقع الهيئة (بالعربية)','https://stdf.eg/web/grants/open','live','ar'),
('2026-11-29','Research funding opportunity','Applications open for the fifth call of the STDF Basic Science Research Support programme','The Science, Technology and Innovation Funding Authority (STDF) opened applications for the fifth call of its Basic Science Research Support program in chemistry, physics, geology and mathematics, with funding of up to EGP 3 million per project. The deadline is January 4, 2027 at 2:00 PM Cairo time.',array['Goal: encourage scientific research, build innovative research groups able to face challenges, develop research capacity and strengthen the competitiveness of scientific research in Egypt.','Fields: chemistry, physics, geology and mathematics, with special priority for research in quantum physics and applied mathematics.','Principal investigator: an Egyptian national with a PhD, affiliated with an Egyptian university, research center or research institute, with a distinguished research record.','Research team: at least one more PhD holder besides the principal investigator, up to 6 members, with young researchers making up at least 50% of the team (undergraduate and graduate students and young faculty members).','The roles and responsibilities of team members must be clearly defined, ensuring the disciplines and expertise complement each other without overlap.','Funding: up to EGP 3 million per project. Duration: two to three years.','Deadline: January 4, 2027, 2:00 PM Cairo time.']::text[],null,'Official STDF announcement (in Arabic): applications open for the Basic Science Research Support program, funding up to EGP 3 million, deadline January 4, 2027','Detailed rules and conditions on the STDF website (Arabic)','https://stdf.eg/web/grants/open','live','en');

-- Guard: the picture must exist first. A row with a null image_key aborts the whole
-- transaction, so nothing is committed until the key from the upload is filled in above.
do $$
declare bad int;
begin
    select count(*) into bad from public.news
     where lang in ('ar','en')
       and title in (
    'فتح باب التقدم للنداء الخامس من برنامج دعم أبحاث العلوم الأساسية (STDF)',
    'Applications open for the fifth call of the STDF Basic Science Research Support programme'
       )
       and (image_key is null or btrim(image_key) = '');
    if bad > 0 then
        raise exception 'news image_key is empty: upload the picture, put the key the upload returns in image_key, then run this file. The transaction is rolled back, nothing was inserted.';
    end if;
end $$;

insert into site_content (key, value) values
('seed.news.ar', '2026-12-09'),
('seed.news.en', '2026-12-09')
on conflict (key) do update set value = excluded.value, updated_at = now();

commit;
