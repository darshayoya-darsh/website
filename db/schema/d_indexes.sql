


--
-- Name: about_comment_reports about_comment_reports_comment_id_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.about_comment_reports
    ADD CONSTRAINT about_comment_reports_comment_id_user_id_key UNIQUE (comment_id, user_id);



--
-- Name: about_comment_reports about_comment_reports_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.about_comment_reports
    ADD CONSTRAINT about_comment_reports_pkey PRIMARY KEY (id);



--
-- Name: about_comments about_comments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.about_comments
    ADD CONSTRAINT about_comments_pkey PRIMARY KEY (id);



--
-- Name: about_hearts about_hearts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.about_hearts
    ADD CONSTRAINT about_hearts_pkey PRIMARY KEY (user_id);



--
-- Name: academic_courses academic_courses_faculty_dept_year_track_term_pos_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.academic_courses
    ADD CONSTRAINT academic_courses_faculty_dept_year_track_term_pos_key UNIQUE (faculty, dept, year, track, term, pos);



--
-- Name: academic_courses academic_courses_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.academic_courses
    ADD CONSTRAINT academic_courses_pkey PRIMARY KEY (id);



--
-- Name: admin_audit admin_audit_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admin_audit
    ADD CONSTRAINT admin_audit_pkey PRIMARY KEY (id);



--
-- Name: admin_grants admin_grants_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admin_grants
    ADD CONSTRAINT admin_grants_pkey PRIMARY KEY (id);



--
-- Name: admin_requests admin_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admin_requests
    ADD CONSTRAINT admin_requests_pkey PRIMARY KEY (id);



--
-- Name: agent_feedback agent_feedback_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.agent_feedback
    ADD CONSTRAINT agent_feedback_pkey PRIMARY KEY (id);



--
-- Name: batch_links batch_links_faculty_category_department_year_track_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.batch_links
    ADD CONSTRAINT batch_links_faculty_category_department_year_track_key UNIQUE (faculty, category, department, year, track);



--
-- Name: batch_links batch_links_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.batch_links
    ADD CONSTRAINT batch_links_pkey PRIMARY KEY (id);



--
-- Name: content_history content_history_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_history
    ADD CONSTRAINT content_history_pkey PRIMARY KEY (id);



--
-- Name: course_progress course_progress_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.course_progress
    ADD CONSTRAINT course_progress_pkey PRIMARY KEY (user_id, course_key);



--
-- Name: el_names el_names_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.el_names
    ADD CONSTRAINT el_names_pkey PRIMARY KEY (z);



--
-- Name: error_logs error_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.error_logs
    ADD CONSTRAINT error_logs_pkey PRIMARY KEY (id);



--
-- Name: experience_hearts experience_hearts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.experience_hearts
    ADD CONSTRAINT experience_hearts_pkey PRIMARY KEY (exp_id, user_id);



--
-- Name: experiences experiences_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.experiences
    ADD CONSTRAINT experiences_pkey PRIMARY KEY (id);



--
-- Name: files files_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.files
    ADD CONSTRAINT files_pkey PRIMARY KEY (id);



--
-- Name: inbox_messages inbox_messages_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.inbox_messages
    ADD CONSTRAINT inbox_messages_pkey PRIMARY KEY (id);



--
-- Name: interest_suggestions interest_suggestions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.interest_suggestions
    ADD CONSTRAINT interest_suggestions_pkey PRIMARY KEY (id);



--
-- Name: knowledge_docs knowledge_docs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.knowledge_docs
    ADD CONSTRAINT knowledge_docs_pkey PRIMARY KEY (id);



--
-- Name: knowledge_docs knowledge_docs_slug_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.knowledge_docs
    ADD CONSTRAINT knowledge_docs_slug_key UNIQUE (slug);



--
-- Name: lab_sims lab_sims_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lab_sims
    ADD CONSTRAINT lab_sims_pkey PRIMARY KEY (id);



--
-- Name: my_schedule my_schedule_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.my_schedule
    ADD CONSTRAINT my_schedule_pkey PRIMARY KEY (user_id);



--
-- Name: news news_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.news
    ADD CONSTRAINT news_pkey PRIMARY KEY (id);



--
-- Name: notif_weekly notif_weekly_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notif_weekly
    ADD CONSTRAINT notif_weekly_pkey PRIMARY KEY (id);



--
-- Name: notification_reads notification_reads_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notification_reads
    ADD CONSTRAINT notification_reads_pkey PRIMARY KEY (notification_id, user_id);



--
-- Name: notifications notifications_dedupe_key_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_dedupe_key_key UNIQUE (dedupe_key);



--
-- Name: notifications notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_pkey PRIMARY KEY (id);



--
-- Name: notify_settings notify_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notify_settings
    ADD CONSTRAINT notify_settings_pkey PRIMARY KEY (id);



--
-- Name: opportunities opportunities_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.opportunities
    ADD CONSTRAINT opportunities_pkey PRIMARY KEY (id);



--
-- Name: pending_profile_writes pending_profile_writes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pending_profile_writes
    ADD CONSTRAINT pending_profile_writes_pkey PRIMARY KEY (id);



--
-- Name: pending_profiles pending_profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pending_profiles
    ADD CONSTRAINT pending_profiles_pkey PRIMARY KEY (email);



--
-- Name: portfolio_items portfolio_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.portfolio_items
    ADD CONSTRAINT portfolio_items_pkey PRIMARY KEY (id);



--
-- Name: portfolio_profile portfolio_profile_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.portfolio_profile
    ADD CONSTRAINT portfolio_profile_pkey PRIMARY KEY (user_id);



--
-- Name: profile_scopes profile_scopes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.profile_scopes
    ADD CONSTRAINT profile_scopes_pkey PRIMARY KEY (faculty, department, year, track);



--
-- Name: profiles profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.profiles
    ADD CONSTRAINT profiles_pkey PRIMARY KEY (id);



--
-- Name: program_settings program_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.program_settings
    ADD CONSTRAINT program_settings_pkey PRIMARY KEY (program_id);



--
-- Name: push_secret push_secret_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.push_secret
    ADD CONSTRAINT push_secret_pkey PRIMARY KEY (id);



--
-- Name: push_subscriptions push_subscriptions_endpoint_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.push_subscriptions
    ADD CONSTRAINT push_subscriptions_endpoint_key UNIQUE (endpoint);



--
-- Name: push_subscriptions push_subscriptions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.push_subscriptions
    ADD CONSTRAINT push_subscriptions_pkey PRIMARY KEY (id);



--
-- Name: rate_buckets rate_buckets_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rate_buckets
    ADD CONSTRAINT rate_buckets_pkey PRIMARY KEY (key);



--
-- Name: rate_secret rate_secret_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rate_secret
    ADD CONSTRAINT rate_secret_pkey PRIMARY KEY (id);



--
-- Name: research_resources research_resources_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.research_resources
    ADD CONSTRAINT research_resources_pkey PRIMARY KEY (id);



--
-- Name: resource_categories resource_categories_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.resource_categories
    ADD CONSTRAINT resource_categories_pkey PRIMARY KEY (id);



--
-- Name: root_admins root_admins_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.root_admins
    ADD CONSTRAINT root_admins_pkey PRIMARY KEY (user_id);



--
-- Name: schedules schedules_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.schedules
    ADD CONSTRAINT schedules_pkey PRIMARY KEY (id);



--
-- Name: scholarships scholarships_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.scholarships
    ADD CONSTRAINT scholarships_pkey PRIMARY KEY (id);



--
-- Name: site_content_draft site_content_draft_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.site_content_draft
    ADD CONSTRAINT site_content_draft_pkey PRIMARY KEY (key);



--
-- Name: site_content site_content_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.site_content
    ADD CONSTRAINT site_content_pkey PRIMARY KEY (key);



--
-- Name: site_dict site_dict_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.site_dict
    ADD CONSTRAINT site_dict_pkey PRIMARY KEY (id);



--
-- Name: site_faq site_faq_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.site_faq
    ADD CONSTRAINT site_faq_pkey PRIMARY KEY (id);



--
-- Name: site_switches site_switches_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.site_switches
    ADD CONSTRAINT site_switches_pkey PRIMARY KEY (key);



--
-- Name: study_active study_active_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.study_active
    ADD CONSTRAINT study_active_pkey PRIMARY KEY (user_id);



--
-- Name: study_board study_board_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.study_board
    ADD CONSTRAINT study_board_pkey PRIMARY KEY (user_id);



--
-- Name: study_daily study_daily_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.study_daily
    ADD CONSTRAINT study_daily_pkey PRIMARY KEY (user_id, day);



--
-- Name: suggestion_status_history suggestion_status_history_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.suggestion_status_history
    ADD CONSTRAINT suggestion_status_history_pkey PRIMARY KEY (id);



--
-- Name: suggestions suggestions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.suggestions
    ADD CONSTRAINT suggestions_pkey PRIMARY KEY (id);



--
-- Name: suggestions suggestions_ref_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.suggestions
    ADD CONSTRAINT suggestions_ref_key UNIQUE (ref);



--
-- Name: term_misses term_misses_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.term_misses
    ADD CONSTRAINT term_misses_pkey PRIMARY KEY (q);



--
-- Name: term_reports term_reports_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.term_reports
    ADD CONSTRAINT term_reports_pkey PRIMARY KEY (id);



--
-- Name: term_suggestions term_suggestions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.term_suggestions
    ADD CONSTRAINT term_suggestions_pkey PRIMARY KEY (id);



--
-- Name: weekly_notice weekly_notice_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.weekly_notice
    ADD CONSTRAINT weekly_notice_pkey PRIMARY KEY (id);



--
-- Name: yt_cycles yt_cycles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.yt_cycles
    ADD CONSTRAINT yt_cycles_pkey PRIMARY KEY (id);



--
-- Name: yt_replies yt_replies_cycle_id_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.yt_replies
    ADD CONSTRAINT yt_replies_cycle_id_user_id_key UNIQUE (cycle_id, user_id);



--
-- Name: yt_replies yt_replies_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.yt_replies
    ADD CONSTRAINT yt_replies_pkey PRIMARY KEY (id);



--
-- Name: yt_snapshot yt_snapshot_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.yt_snapshot
    ADD CONSTRAINT yt_snapshot_pkey PRIMARY KEY (cycle_id, user_id);



--
-- Name: about_comments_live_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX about_comments_live_idx ON public.about_comments USING btree (created_at DESC) WHERE (status = 'live'::text);



--
-- Name: acad_lookup_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX acad_lookup_idx ON public.academic_courses USING btree (faculty, dept, year, track_pos, term, pos);



--
-- Name: acad_unique_code; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX acad_unique_code ON public.academic_courses USING btree (faculty, dept, year, track, term, code) WHERE (code <> ''::text);



--
-- Name: admin_audit_signin_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX admin_audit_signin_idx ON public.admin_audit USING btree (ts DESC) WHERE (action = 'sign_in'::text);



--
-- Name: admin_audit_ts_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX admin_audit_ts_idx ON public.admin_audit USING btree (ts DESC);



--
-- Name: admin_grants_email_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX admin_grants_email_idx ON public.admin_grants USING btree (email);



--
-- Name: admin_requests_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX admin_requests_status_idx ON public.admin_requests USING btree (status);



--
-- Name: agent_feedback_created_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX agent_feedback_created_idx ON public.agent_feedback USING btree (created_at DESC, rating);



--
-- Name: content_history_ts_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX content_history_ts_idx ON public.content_history USING btree (ts DESC, id DESC);



--
-- Name: error_logs_ts_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX error_logs_ts_idx ON public.error_logs USING btree (ts DESC);



--
-- Name: exp_hearts_user_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX exp_hearts_user_idx ON public.experience_hearts USING btree (user_id);



--
-- Name: experiences_status_created_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX experiences_status_created_idx ON public.experiences USING btree (status, created_at DESC);



--
-- Name: files_course_order_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX files_course_order_idx ON public.files USING btree (faculty, department, year, course_code, kind, sort_order, id);



--
-- Name: files_scope_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX files_scope_idx ON public.files USING btree (faculty, department, status, year);



--
-- Name: inbox_messages_created_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX inbox_messages_created_idx ON public.inbox_messages USING btree (created_at DESC);



--
-- Name: interest_suggestions_ts_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX interest_suggestions_ts_idx ON public.interest_suggestions USING btree (ts DESC);



--
-- Name: lab_sims_sec_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX lab_sims_sec_idx ON public.lab_sims USING btree (section_id, sub_id, pos, id);



--
-- Name: lab_sims_uniq; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX lab_sims_uniq ON public.lab_sims USING btree (section_id, sub_id, topic, kind, COALESCE(sim_id, ''::text), COALESCE(url, ''::text));



--
-- Name: news_lang_date_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX news_lang_date_idx ON public.news USING btree (lang, news_date DESC);



--
-- Name: news_status_date_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX news_status_date_idx ON public.news USING btree (status, news_date DESC, id DESC);



--
-- Name: notifications_audience_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX notifications_audience_idx ON public.notifications USING btree (faculty, department, year);



--
-- Name: notifications_created_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX notifications_created_idx ON public.notifications USING btree (created_at DESC, id DESC);



--
-- Name: notifications_pending_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX notifications_pending_idx ON public.notifications USING btree (id) WHERE (pushed_at IS NULL);



--
-- Name: notifications_user_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX notifications_user_idx ON public.notifications USING btree (user_id, created_at DESC) WHERE (user_id IS NOT NULL);



--
-- Name: opp_status_section_close_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX opp_status_section_close_idx ON public.opportunities USING btree (status, section, closes_at);



--
-- Name: pending_profile_writes_email_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX pending_profile_writes_email_idx ON public.pending_profile_writes USING btree (email, at DESC);



--
-- Name: pending_profile_writes_ip_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX pending_profile_writes_ip_idx ON public.pending_profile_writes USING btree (ip, at DESC);



--
-- Name: pending_profiles_expires_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX pending_profiles_expires_idx ON public.pending_profiles USING btree (expires_at);



--
-- Name: portfolio_items_owner_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX portfolio_items_owner_idx ON public.portfolio_items USING btree (user_id, start_date DESC NULLS LAST, id DESC);



--
-- Name: research_res_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX research_res_status_idx ON public.research_resources USING btree (status, pos, id);



--
-- Name: sch_pub_sort_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX sch_pub_sort_idx ON public.scholarships USING btree (pub, sort);



--
-- Name: schedules_cohort_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX schedules_cohort_idx ON public.schedules USING btree (faculty, category, department, year);



--
-- Name: schedules_type_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX schedules_type_idx ON public.schedules USING btree (faculty, category, department, year, sched_type);



--
-- Name: site_dict_subject_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX site_dict_subject_idx ON public.site_dict USING btree (subject, pos, id);



--
-- Name: site_faq_lang_pos_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX site_faq_lang_pos_idx ON public.site_faq USING btree (lang, pos);



--
-- Name: site_faq_pos_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX site_faq_pos_idx ON public.site_faq USING btree (status, pos, id);



--
-- Name: study_daily_day_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX study_daily_day_idx ON public.study_daily USING btree (day);



--
-- Name: sugg_hist_sugg_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX sugg_hist_sugg_idx ON public.suggestion_status_history USING btree (suggestion_id, created_at);



--
-- Name: suggestions_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX suggestions_status_idx ON public.suggestions USING btree (status, created_at DESC) WHERE (NOT archived);



--
-- Name: suggestions_user_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX suggestions_user_idx ON public.suggestions USING btree (user_id, created_at DESC);



--
-- Name: term_suggestions_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX term_suggestions_status_idx ON public.term_suggestions USING btree (status);



--
-- Name: yt_cycles_one_active; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX yt_cycles_one_active ON public.yt_cycles USING btree ((true)) WHERE (status = ANY (ARRAY['announced'::text, 'executed'::text]));



--
-- Name: about_comment_reports about_comment_reports_comment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.about_comment_reports
    ADD CONSTRAINT about_comment_reports_comment_id_fkey FOREIGN KEY (comment_id) REFERENCES public.about_comments(id) ON DELETE CASCADE;



--
-- Name: about_comment_reports about_comment_reports_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.about_comment_reports
    ADD CONSTRAINT about_comment_reports_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;



--
-- Name: about_comments about_comments_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.about_comments
    ADD CONSTRAINT about_comments_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;



--
-- Name: about_hearts about_hearts_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.about_hearts
    ADD CONSTRAINT about_hearts_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;



--
-- Name: admin_grants admin_grants_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admin_grants
    ADD CONSTRAINT admin_grants_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.profiles(id);



--
-- Name: admin_requests admin_requests_decided_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admin_requests
    ADD CONSTRAINT admin_requests_decided_by_fkey FOREIGN KEY (decided_by) REFERENCES public.profiles(id);



--
-- Name: admin_requests admin_requests_requested_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admin_requests
    ADD CONSTRAINT admin_requests_requested_by_fkey FOREIGN KEY (requested_by) REFERENCES public.profiles(id);



--
-- Name: course_progress course_progress_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.course_progress
    ADD CONSTRAINT course_progress_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;



--
-- Name: experience_hearts experience_hearts_exp_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.experience_hearts
    ADD CONSTRAINT experience_hearts_exp_id_fkey FOREIGN KEY (exp_id) REFERENCES public.experiences(id) ON DELETE CASCADE;



--
-- Name: experience_hearts experience_hearts_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.experience_hearts
    ADD CONSTRAINT experience_hearts_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;



--
-- Name: experiences experiences_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.experiences
    ADD CONSTRAINT experiences_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;



--
-- Name: files files_uploaded_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.files
    ADD CONSTRAINT files_uploaded_by_fkey FOREIGN KEY (uploaded_by) REFERENCES public.profiles(id);



--
-- Name: inbox_messages inbox_messages_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.inbox_messages
    ADD CONSTRAINT inbox_messages_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE SET NULL;



--
-- Name: my_schedule my_schedule_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.my_schedule
    ADD CONSTRAINT my_schedule_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;



--
-- Name: notification_reads notification_reads_notification_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notification_reads
    ADD CONSTRAINT notification_reads_notification_id_fkey FOREIGN KEY (notification_id) REFERENCES public.notifications(id) ON DELETE CASCADE;



--
-- Name: notifications notifications_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;



--
-- Name: portfolio_items portfolio_items_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.portfolio_items
    ADD CONSTRAINT portfolio_items_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;



--
-- Name: portfolio_profile portfolio_profile_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.portfolio_profile
    ADD CONSTRAINT portfolio_profile_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;



--
-- Name: profiles profiles_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.profiles
    ADD CONSTRAINT profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;



--
-- Name: push_subscriptions push_subscriptions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.push_subscriptions
    ADD CONSTRAINT push_subscriptions_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;



--
-- Name: root_admins root_admins_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.root_admins
    ADD CONSTRAINT root_admins_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id);



--
-- Name: study_active study_active_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.study_active
    ADD CONSTRAINT study_active_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.study_board(user_id) ON DELETE CASCADE;



--
-- Name: study_board study_board_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.study_board
    ADD CONSTRAINT study_board_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;



--
-- Name: study_daily study_daily_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.study_daily
    ADD CONSTRAINT study_daily_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.study_board(user_id) ON DELETE CASCADE;



--
-- Name: suggestion_status_history suggestion_status_history_changed_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.suggestion_status_history
    ADD CONSTRAINT suggestion_status_history_changed_by_fkey FOREIGN KEY (changed_by) REFERENCES auth.users(id);



--
-- Name: suggestion_status_history suggestion_status_history_suggestion_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.suggestion_status_history
    ADD CONSTRAINT suggestion_status_history_suggestion_id_fkey FOREIGN KEY (suggestion_id) REFERENCES public.suggestions(id) ON DELETE CASCADE;



--
-- Name: suggestions suggestions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.suggestions
    ADD CONSTRAINT suggestions_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;



--
-- Name: term_reports term_reports_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.term_reports
    ADD CONSTRAINT term_reports_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;



--
-- Name: term_suggestions term_suggestions_reviewed_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.term_suggestions
    ADD CONSTRAINT term_suggestions_reviewed_by_fkey FOREIGN KEY (reviewed_by) REFERENCES public.profiles(id);



--
-- Name: term_suggestions term_suggestions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.term_suggestions
    ADD CONSTRAINT term_suggestions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;



--
-- Name: yt_replies yt_replies_cycle_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.yt_replies
    ADD CONSTRAINT yt_replies_cycle_id_fkey FOREIGN KEY (cycle_id) REFERENCES public.yt_cycles(id) ON DELETE CASCADE;



--
-- Name: yt_replies yt_replies_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.yt_replies
    ADD CONSTRAINT yt_replies_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;



--
-- Name: yt_snapshot yt_snapshot_cycle_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.yt_snapshot
    ADD CONSTRAINT yt_snapshot_cycle_id_fkey FOREIGN KEY (cycle_id) REFERENCES public.yt_cycles(id) ON DELETE CASCADE;