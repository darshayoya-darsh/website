

--
-- Name: notifications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.notifications (
    id bigint NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    source text NOT NULL,
    event_key text NOT NULL,
    title text NOT NULL,
    body text DEFAULT ''::text NOT NULL,
    link text,
    faculty text,
    department text,
    year smallint,
    track text,
    dedupe_key text,
    created_by uuid DEFAULT auth.uid(),
    status text DEFAULT 'live'::text NOT NULL,
    pushed_at timestamp with time zone,
    user_id uuid,
    CONSTRAINT notifications_body_check CHECK ((char_length(body) <= 600)),
    CONSTRAINT notifications_event_key_check CHECK (((char_length(event_key) >= 2) AND (char_length(event_key) <= 40))),
    CONSTRAINT notifications_link_check CHECK (((link IS NULL) OR ((char_length(link) <= 200) AND (link ~~ '/%'::text)))),
    CONSTRAINT notifications_source_check CHECK ((source = ANY (ARRAY['manual'::text, 'auto'::text, 'digest'::text]))),
    CONSTRAINT notifications_status_check CHECK ((status = ANY (ARRAY['live'::text, 'deleted'::text]))),
    CONSTRAINT notifications_title_check CHECK (((char_length(title) >= 2) AND (char_length(title) <= 140)))
);



--
-- Name: about_comment_reports; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.about_comment_reports (
    id bigint NOT NULL,
    comment_id bigint NOT NULL,
    user_id uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);



--
-- Name: about_comments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.about_comments (
    id bigint NOT NULL,
    user_id uuid NOT NULL,
    body text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    status text DEFAULT 'live'::text NOT NULL,
    moderated_by uuid,
    moderated_at timestamp with time zone,
    CONSTRAINT about_comments_body_check CHECK (((char_length(body) >= 2) AND (char_length(body) <= 800))),
    CONSTRAINT about_comments_status_check CHECK ((status = ANY (ARRAY['live'::text, 'hidden'::text, 'deleted'::text])))
);



--
-- Name: about_hearts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.about_hearts (
    user_id uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);



--
-- Name: academic_courses; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.academic_courses (
    id bigint NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    faculty text NOT NULL,
    dept text NOT NULL,
    year integer NOT NULL,
    track text NOT NULL,
    track_pos integer DEFAULT 0 NOT NULL,
    term integer NOT NULL,
    pos integer DEFAULT 0 NOT NULL,
    code text DEFAULT ''::text NOT NULL,
    name text NOT NULL,
    CONSTRAINT academic_courses_code_check CHECK ((char_length(code) <= 30)),
    CONSTRAINT academic_courses_dept_check CHECK ((dept ~ '^[a-z][a-z-]{1,40}$'::text)),
    CONSTRAINT academic_courses_faculty_check CHECK ((faculty = ANY (ARRAY['boys-cairo'::text, 'girls-cairo'::text, 'boys-assiut'::text, 'girls-assiut'::text]))),
    CONSTRAINT academic_courses_name_check CHECK (((char_length(name) >= 1) AND (char_length(name) <= 200))),
    CONSTRAINT academic_courses_pos_check CHECK (((pos >= 0) AND (pos <= 199))),
    CONSTRAINT academic_courses_term_check CHECK ((term = ANY (ARRAY[1, 2]))),
    CONSTRAINT academic_courses_track_check CHECK (((char_length(track) >= 1) AND (char_length(track) <= 120))),
    CONSTRAINT academic_courses_track_pos_check CHECK (((track_pos >= 0) AND (track_pos <= 99))),
    CONSTRAINT academic_courses_year_check CHECK (((year >= 1) AND (year <= 4)))
);



--
-- Name: admin_audit; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.admin_audit (
    id bigint NOT NULL,
    ts timestamp with time zone DEFAULT now() NOT NULL,
    actor uuid,
    actor_email text,
    action text NOT NULL,
    target text NOT NULL,
    detail jsonb DEFAULT '{}'::jsonb NOT NULL
);



--
-- Name: admin_grants; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.admin_grants (
    id bigint NOT NULL,
    email text NOT NULL,
    scope text NOT NULL,
    faculty text NOT NULL,
    track text,
    year smallint,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    category text DEFAULT 'basic'::text NOT NULL,
    perms text DEFAULT 'full'::text NOT NULL,
    CONSTRAINT admin_grants_perms_check CHECK ((perms = ANY (ARRAY['full'::text, 'upload_only'::text]))),
    CONSTRAINT admin_grants_scope_check CHECK ((scope = ANY (ARRAY['cohort'::text, 'track'::text, 'faculty'::text])))
);



--
-- Name: admin_requests; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.admin_requests (
    id bigint NOT NULL,
    action text NOT NULL,
    target_email text NOT NULL,
    scope text,
    faculty text NOT NULL,
    category text DEFAULT 'basic'::text NOT NULL,
    track text,
    year smallint,
    perms text DEFAULT 'upload_only'::text NOT NULL,
    grant_id bigint,
    requested_by uuid NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    decided_by uuid,
    decided_at timestamp with time zone,
    note text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT admin_requests_action_check CHECK ((action = ANY (ARRAY['add'::text, 'remove'::text]))),
    CONSTRAINT admin_requests_perms_check CHECK ((perms = ANY (ARRAY['full'::text, 'upload_only'::text]))),
    CONSTRAINT admin_requests_scope_check CHECK ((scope = ANY (ARRAY['cohort'::text, 'track'::text, 'faculty'::text]))),
    CONSTRAINT admin_requests_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'approved'::text, 'rejected'::text])))
);



--
-- Name: agent_feedback; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.agent_feedback (
    id bigint NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    rating text NOT NULL,
    question text NOT NULL,
    answer text NOT NULL,
    comment text,
    CONSTRAINT agent_feedback_answer_check CHECK ((length(answer) <= 4000)),
    CONSTRAINT agent_feedback_comment_check CHECK (((comment IS NULL) OR (length(comment) <= 600))),
    CONSTRAINT agent_feedback_question_check CHECK ((length(question) <= 600)),
    CONSTRAINT agent_feedback_rating_check CHECK ((rating = ANY (ARRAY['up'::text, 'down'::text])))
);



--
-- Name: agent_feedback_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.agent_feedback_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;



--
-- Name: agent_feedback_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.agent_feedback_id_seq OWNED BY public.agent_feedback.id;



--
-- Name: batch_links; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.batch_links (
    id bigint NOT NULL,
    faculty text NOT NULL,
    category text DEFAULT 'basic'::text NOT NULL,
    department text NOT NULL,
    year smallint NOT NULL,
    track text DEFAULT ''::text NOT NULL,
    whatsapp_url text,
    telegram_url text,
    updated_by uuid DEFAULT auth.uid(),
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT batch_links_category_check CHECK ((category = ANY (ARRAY['basic'::text, 'special'::text]))),
    CONSTRAINT batch_links_telegram_url_check CHECK (((telegram_url IS NULL) OR ((char_length(telegram_url) <= 300) AND (telegram_url ~ '^https://(t\.me|telegram\.me)/[A-Za-z0-9_/?=&.%+-]+$'::text)))),
    CONSTRAINT batch_links_track_check CHECK ((char_length(track) <= 60)),
    CONSTRAINT batch_links_whatsapp_url_check CHECK (((whatsapp_url IS NULL) OR ((char_length(whatsapp_url) <= 300) AND (whatsapp_url ~ '^https://(chat\.whatsapp\.com|www\.whatsapp\.com|whatsapp\.com)/[A-Za-z0-9_/?=&.%-]+$'::text)))),
    CONSTRAINT batch_links_year_check CHECK (((year >= 1) AND (year <= 4)))
);



--
-- Name: content_history; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.content_history (
    id bigint NOT NULL,
    ts timestamp with time zone DEFAULT now() NOT NULL,
    tbl text NOT NULL,
    key text,
    op text NOT NULL,
    old_value jsonb,
    new_value jsonb,
    actor uuid,
    actor_email text,
    undone boolean DEFAULT false NOT NULL,
    CONSTRAINT content_history_op_check CHECK ((op = ANY (ARRAY['insert'::text, 'update'::text, 'delete'::text])))
);



--
-- Name: content_history_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.content_history_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;



--
-- Name: content_history_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.content_history_id_seq OWNED BY public.content_history.id;



--
-- Name: course_progress; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.course_progress (
    user_id uuid NOT NULL,
    course_key text NOT NULL,
    done_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT course_progress_key_check CHECK (((char_length(course_key) >= 3) AND (char_length(course_key) <= 200)))
);



--
-- Name: el_names; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.el_names (
    z integer NOT NULL,
    ar text NOT NULL,
    status text DEFAULT 'live'::text NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by uuid DEFAULT auth.uid(),
    CONSTRAINT el_names_ar_check CHECK (((char_length(ar) >= 1) AND (char_length(ar) <= 60))),
    CONSTRAINT el_names_status_check CHECK ((status = ANY (ARRAY['live'::text, 'hidden'::text]))),
    CONSTRAINT el_names_z_check CHECK (((z >= 1) AND (z <= 118)))
);



--
-- Name: error_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.error_logs (
    id bigint NOT NULL,
    ts timestamp with time zone DEFAULT now() NOT NULL,
    route text,
    status integer,
    user_id uuid,
    msg text,
    ua text
);



--
-- Name: error_logs_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.error_logs_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;



--
-- Name: error_logs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.error_logs_id_seq OWNED BY public.error_logs.id;



--
-- Name: experience_hearts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.experience_hearts (
    exp_id bigint NOT NULL,
    user_id uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);



--
-- Name: experiences; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.experiences (
    id bigint NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    user_id uuid DEFAULT auth.uid() NOT NULL,
    title text NOT NULL,
    field text NOT NULL,
    place text NOT NULL,
    body text NOT NULL,
    author_name text,
    author_kind text DEFAULT 'student'::text NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    reviewed_at timestamp with time zone,
    CONSTRAINT experiences_author_kind_check CHECK ((author_kind = ANY (ARRAY['student'::text, 'graduate'::text]))),
    CONSTRAINT experiences_author_name_check CHECK (((author_name IS NULL) OR (char_length(author_name) <= 60))),
    CONSTRAINT experiences_body_check CHECK (((char_length(body) >= 40) AND (char_length(body) <= 4000))),
    CONSTRAINT experiences_field_check CHECK (((char_length(field) >= 2) AND (char_length(field) <= 60))),
    CONSTRAINT experiences_place_check CHECK (((char_length(place) >= 2) AND (char_length(place) <= 80))),
    CONSTRAINT experiences_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'published'::text, 'rejected'::text]))),
    CONSTRAINT experiences_title_check CHECK (((char_length(title) >= 4) AND (char_length(title) <= 120)))
);



--
-- Name: experiences_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.experiences_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;



--
-- Name: experiences_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.experiences_id_seq OWNED BY public.experiences.id;



--
-- Name: files; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.files (
    id bigint NOT NULL,
    faculty text NOT NULL,
    department text,
    year smallint,
    course_code text,
    title text NOT NULL,
    kind text DEFAULT 'pdf'::text NOT NULL,
    b2_key text NOT NULL,
    size_bytes bigint,
    uploaded_by uuid,
    status text DEFAULT 'published'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    category text DEFAULT 'basic'::text NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    ext text
);



--
-- Name: inbox_messages; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.inbox_messages (
    id bigint NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    kind text NOT NULL,
    name text NOT NULL,
    email text,
    phone text,
    subject text,
    body text NOT NULL,
    page text,
    user_id uuid,
    read_at timestamp with time zone,
    CONSTRAINT inbox_messages_body_check CHECK (((char_length(body) >= 1) AND (char_length(body) <= 5000))),
    CONSTRAINT inbox_messages_email_check CHECK (((email IS NULL) OR (char_length(email) <= 160))),
    CONSTRAINT inbox_messages_kind_check CHECK ((kind = ANY (ARRAY['contact'::text, 'report'::text, 'suggestion'::text]))),
    CONSTRAINT inbox_messages_name_check CHECK (((char_length(name) >= 1) AND (char_length(name) <= 120))),
    CONSTRAINT inbox_messages_page_check CHECK (((page IS NULL) OR (char_length(page) <= 500))),
    CONSTRAINT inbox_messages_phone_check CHECK (((phone IS NULL) OR (char_length(phone) <= 40))),
    CONSTRAINT inbox_messages_subject_check CHECK (((subject IS NULL) OR (char_length(subject) <= 200)))
);



--
-- Name: inbox_messages_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.inbox_messages_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;



--
-- Name: inbox_messages_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.inbox_messages_id_seq OWNED BY public.inbox_messages.id;



--
-- Name: interest_suggestions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.interest_suggestions (
    id bigint NOT NULL,
    ts timestamp with time zone DEFAULT now() NOT NULL,
    user_id uuid,
    text text NOT NULL,
    status text DEFAULT 'new'::text NOT NULL
);



--
-- Name: interest_suggestions_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.interest_suggestions_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;



--
-- Name: interest_suggestions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.interest_suggestions_id_seq OWNED BY public.interest_suggestions.id;



--
-- Name: knowledge_docs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.knowledge_docs (
    id bigint NOT NULL,
    slug text NOT NULL,
    title text NOT NULL,
    body text NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    source_url text
);



--
-- Name: lab_sims; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.lab_sims (
    id bigint NOT NULL,
    pos integer DEFAULT 0 NOT NULL,
    section_id text NOT NULL,
    sub_id text DEFAULT ''::text NOT NULL,
    topic text NOT NULL,
    kind text NOT NULL,
    sim_id text,
    label text NOT NULL,
    url text,
    source text,
    status text DEFAULT 'live'::text NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by uuid,
    CONSTRAINT lab_sims_kind_check CHECK ((kind = ANY (ARRAY['phet'::text, 'fendt'::text, 'ray'::text, 'link'::text]))),
    CONSTRAINT lab_sims_label_check CHECK (((char_length(label) >= 2) AND (char_length(label) <= 120))),
    CONSTRAINT lab_sims_pos_check CHECK (((pos >= 0) AND (pos <= 9999))),
    CONSTRAINT lab_sims_section_id_check CHECK ((section_id ~ '^[a-z]{3,20}$'::text)),
    CONSTRAINT lab_sims_shape CHECK ((((kind = ANY (ARRAY['phet'::text, 'fendt'::text])) AND (sim_id IS NOT NULL)) OR ((kind = 'link'::text) AND (url IS NOT NULL)) OR (kind = 'ray'::text))),
    CONSTRAINT lab_sims_sim_id_check CHECK (((sim_id IS NULL) OR (sim_id ~ '^[A-Za-z0-9._-]{2,80}$'::text))),
    CONSTRAINT lab_sims_source_check CHECK (((source IS NULL) OR (char_length(source) <= 120))),
    CONSTRAINT lab_sims_status_check CHECK ((status = ANY (ARRAY['live'::text, 'hidden'::text]))),
    CONSTRAINT lab_sims_sub_id_check CHECK (((sub_id = ''::text) OR (sub_id ~ '^[a-z0-9_-]{1,40}$'::text))),
    CONSTRAINT lab_sims_topic_check CHECK (((char_length(topic) >= 3) AND (char_length(topic) <= 200))),
    CONSTRAINT lab_sims_url_check CHECK (((url IS NULL) OR (url ~ '^https://[^\s]{4,300}$'::text)))
);



--
-- Name: lab_sims_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.lab_sims_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;



--
-- Name: lab_sims_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.lab_sims_id_seq OWNED BY public.lab_sims.id;



--
-- Name: my_schedule; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.my_schedule (
    user_id uuid DEFAULT auth.uid() NOT NULL,
    faculty text NOT NULL,
    category text DEFAULT 'basic'::text NOT NULL,
    department text NOT NULL,
    year smallint NOT NULL,
    track text,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT my_schedule_category_check CHECK ((category = ANY (ARRAY['basic'::text, 'special'::text]))),
    CONSTRAINT my_schedule_track_check CHECK (((track IS NULL) OR (char_length(track) <= 60))),
    CONSTRAINT my_schedule_year_check CHECK (((year >= 1) AND (year <= 4)))
);



--
-- Name: news; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.news (
    id bigint NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by uuid DEFAULT auth.uid(),
    news_date date DEFAULT CURRENT_DATE NOT NULL,
    chip text NOT NULL,
    title text NOT NULL,
    body text NOT NULL,
    points text[] DEFAULT '{}'::text[] NOT NULL,
    image_key text,
    image_alt text,
    source_label text,
    source_href text,
    status text DEFAULT 'live'::text NOT NULL,
    lang text DEFAULT 'ar'::text NOT NULL,
    CONSTRAINT news_body_check CHECK (((char_length(body) >= 10) AND (char_length(body) <= 4000))),
    CONSTRAINT news_chip_check CHECK (((char_length(chip) >= 2) AND (char_length(chip) <= 40))),
    CONSTRAINT news_image_alt_check CHECK (((image_alt IS NULL) OR (char_length(image_alt) <= 300))),
    CONSTRAINT news_image_key_check CHECK (((image_key IS NULL) OR (image_key ~ '^news/[A-Za-z0-9._-]{1,120}$'::text))),
    CONSTRAINT news_points_check CHECK ((COALESCE(array_length(points, 1), 0) <= 12)),
    CONSTRAINT news_source_href_check CHECK (((source_href IS NULL) OR (source_href ~ '^https://[^\s]{4,255}$'::text))),
    CONSTRAINT news_source_label_check CHECK (((source_label IS NULL) OR (char_length(source_label) <= 120))),
    CONSTRAINT news_status_check CHECK ((status = ANY (ARRAY['live'::text, 'hidden'::text]))),
    CONSTRAINT news_title_check CHECK (((char_length(title) >= 4) AND (char_length(title) <= 200)))
);



--
-- Name: news_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.news_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;



--
-- Name: news_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.news_id_seq OWNED BY public.news.id;



--
-- Name: notif_weekly; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.notif_weekly (
    id integer DEFAULT 1 NOT NULL,
    enabled boolean DEFAULT false NOT NULL,
    title text DEFAULT ''::text NOT NULL,
    body text DEFAULT ''::text NOT NULL,
    link text DEFAULT ''::text NOT NULL,
    dow smallint DEFAULT 4 NOT NULL,
    hour smallint DEFAULT 19 NOT NULL,
    minute smallint DEFAULT 0 NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT notif_weekly_dow_check CHECK (((dow >= 0) AND (dow <= 6))),
    CONSTRAINT notif_weekly_hour_check CHECK (((hour >= 0) AND (hour <= 23))),
    CONSTRAINT notif_weekly_id_check CHECK ((id = 1)),
    CONSTRAINT notif_weekly_minute_check CHECK (((minute >= 0) AND (minute <= 59)))
);



--
-- Name: notification_reads; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.notification_reads (
    notification_id bigint NOT NULL,
    user_id uuid NOT NULL,
    read_at timestamp with time zone DEFAULT now() NOT NULL
);



--
-- Name: notify_settings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.notify_settings (
    id boolean DEFAULT true NOT NULL,
    daily_cap integer DEFAULT 5 NOT NULL,
    digest_enabled boolean DEFAULT true NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by uuid DEFAULT auth.uid(),
    CONSTRAINT notify_settings_daily_cap_check CHECK (((daily_cap >= 1) AND (daily_cap <= 50))),
    CONSTRAINT notify_settings_id_check CHECK (id)
);



--
-- Name: opportunities; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.opportunities (
    id bigint NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by uuid DEFAULT auth.uid(),
    section text NOT NULL,
    title text NOT NULL,
    org text NOT NULL,
    kind text,
    description text NOT NULL,
    specialties text[] DEFAULT '{}'::text[] NOT NULL,
    audience text,
    conditions text,
    opens_at date,
    closes_at date,
    apply_url text,
    source_url text NOT NULL,
    last_verified date DEFAULT CURRENT_DATE NOT NULL,
    status text DEFAULT 'published'::text NOT NULL,
    CONSTRAINT opportunities_apply_url_check CHECK (((apply_url IS NULL) OR (apply_url ~ '^https://[^\s]{4,250}$'::text))),
    CONSTRAINT opportunities_audience_check CHECK (((audience IS NULL) OR (char_length(audience) <= 200))),
    CONSTRAINT opportunities_check CHECK (((opens_at IS NULL) OR (closes_at IS NULL) OR (closes_at >= opens_at))),
    CONSTRAINT opportunities_conditions_check CHECK (((conditions IS NULL) OR (char_length(conditions) <= 2000))),
    CONSTRAINT opportunities_description_check CHECK (((char_length(description) >= 10) AND (char_length(description) <= 4000))),
    CONSTRAINT opportunities_kind_check CHECK (((kind IS NULL) OR (char_length(kind) <= 60))),
    CONSTRAINT opportunities_org_check CHECK (((char_length(org) >= 2) AND (char_length(org) <= 160))),
    CONSTRAINT opportunities_section_check CHECK ((section = ANY (ARRAY['scholarships_training'::text, 'jobs'::text, 'conferences_competitions'::text, 'career'::text]))),
    CONSTRAINT opportunities_source_url_check CHECK ((source_url ~ '^https://[^\s]{4,250}$'::text)),
    CONSTRAINT opportunities_specialties_check CHECK ((COALESCE(array_length(specialties, 1), 0) <= 20)),
    CONSTRAINT opportunities_status_check CHECK ((status = ANY (ARRAY['published'::text, 'hidden'::text]))),
    CONSTRAINT opportunities_title_check CHECK (((char_length(title) >= 4) AND (char_length(title) <= 200)))
);



--
-- Name: opportunities_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.opportunities_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;



--
-- Name: opportunities_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.opportunities_id_seq OWNED BY public.opportunities.id;



--
-- Name: pending_profile_writes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.pending_profile_writes (
    id bigint NOT NULL,
    email text NOT NULL,
    ip text NOT NULL,
    at timestamp with time zone DEFAULT now() NOT NULL
);



--
-- Name: pending_profile_writes_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.pending_profile_writes_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;



--
-- Name: pending_profile_writes_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.pending_profile_writes_id_seq OWNED BY public.pending_profile_writes.id;



--
-- Name: pending_profiles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.pending_profiles (
    email text NOT NULL,
    faculty text NOT NULL,
    department text NOT NULL,
    year integer NOT NULL,
    track text DEFAULT ''::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    expires_at timestamp with time zone DEFAULT (now() + '14 days'::interval) NOT NULL
);



--
-- Name: portfolio_items; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.portfolio_items (
    id bigint NOT NULL,
    user_id uuid NOT NULL,
    kind text NOT NULL,
    title text NOT NULL,
    org text,
    role text,
    start_date date,
    end_date date,
    description text,
    link text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT portfolio_items_dates_check CHECK (((end_date IS NULL) OR (start_date IS NULL) OR (end_date >= start_date))),
    CONSTRAINT portfolio_items_desc_check CHECK (((description IS NULL) OR (char_length(description) <= 2000))),
    CONSTRAINT portfolio_items_kind_check CHECK ((kind = ANY (ARRAY['course'::text, 'certificate'::text, 'project'::text, 'research'::text, 'volunteer'::text, 'award'::text, 'skill'::text, 'work'::text]))),
    CONSTRAINT portfolio_items_link_check CHECK (((link IS NULL) OR ((char_length(link) <= 400) AND (link ~* '^https?://[^\s]+$'::text)))),
    CONSTRAINT portfolio_items_org_check CHECK (((org IS NULL) OR (char_length(org) <= 200))),
    CONSTRAINT portfolio_items_role_check CHECK (((role IS NULL) OR (char_length(role) <= 120))),
    CONSTRAINT portfolio_items_title_check CHECK (((char_length(title) >= 2) AND (char_length(title) <= 200)))
);



--
-- Name: portfolio_profile; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.portfolio_profile (
    user_id uuid NOT NULL,
    headline text,
    summary text,
    skills text[] DEFAULT '{}'::text[] NOT NULL,
    interests text[] DEFAULT '{}'::text[] NOT NULL,
    goal text,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    show_email boolean DEFAULT false NOT NULL,
    CONSTRAINT portfolio_profile_goal_check CHECK (((goal IS NULL) OR (char_length(goal) <= 300))),
    CONSTRAINT portfolio_profile_headline_check CHECK (((headline IS NULL) OR (char_length(headline) <= 160))),
    CONSTRAINT portfolio_profile_interests_check CHECK ((COALESCE(array_length(interests, 1), 0) <= 20)),
    CONSTRAINT portfolio_profile_skills_check CHECK ((COALESCE(array_length(skills, 1), 0) <= 40)),
    CONSTRAINT portfolio_profile_summary_check CHECK (((summary IS NULL) OR (char_length(summary) <= 1200)))
);



--
-- Name: profile_scopes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.profile_scopes (
    faculty text NOT NULL,
    department text NOT NULL,
    year integer NOT NULL,
    track text DEFAULT ''::text NOT NULL
);



--
-- Name: profiles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.profiles (
    id uuid NOT NULL,
    full_name text,
    faculty text,
    department text,
    year smallint,
    role text DEFAULT 'student'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    avatar_path text,
    email text,
    track text,
    status text DEFAULT 'active'::text NOT NULL,
    lang text DEFAULT 'en'::text NOT NULL,
    CONSTRAINT profiles_lang_check CHECK ((lang = ANY (ARRAY['en'::text, 'ar'::text]))),
    CONSTRAINT profiles_status_check CHECK ((status = ANY (ARRAY['active'::text, 'suspended'::text])))
);



--
-- Name: program_settings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.program_settings (
    program_id text NOT NULL,
    is_open boolean,
    hours text,
    lang text,
    duration text,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by uuid,
    about text,
    highlight_title text,
    highlight_text text,
    why text[],
    careers text[],
    gains text[],
    CONSTRAINT program_settings_about_check CHECK (((about IS NULL) OR (char_length(about) <= 2000))),
    CONSTRAINT program_settings_careers_check CHECK (((careers IS NULL) OR (COALESCE(array_length(careers, 1), 0) <= 10))),
    CONSTRAINT program_settings_duration_check CHECK (((duration IS NULL) OR (char_length(duration) <= 120))),
    CONSTRAINT program_settings_gains_check CHECK (((gains IS NULL) OR (COALESCE(array_length(gains, 1), 0) <= 10))),
    CONSTRAINT program_settings_highlight_text_check CHECK (((highlight_text IS NULL) OR (char_length(highlight_text) <= 1000))),
    CONSTRAINT program_settings_highlight_title_check CHECK (((highlight_title IS NULL) OR (char_length(highlight_title) <= 160))),
    CONSTRAINT program_settings_hours_check CHECK (((hours IS NULL) OR (char_length(hours) <= 120))),
    CONSTRAINT program_settings_lang_check CHECK (((lang IS NULL) OR (char_length(lang) <= 120))),
    CONSTRAINT program_settings_program_id_check CHECK ((program_id ~ '^[a-z0-9_-]{2,40}$'::text)),
    CONSTRAINT program_settings_why_check CHECK (((why IS NULL) OR (COALESCE(array_length(why, 1), 0) <= 10)))
);



--
-- Name: push_secret; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.push_secret (
    id boolean DEFAULT true NOT NULL,
    token text,
    token_hash text,
    CONSTRAINT push_secret_id_check CHECK (id)
);



--
-- Name: push_subscriptions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.push_subscriptions (
    id bigint NOT NULL,
    user_id uuid DEFAULT auth.uid() NOT NULL,
    endpoint text NOT NULL,
    p256dh text NOT NULL,
    auth_key text NOT NULL,
    user_agent text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    last_ok_at timestamp with time zone,
    failed_count smallint DEFAULT 0 NOT NULL
);



--
-- Name: push_subscriptions_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.push_subscriptions_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;



--
-- Name: push_subscriptions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.push_subscriptions_id_seq OWNED BY public.push_subscriptions.id;



--
-- Name: rate_buckets; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.rate_buckets (
    key text NOT NULL,
    hits timestamp with time zone[] DEFAULT '{}'::timestamp with time zone[] NOT NULL
);



--
-- Name: rate_secret; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.rate_secret (
    id integer DEFAULT 1 NOT NULL,
    v text,
    token_hash text,
    CONSTRAINT rate_secret_id_check CHECK ((id = 1))
);



--
-- Name: research_resources; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.research_resources (
    id text NOT NULL,
    pos integer DEFAULT 0 NOT NULL,
    name text NOT NULL,
    ar text NOT NULL,
    url text NOT NULL,
    kind text NOT NULL,
    access text DEFAULT 'free'::text NOT NULL,
    level text DEFAULT 'beginner'::text NOT NULL,
    disc text[] NOT NULL,
    about text NOT NULL,
    uses text[] DEFAULT '{}'::text[] NOT NULL,
    note text,
    status text DEFAULT 'live'::text NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by uuid,
    CONSTRAINT research_resources_about_check CHECK (((char_length(about) >= 20) AND (char_length(about) <= 1000))),
    CONSTRAINT research_resources_access_check CHECK ((access = ANY (ARRAY['free'::text, 'subscription'::text]))),
    CONSTRAINT research_resources_ar_check CHECK (((char_length(ar) >= 2) AND (char_length(ar) <= 160))),
    CONSTRAINT research_resources_disc_check CHECK ((((array_length(disc, 1) >= 1) AND (array_length(disc, 1) <= 4)) AND (disc <@ ARRAY['physics'::text, 'math'::text, 'chemistry'::text, 'biology'::text, 'botany'::text, 'zoology'::text, 'astro'::text, 'cs'::text, 'ai'::text]))),
    CONSTRAINT research_resources_id_check CHECK ((id ~ '^[a-z0-9-]{3,40}$'::text)),
    CONSTRAINT research_resources_kind_check CHECK ((kind = ANY (ARRAY['database'::text, 'repository'::text, 'publisher'::text, 'data'::text, 'tool'::text, 'course'::text, 'index'::text, 'opportunity'::text]))),
    CONSTRAINT research_resources_level_check CHECK ((level = ANY (ARRAY['beginner'::text, 'intermediate'::text, 'advanced'::text]))),
    CONSTRAINT research_resources_name_check CHECK (((char_length(name) >= 2) AND (char_length(name) <= 120))),
    CONSTRAINT research_resources_note_check CHECK (((note IS NULL) OR (char_length(note) <= 300))),
    CONSTRAINT research_resources_pos_check CHECK (((pos >= 0) AND (pos <= 9999))),
    CONSTRAINT research_resources_status_check CHECK ((status = ANY (ARRAY['live'::text, 'hidden'::text]))),
    CONSTRAINT research_resources_url_check CHECK ((url ~ '^https://[^\s]{4,255}$'::text)),
    CONSTRAINT research_resources_uses_check CHECK (((COALESCE(array_length(uses, 1), 0) >= 1) AND (COALESCE(array_length(uses, 1), 0) <= 6)))
);



--
-- Name: resource_categories; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.resource_categories (
    id text NOT NULL,
    ar text NOT NULL,
    icon text DEFAULT 'books'::text NOT NULL,
    pos integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT resource_categories_ar_check CHECK (((char_length(ar) >= 1) AND (char_length(ar) <= 60))),
    CONSTRAINT resource_categories_icon_check CHECK ((icon ~ '^[a-z][a-z-]{0,30}$'::text)),
    CONSTRAINT resource_categories_id_check CHECK ((id ~ '^[a-z][a-z0-9-]{0,30}$'::text)),
    CONSTRAINT resource_categories_pos_check CHECK (((pos >= 0) AND (pos <= 99)))
);



--
-- Name: root_admins; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.root_admins (
    user_id uuid NOT NULL
);



--
-- Name: schedules; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.schedules (
    id bigint NOT NULL,
    faculty text NOT NULL,
    category text DEFAULT 'basic'::text NOT NULL,
    department text NOT NULL,
    year smallint NOT NULL,
    track text,
    day smallint NOT NULL,
    start_time time without time zone NOT NULL,
    end_time time without time zone NOT NULL,
    course text NOT NULL,
    kind text DEFAULT 'lecture'::text NOT NULL,
    room text,
    instructor text,
    created_by uuid DEFAULT auth.uid(),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    sched_type text DEFAULT 'lecture'::text NOT NULL,
    exam_date date,
    CONSTRAINT schedules_category_check CHECK ((category = ANY (ARRAY['basic'::text, 'special'::text]))),
    CONSTRAINT schedules_check CHECK ((end_time > start_time)),
    CONSTRAINT schedules_course_check CHECK (((char_length(course) >= 1) AND (char_length(course) <= 120))),
    CONSTRAINT schedules_day_check CHECK (((day >= 1) AND (day <= 7))),
    CONSTRAINT schedules_exam_date_chk CHECK (((sched_type <> 'exam'::text) OR (exam_date IS NOT NULL))),
    CONSTRAINT schedules_instructor_check CHECK (((instructor IS NULL) OR (char_length(instructor) <= 80))),
    CONSTRAINT schedules_kind_check CHECK ((kind = ANY (ARRAY['lecture'::text, 'section'::text, 'lab'::text]))),
    CONSTRAINT schedules_room_check CHECK (((room IS NULL) OR (char_length(room) <= 60))),
    CONSTRAINT schedules_sched_type_check CHECK ((sched_type = ANY (ARRAY['lecture'::text, 'exam'::text]))),
    CONSTRAINT schedules_track_check CHECK (((track IS NULL) OR (char_length(track) <= 60))),
    CONSTRAINT schedules_year_check CHECK (((year >= 1) AND (year <= 4)))
);



--
-- Name: scholarships; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.scholarships (
    id text NOT NULL,
    sort integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    name text NOT NULL,
    ar text NOT NULL,
    country text NOT NULL,
    cc text[] DEFAULT '{}'::text[] NOT NULL,
    levels text[] DEFAULT '{}'::text[] NOT NULL,
    fields text[] DEFAULT '{}'::text[] NOT NULL,
    coverage text[] DEFAULT '{}'::text[] NOT NULL,
    eligibility text[] DEFAULT '{}'::text[] NOT NULL,
    conditions text[] DEFAULT '{}'::text[] NOT NULL,
    deadline text DEFAULT ''::text NOT NULL,
    status_note text,
    url text NOT NULL,
    extra_label text,
    extra_url text,
    pub text DEFAULT 'published'::text NOT NULL,
    CONSTRAINT scholarships_ar_check CHECK (((char_length(ar) >= 2) AND (char_length(ar) <= 200))),
    CONSTRAINT scholarships_cc_check CHECK ((COALESCE(array_length(cc, 1), 0) <= 10)),
    CONSTRAINT scholarships_check CHECK (((extra_label IS NULL) = (extra_url IS NULL))),
    CONSTRAINT scholarships_conditions_check CHECK ((COALESCE(array_length(conditions, 1), 0) <= 30)),
    CONSTRAINT scholarships_country_check CHECK (((char_length(country) >= 1) AND (char_length(country) <= 100))),
    CONSTRAINT scholarships_coverage_check CHECK ((COALESCE(array_length(coverage, 1), 0) <= 30)),
    CONSTRAINT scholarships_deadline_check CHECK ((char_length(deadline) <= 600)),
    CONSTRAINT scholarships_eligibility_check CHECK ((COALESCE(array_length(eligibility, 1), 0) <= 30)),
    CONSTRAINT scholarships_extra_label_check CHECK (((extra_label IS NULL) OR (char_length(extra_label) <= 100))),
    CONSTRAINT scholarships_extra_url_check CHECK (((extra_url IS NULL) OR (extra_url ~ '^https://[^\s]{4,250}$'::text))),
    CONSTRAINT scholarships_fields_check CHECK ((fields <@ ARRAY['all'::text, 'physics'::text, 'math'::text, 'chemistry'::text, 'astromet'::text, 'geology'::text, 'zoology'::text, 'botmicro'::text])),
    CONSTRAINT scholarships_id_check CHECK ((id ~ '^[a-z0-9][a-z0-9-]{1,59}$'::text)),
    CONSTRAINT scholarships_levels_check CHECK ((levels <@ ARRAY['master'::text, 'phd'::text, 'diploma'::text, 'research'::text])),
    CONSTRAINT scholarships_name_check CHECK (((char_length(name) >= 2) AND (char_length(name) <= 200))),
    CONSTRAINT scholarships_pub_check CHECK ((pub = ANY (ARRAY['published'::text, 'hidden'::text]))),
    CONSTRAINT scholarships_status_note_check CHECK (((status_note IS NULL) OR (char_length(status_note) <= 300))),
    CONSTRAINT scholarships_url_check CHECK ((url ~ '^https://[^\s]{4,250}$'::text))
);



--
-- Name: site_content; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.site_content (
    key text NOT NULL,
    value text DEFAULT ''::text NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by uuid,
    CONSTRAINT site_content_key_check CHECK ((key ~ '^[a-z0-9_]{2,40}(\.[a-z0-9_]{1,40}){0,3}$'::text)),
    CONSTRAINT site_content_value_check CHECK ((char_length(value) <= 4000))
);



--
-- Name: site_content_draft; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.site_content_draft (
    key text NOT NULL,
    value text DEFAULT ''::text NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by uuid DEFAULT auth.uid(),
    CONSTRAINT site_content_draft_key_check CHECK ((key ~ '^[a-z0-9_]{2,40}(\.[a-z0-9_]{1,40}){0,3}$'::text)),
    CONSTRAINT site_content_draft_value_check CHECK ((char_length(value) <= 4000))
);



--
-- Name: site_dict; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.site_dict (
    id bigint NOT NULL,
    pos integer DEFAULT 0 NOT NULL,
    en text NOT NULL,
    ar text NOT NULL,
    def text NOT NULL,
    subject text NOT NULL,
    area text DEFAULT 'عام'::text NOT NULL,
    status text DEFAULT 'live'::text NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by uuid DEFAULT auth.uid(),
    CONSTRAINT site_dict_ar_check CHECK (((char_length(ar) >= 1) AND (char_length(ar) <= 120))),
    CONSTRAINT site_dict_area_check CHECK (((char_length(area) >= 1) AND (char_length(area) <= 120))),
    CONSTRAINT site_dict_def_check CHECK (((char_length(def) >= 5) AND (char_length(def) <= 1500))),
    CONSTRAINT site_dict_en_check CHECK (((char_length(en) >= 1) AND (char_length(en) <= 120))),
    CONSTRAINT site_dict_status_check CHECK ((status = ANY (ARRAY['live'::text, 'hidden'::text]))),
    CONSTRAINT site_dict_subject_check CHECK ((subject = ANY (ARRAY['physics'::text, 'chemistry'::text, 'astromet'::text, 'botany'::text, 'micro'::text, 'math'::text, 'cs'::text, 'geology'::text, 'zoology'::text])))
);



--
-- Name: site_faq; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.site_faq (
    id bigint NOT NULL,
    pos integer DEFAULT 0 NOT NULL,
    q text NOT NULL,
    a text NOT NULL,
    status text DEFAULT 'live'::text NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by uuid,
    lang text DEFAULT 'ar'::text NOT NULL,
    CONSTRAINT site_faq_a_check CHECK (((char_length(a) >= 4) AND (char_length(a) <= 4000))),
    CONSTRAINT site_faq_pos_check CHECK (((pos >= 0) AND (pos <= 999))),
    CONSTRAINT site_faq_q_check CHECK (((char_length(q) >= 4) AND (char_length(q) <= 300))),
    CONSTRAINT site_faq_status_check CHECK ((status = ANY (ARRAY['live'::text, 'hidden'::text])))
);



--
-- Name: site_faq_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.site_faq_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;



--
-- Name: site_faq_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.site_faq_id_seq OWNED BY public.site_faq.id;



--
-- Name: site_switches; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.site_switches (
    key text NOT NULL,
    enabled boolean DEFAULT true NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by uuid,
    CONSTRAINT site_switches_key_check CHECK ((key ~ '^[a-z]{3,20}$'::text))
);



--
-- Name: study_active; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.study_active (
    user_id uuid NOT NULL,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    planned_seconds integer NOT NULL,
    CONSTRAINT study_active_planned_seconds_check CHECK (((planned_seconds >= 60) AND (planned_seconds <= 7200)))
);



--
-- Name: study_board; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.study_board (
    user_id uuid NOT NULL,
    nickname text NOT NULL,
    joined_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT study_board_nickname_check CHECK (((char_length(nickname) >= 2) AND (char_length(nickname) <= 100)))
);



--
-- Name: study_daily; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.study_daily (
    user_id uuid NOT NULL,
    day date NOT NULL,
    seconds integer DEFAULT 0 NOT NULL,
    CONSTRAINT study_daily_seconds_check CHECK ((seconds >= 0))
);



--
-- Name: suggestion_status_history; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.suggestion_status_history (
    id bigint NOT NULL,
    suggestion_id bigint NOT NULL,
    status text NOT NULL,
    changed_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT suggestion_status_history_status_check CHECK ((status = ANY (ARRAY['received'::text, 'reviewing'::text, 'working'::text, 'done'::text, 'closed'::text])))
);



--
-- Name: suggestion_status_history_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.suggestion_status_history_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;



--
-- Name: suggestion_status_history_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.suggestion_status_history_id_seq OWNED BY public.suggestion_status_history.id;



--
-- Name: suggestions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.suggestions (
    id bigint NOT NULL,
    ref text NOT NULL,
    title text NOT NULL,
    category text NOT NULL,
    target_section text NOT NULL,
    description text NOT NULL,
    attachment_key text,
    user_id uuid NOT NULL,
    contact_name text NOT NULL,
    contact_email text NOT NULL,
    status text DEFAULT 'received'::text NOT NULL,
    admin_notes text,
    archived boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT suggestions_admin_notes_check CHECK (((admin_notes IS NULL) OR (char_length(admin_notes) <= 2000))),
    CONSTRAINT suggestions_attachment_key_check CHECK (((attachment_key IS NULL) OR (attachment_key ~ '^sugg/[0-9a-f-]{36}/[a-z0-9-]+\.(jpg|jpeg|png|webp)$'::text))),
    CONSTRAINT suggestions_category_check CHECK ((category = ANY (ARRAY['suggestion'::text, 'complaint'::text, 'technical'::text, 'inquiry'::text, 'praise'::text]))),
    CONSTRAINT suggestions_contact_email_check CHECK (((contact_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'::text) AND (char_length(contact_email) <= 120))),
    CONSTRAINT suggestions_contact_name_check CHECK (((char_length(contact_name) >= 2) AND (char_length(contact_name) <= 80))),
    CONSTRAINT suggestions_description_check CHECK (((char_length(description) >= 20) AND (char_length(description) <= 4000))),
    CONSTRAINT suggestions_status_check CHECK ((status = ANY (ARRAY['received'::text, 'reviewing'::text, 'working'::text, 'done'::text, 'closed'::text]))),
    CONSTRAINT suggestions_target_section_check CHECK (((char_length(target_section) >= 2) AND (char_length(target_section) <= 80))),
    CONSTRAINT suggestions_title_check CHECK (((char_length(title) >= 4) AND (char_length(title) <= 120)))
);



--
-- Name: suggestions_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.suggestions_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;



--
-- Name: suggestions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.suggestions_id_seq OWNED BY public.suggestions.id;



--
-- Name: term_misses; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.term_misses (
    q text NOT NULL,
    n integer DEFAULT 1 NOT NULL,
    last_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT term_misses_q_check CHECK (((char_length(q) >= 2) AND (char_length(q) <= 60)))
);



--
-- Name: term_reports; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.term_reports (
    id bigint NOT NULL,
    user_id uuid DEFAULT auth.uid() NOT NULL,
    subject text NOT NULL,
    en text NOT NULL,
    note text NOT NULL,
    status text DEFAULT 'open'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT term_reports_en_check CHECK (((char_length(btrim(en)) >= 2) AND (char_length(btrim(en)) <= 80))),
    CONSTRAINT term_reports_note_check CHECK (((char_length(btrim(note)) >= 5) AND (char_length(btrim(note)) <= 500))),
    CONSTRAINT term_reports_status_check CHECK ((status = ANY (ARRAY['open'::text, 'done'::text]))),
    CONSTRAINT term_reports_subject_check CHECK (((char_length(subject) >= 2) AND (char_length(subject) <= 20)))
);



--
-- Name: term_suggestions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.term_suggestions (
    id bigint NOT NULL,
    user_id uuid DEFAULT auth.uid() NOT NULL,
    subject text NOT NULL,
    area text NOT NULL,
    en text NOT NULL,
    ar text NOT NULL,
    def text NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    reviewed_by uuid,
    reviewed_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT term_suggestions_ar_check CHECK (((char_length(btrim(ar)) >= 2) AND (char_length(btrim(ar)) <= 80))),
    CONSTRAINT term_suggestions_area_check CHECK (((char_length(area) >= 1) AND (char_length(area) <= 60))),
    CONSTRAINT term_suggestions_def_check CHECK (((char_length(btrim(def)) >= 10) AND (char_length(btrim(def)) <= 600))),
    CONSTRAINT term_suggestions_en_check CHECK (((char_length(btrim(en)) >= 2) AND (char_length(btrim(en)) <= 80))),
    CONSTRAINT term_suggestions_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'accepted'::text, 'rejected'::text]))),
    CONSTRAINT term_suggestions_subject_check CHECK ((subject = ANY (ARRAY['physics'::text, 'chemistry'::text, 'astromet'::text, 'botany'::text, 'micro'::text, 'math'::text, 'cs'::text, 'geology'::text, 'zoology'::text])))
);



--
-- Name: weekly_notice; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.weekly_notice (
    id boolean DEFAULT true NOT NULL,
    enabled boolean DEFAULT false NOT NULL,
    weekday smallint DEFAULT 4 NOT NULL,
    at_time time without time zone DEFAULT '19:00:00'::time without time zone NOT NULL,
    tz text DEFAULT 'Africa/Cairo'::text NOT NULL,
    first_at timestamp with time zone DEFAULT '2026-12-10 17:00:00+00'::timestamp with time zone NOT NULL,
    title text NOT NULL,
    body text DEFAULT ''::text NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT weekly_notice_body_check CHECK ((char_length(body) <= 600)),
    CONSTRAINT weekly_notice_id_check CHECK (id),
    CONSTRAINT weekly_notice_title_check CHECK (((char_length(title) >= 2) AND (char_length(title) <= 140))),
    CONSTRAINT weekly_notice_weekday_check CHECK (((weekday >= 1) AND (weekday <= 7)))
);



--
-- Name: yt_cycles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.yt_cycles (
    id bigint NOT NULL,
    label text NOT NULL,
    status text DEFAULT 'announced'::text NOT NULL,
    created_by uuid DEFAULT auth.uid(),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    announced_at timestamp with time zone,
    executed_at timestamp with time zone,
    executed_by uuid,
    executed_count integer,
    undone_at timestamp with time zone,
    undone_by uuid,
    CONSTRAINT yt_cycles_status_check CHECK ((status = ANY (ARRAY['announced'::text, 'executed'::text, 'undone'::text])))
);



--
-- Name: yt_replies; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.yt_replies (
    id bigint NOT NULL,
    cycle_id bigint NOT NULL,
    user_id uuid NOT NULL,
    choice text NOT NULL,
    new_track text,
    replied_at timestamp with time zone DEFAULT now() NOT NULL,
    applied boolean DEFAULT false NOT NULL,
    CONSTRAINT yt_replies_choice_check CHECK ((choice = ANY (ARRAY['promoted'::text, 'stayed'::text, 'graduated'::text])))
);



--
-- Name: yt_snapshot; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.yt_snapshot (
    cycle_id bigint NOT NULL,
    user_id uuid NOT NULL,
    old_year smallint,
    old_track text,
    old_role text,
    old_status text,
    new_year smallint,
    new_track text
);