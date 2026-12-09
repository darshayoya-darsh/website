


--
-- Name: SCHEMA public; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON SCHEMA public IS 'standard public schema';



--
-- Name: TABLE about_comment_reports; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.about_comment_reports IS 'إبلاغات الطلبة عن تعليق: واحد لكل طالب لكل تعليق.';



--
-- Name: TABLE about_comments; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.about_comments IS 'تعليقات صفحة About. الحالة: ظاهر / مخفي / ممسوح (مسح ناعم).';



--
-- Name: TABLE course_progress; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.course_progress IS 'المقررات اللي الطالب علّم إنه خلصها. الطالب هو اللي بيعلّم بنفسه، والمنصة مش بتتحقق من الدرجات.';



--
-- Name: COLUMN news.lang; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.news.lang IS 'Language of this row: ar or en. One row per language.';



--
-- Name: TABLE portfolio_items; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.portfolio_items IS 'عناصر الملف العلمي اللي بيدخلها الطالب بنفسه. مفيش بيانات مولّدة أو مزوّدة من المنصة.';



--
-- Name: TABLE portfolio_profile; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.portfolio_profile IS 'وصف الطالب لنفسه (نبذة + مهارات + اهتمامات + هدف) — أساس الـCV والتوصيات. كلها من إدخال الطالب.';



--
-- Name: COLUMN portfolio_profile.show_email; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.portfolio_profile.show_email IS 'هل يظهر بريد الطالب في الـCV؟ افتراضيًا مخفي لحد ما الطالب يفعّله بنفسه.';



--
-- Name: COLUMN site_faq.lang; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.site_faq.lang IS 'Language of this row: ar or en. One row per language.';



--
-- Name: TABLE yt_cycles; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.yt_cycles IS 'دورة العام الدراسي الجديد: إعلان واحد، تنفيذ مرة واحدة، وتراجع.';



--
-- Name: TABLE yt_replies; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.yt_replies IS 'رد الطالب على إعلان العام الدراسي: انتقال / بقاء / تخرج (+ المسار الجديد).';



--
-- Name: TABLE yt_snapshot; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.yt_snapshot IS 'نسخة بيانات كل حساب قبل التنفيذ، عشان زر التراجع يرجّع كل حاجة زي ما كانت.';