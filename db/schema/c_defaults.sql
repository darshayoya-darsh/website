


--
-- Name: agent_feedback id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.agent_feedback ALTER COLUMN id SET DEFAULT nextval('public.agent_feedback_id_seq'::regclass);



--
-- Name: content_history id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_history ALTER COLUMN id SET DEFAULT nextval('public.content_history_id_seq'::regclass);



--
-- Name: error_logs id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.error_logs ALTER COLUMN id SET DEFAULT nextval('public.error_logs_id_seq'::regclass);



--
-- Name: experiences id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.experiences ALTER COLUMN id SET DEFAULT nextval('public.experiences_id_seq'::regclass);



--
-- Name: inbox_messages id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.inbox_messages ALTER COLUMN id SET DEFAULT nextval('public.inbox_messages_id_seq'::regclass);



--
-- Name: interest_suggestions id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.interest_suggestions ALTER COLUMN id SET DEFAULT nextval('public.interest_suggestions_id_seq'::regclass);



--
-- Name: lab_sims id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lab_sims ALTER COLUMN id SET DEFAULT nextval('public.lab_sims_id_seq'::regclass);



--
-- Name: news id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.news ALTER COLUMN id SET DEFAULT nextval('public.news_id_seq'::regclass);



--
-- Name: opportunities id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.opportunities ALTER COLUMN id SET DEFAULT nextval('public.opportunities_id_seq'::regclass);



--
-- Name: pending_profile_writes id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pending_profile_writes ALTER COLUMN id SET DEFAULT nextval('public.pending_profile_writes_id_seq'::regclass);



--
-- Name: push_subscriptions id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.push_subscriptions ALTER COLUMN id SET DEFAULT nextval('public.push_subscriptions_id_seq'::regclass);



--
-- Name: site_faq id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.site_faq ALTER COLUMN id SET DEFAULT nextval('public.site_faq_id_seq'::regclass);



--
-- Name: suggestion_status_history id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.suggestion_status_history ALTER COLUMN id SET DEFAULT nextval('public.suggestion_status_history_id_seq'::regclass);



--
-- Name: suggestions id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.suggestions ALTER COLUMN id SET DEFAULT nextval('public.suggestions_id_seq'::regclass);