

--
-- Name: academic_courses acad_del_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY acad_del_super ON public.academic_courses FOR DELETE TO authenticated USING (public.is_super());



--
-- Name: academic_courses acad_ins_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY acad_ins_super ON public.academic_courses FOR INSERT TO authenticated WITH CHECK (public.is_super());



--
-- Name: academic_courses acad_read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY acad_read ON public.academic_courses FOR SELECT TO authenticated USING (public.is_active_user());



--
-- Name: academic_courses acad_upd_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY acad_upd_super ON public.academic_courses FOR UPDATE TO authenticated USING (public.is_super()) WITH CHECK (public.is_super());


--
-- Name: admin_audit audit_read_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY audit_read_super ON public.admin_audit FOR SELECT TO authenticated USING (public.is_super());


--
-- Name: batch_links batch_links_delete; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY batch_links_delete ON public.batch_links FOR DELETE USING (public.can_manage_full_cat(faculty, category, department, year));



--
-- Name: batch_links batch_links_insert; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY batch_links_insert ON public.batch_links FOR INSERT WITH CHECK (public.can_manage_cat(faculty, category, department, year));



--
-- Name: batch_links batch_links_read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY batch_links_read ON public.batch_links FOR SELECT TO authenticated USING ((public.my_scope(faculty, department, year) OR public.can_manage_cat(faculty, category, department, year)));



--
-- Name: batch_links batch_links_update; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY batch_links_update ON public.batch_links FOR UPDATE USING (public.can_manage_cat(faculty, category, department, year)) WITH CHECK (public.can_manage_cat(faculty, category, department, year));


--
-- Name: site_content content_ins_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY content_ins_super ON public.site_content FOR INSERT TO authenticated WITH CHECK (public.is_super());



--
-- Name: site_content content_read_auth; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY content_read_auth ON public.site_content FOR SELECT TO authenticated USING (true);



--
-- Name: site_content content_read_guest; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY content_read_guest ON public.site_content FOR SELECT TO anon USING (((key ~~ 'contact.%'::text) OR (key = 'footer.rights'::text)));



--
-- Name: site_content content_upd_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY content_upd_super ON public.site_content FOR UPDATE TO authenticated USING (public.is_super()) WITH CHECK (public.is_super());


--
-- Name: site_dict dict_del_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY dict_del_super ON public.site_dict FOR DELETE TO authenticated USING (public.is_super());



--
-- Name: site_dict dict_ins_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY dict_ins_super ON public.site_dict FOR INSERT TO authenticated WITH CHECK (public.is_super());



--
-- Name: site_dict dict_read_live; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY dict_read_live ON public.site_dict FOR SELECT TO authenticated USING ((status = 'live'::text));



--
-- Name: site_dict dict_read_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY dict_read_super ON public.site_dict FOR SELECT TO authenticated USING (public.is_super());



--
-- Name: site_dict dict_upd_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY dict_upd_super ON public.site_dict FOR UPDATE TO authenticated USING (public.is_super()) WITH CHECK (public.is_super());



--
-- Name: site_content_draft draft_all_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY draft_all_super ON public.site_content_draft TO authenticated USING (public.is_super()) WITH CHECK (public.is_super());


--
-- Name: el_names eln_del_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY eln_del_super ON public.el_names FOR DELETE TO authenticated USING (public.is_super());



--
-- Name: el_names eln_ins_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY eln_ins_super ON public.el_names FOR INSERT TO authenticated WITH CHECK (public.is_super());



--
-- Name: el_names eln_read_live; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY eln_read_live ON public.el_names FOR SELECT TO authenticated USING ((status = 'live'::text));



--
-- Name: el_names eln_read_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY eln_read_super ON public.el_names FOR SELECT TO authenticated USING (public.is_super());



--
-- Name: el_names eln_upd_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY eln_upd_super ON public.el_names FOR UPDATE TO authenticated USING (public.is_super()) WITH CHECK (public.is_super());


--
-- Name: experiences exp_insert; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY exp_insert ON public.experiences FOR INSERT TO authenticated WITH CHECK ((user_id = auth.uid()));



--
-- Name: experiences exp_read_own; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY exp_read_own ON public.experiences FOR SELECT TO authenticated USING (((user_id = auth.uid()) OR public.is_super()));



--
-- Name: experiences exp_read_pub; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY exp_read_pub ON public.experiences FOR SELECT TO authenticated USING (((status = 'published'::text) AND public.is_active_user()));



--
-- Name: experiences exp_super_del; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY exp_super_del ON public.experiences FOR DELETE TO authenticated USING (public.is_super());



--
-- Name: experiences exp_super_upd; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY exp_super_upd ON public.experiences FOR UPDATE TO authenticated USING (public.is_super()) WITH CHECK (public.is_super());


--
-- Name: site_faq faq_del_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY faq_del_super ON public.site_faq FOR DELETE TO authenticated USING (public.is_super());



--
-- Name: site_faq faq_ins_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY faq_ins_super ON public.site_faq FOR INSERT TO authenticated WITH CHECK (public.is_super());



--
-- Name: site_faq faq_read_live; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY faq_read_live ON public.site_faq FOR SELECT TO authenticated USING ((status = 'live'::text));



--
-- Name: site_faq faq_read_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY faq_read_super ON public.site_faq FOR SELECT TO authenticated USING (public.is_super());



--
-- Name: site_faq faq_upd_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY faq_upd_super ON public.site_faq FOR UPDATE TO authenticated USING (public.is_super()) WITH CHECK (public.is_super());


--
-- Name: files files_delete_full; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY files_delete_full ON public.files FOR DELETE USING (public.can_manage_full_cat(faculty, category, department, year));



--
-- Name: files files_read_live; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY files_read_live ON public.files FOR SELECT TO authenticated USING (((status = 'live'::text) AND public.my_scope(faculty, department, year)));



--
-- Name: files files_select_scoped; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY files_select_scoped ON public.files FOR SELECT USING (public.can_manage_cat(faculty, category, department, year));



--
-- Name: files files_update_scoped; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY files_update_scoped ON public.files FOR UPDATE USING (public.can_manage_cat(faculty, category, department, year)) WITH CHECK (public.can_manage_cat(faculty, category, department, year));



--
-- Name: files files_write_scoped; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY files_write_scoped ON public.files FOR INSERT WITH CHECK (public.can_manage_cat(faculty, category, department, year));



--
-- Name: admin_grants grants_read_own_faculty; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY grants_read_own_faculty ON public.admin_grants FOR SELECT USING (((scope = ANY (ARRAY['track'::text, 'cohort'::text])) AND public.is_faculty_admin(faculty)));



--
-- Name: admin_grants grants_read_own_or_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY grants_read_own_or_super ON public.admin_grants FOR SELECT USING ((public.is_super() OR (email = public.my_email())));



--
-- Name: admin_grants grants_read_own_track; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY grants_read_own_track ON public.admin_grants FOR SELECT USING (((scope = 'cohort'::text) AND public.is_track_admin(faculty, category, track)));



--
-- Name: admin_grants grants_write_super_only; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY grants_write_super_only ON public.admin_grants USING (public.is_super()) WITH CHECK (public.is_super());



--
-- Name: content_history hist_read_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY hist_read_super ON public.content_history FOR SELECT TO authenticated USING (public.is_super());



--
-- Name: inbox_messages inbox_insert_own; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY inbox_insert_own ON public.inbox_messages FOR INSERT TO authenticated WITH CHECK ((user_id = auth.uid()));


--
-- Name: inbox_messages inbox_super_delete; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY inbox_super_delete ON public.inbox_messages FOR DELETE TO authenticated USING (public.is_super());



--
-- Name: inbox_messages inbox_super_select; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY inbox_super_select ON public.inbox_messages FOR SELECT TO authenticated USING (public.is_super());



--
-- Name: inbox_messages inbox_super_update; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY inbox_super_update ON public.inbox_messages FOR UPDATE TO authenticated USING (public.is_super()) WITH CHECK (public.is_super());


--
-- Name: knowledge_docs knowledge_del_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY knowledge_del_super ON public.knowledge_docs FOR DELETE TO authenticated USING (public.is_super());


--
-- Name: knowledge_docs knowledge_ins_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY knowledge_ins_super ON public.knowledge_docs FOR INSERT TO authenticated WITH CHECK (public.is_super());



--
-- Name: knowledge_docs knowledge_read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY knowledge_read ON public.knowledge_docs FOR SELECT TO authenticated USING (public.is_active_user());



--
-- Name: knowledge_docs knowledge_upd_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY knowledge_upd_super ON public.knowledge_docs FOR UPDATE TO authenticated USING (public.is_super()) WITH CHECK (public.is_super());



--
-- Name: lab_sims lab_del_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY lab_del_super ON public.lab_sims FOR DELETE TO authenticated USING (public.is_super());



--
-- Name: lab_sims lab_ins_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY lab_ins_super ON public.lab_sims FOR INSERT TO authenticated WITH CHECK (public.is_super());



--
-- Name: lab_sims lab_read_live; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY lab_read_live ON public.lab_sims FOR SELECT TO authenticated USING ((status = 'live'::text));



--
-- Name: lab_sims lab_read_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY lab_read_super ON public.lab_sims FOR SELECT TO authenticated USING (public.is_super());


--
-- Name: lab_sims lab_upd_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY lab_upd_super ON public.lab_sims FOR UPDATE TO authenticated USING (public.is_super()) WITH CHECK (public.is_super());


--
-- Name: my_schedule my_schedule_own; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY my_schedule_own ON public.my_schedule USING ((user_id = auth.uid())) WITH CHECK ((user_id = auth.uid()));


--
-- Name: news news_del_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY news_del_super ON public.news FOR DELETE TO authenticated USING (public.is_super());



--
-- Name: news news_ins_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY news_ins_super ON public.news FOR INSERT TO authenticated WITH CHECK (public.is_super());



--
-- Name: news news_read_pub; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY news_read_pub ON public.news FOR SELECT TO authenticated USING (((status = 'live'::text) AND public.is_active_user()));



--
-- Name: news news_read_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY news_read_super ON public.news FOR SELECT TO authenticated USING (public.is_super());



--
-- Name: news news_upd_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY news_upd_super ON public.news FOR UPDATE TO authenticated USING (public.is_super()) WITH CHECK (public.is_super());


--
-- Name: notify_settings ns_read_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY ns_read_super ON public.notify_settings FOR SELECT TO authenticated USING (public.is_super());



--
-- Name: notify_settings ns_upd_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY ns_upd_super ON public.notify_settings FOR UPDATE TO authenticated USING (public.is_super()) WITH CHECK (public.is_super());



--
-- Name: opportunities opp_del_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY opp_del_super ON public.opportunities FOR DELETE TO authenticated USING (public.is_super());



--
-- Name: opportunities opp_ins_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY opp_ins_super ON public.opportunities FOR INSERT TO authenticated WITH CHECK (public.is_super());



--
-- Name: opportunities opp_read_pub; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY opp_read_pub ON public.opportunities FOR SELECT TO authenticated USING (((status = 'published'::text) AND public.is_active_user()));



--
-- Name: opportunities opp_read_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY opp_read_super ON public.opportunities FOR SELECT TO authenticated USING (public.is_super());



--
-- Name: opportunities opp_upd_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY opp_upd_super ON public.opportunities FOR UPDATE TO authenticated USING (public.is_super()) WITH CHECK (public.is_super());


--
-- Name: profiles profiles_insert_own; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY profiles_insert_own ON public.profiles FOR INSERT WITH CHECK ((auth.uid() = id));



--
-- Name: profiles profiles_select_own; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY profiles_select_own ON public.profiles FOR SELECT USING ((auth.uid() = id));



--
-- Name: profiles profiles_select_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY profiles_select_super ON public.profiles FOR SELECT TO authenticated USING (public.is_super());



--
-- Name: profiles profiles_update_own; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY profiles_update_own ON public.profiles FOR UPDATE USING ((auth.uid() = id)) WITH CHECK ((auth.uid() = id));



--
-- Name: program_settings prog_ins_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY prog_ins_super ON public.program_settings FOR INSERT TO authenticated WITH CHECK (public.is_super());



--
-- Name: program_settings prog_read_auth; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY prog_read_auth ON public.program_settings FOR SELECT TO authenticated USING (true);



--
-- Name: program_settings prog_upd_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY prog_upd_super ON public.program_settings FOR UPDATE TO authenticated USING (public.is_super()) WITH CHECK (public.is_super());


--
-- Name: push_subscriptions ps_own_all; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY ps_own_all ON public.push_subscriptions TO authenticated USING ((user_id = auth.uid())) WITH CHECK ((user_id = auth.uid()));


--
-- Name: admin_requests requests_read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY requests_read ON public.admin_requests FOR SELECT USING ((public.is_super() OR (requested_by = auth.uid())));



--
-- Name: research_resources res_del_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY res_del_super ON public.research_resources FOR DELETE TO authenticated USING (public.is_super());



--
-- Name: research_resources res_ins_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY res_ins_super ON public.research_resources FOR INSERT TO authenticated WITH CHECK (public.is_super());



--
-- Name: research_resources res_read_live; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY res_read_live ON public.research_resources FOR SELECT TO authenticated USING ((status = 'live'::text));



--
-- Name: research_resources res_read_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY res_read_super ON public.research_resources FOR SELECT TO authenticated USING (public.is_super());



--
-- Name: research_resources res_upd_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY res_upd_super ON public.research_resources FOR UPDATE TO authenticated USING (public.is_super()) WITH CHECK (public.is_super());



--
-- Name: resource_categories rescat_del_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY rescat_del_super ON public.resource_categories FOR DELETE TO authenticated USING (public.is_super());



--
-- Name: resource_categories rescat_ins_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY rescat_ins_super ON public.resource_categories FOR INSERT TO authenticated WITH CHECK (public.is_super());



--
-- Name: resource_categories rescat_read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY rescat_read ON public.resource_categories FOR SELECT TO authenticated USING (public.is_active_user());



--
-- Name: resource_categories rescat_upd_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY rescat_upd_super ON public.resource_categories FOR UPDATE TO authenticated USING (public.is_super()) WITH CHECK (public.is_super());


--
-- Name: scholarships sch_del_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY sch_del_super ON public.scholarships FOR DELETE TO authenticated USING (public.is_super());



--
-- Name: scholarships sch_ins_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY sch_ins_super ON public.scholarships FOR INSERT TO authenticated WITH CHECK (public.is_super());



--
-- Name: scholarships sch_read_pub; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY sch_read_pub ON public.scholarships FOR SELECT TO authenticated USING (((pub = 'published'::text) AND public.is_active_user()));



--
-- Name: scholarships sch_read_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY sch_read_super ON public.scholarships FOR SELECT TO authenticated USING (public.is_super());



--
-- Name: scholarships sch_upd_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY sch_upd_super ON public.scholarships FOR UPDATE TO authenticated USING (public.is_super()) WITH CHECK (public.is_super());


--
-- Name: schedules schedules_delete; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY schedules_delete ON public.schedules FOR DELETE USING (public.can_manage_full_cat(faculty, category, department, year));



--
-- Name: schedules schedules_insert; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY schedules_insert ON public.schedules FOR INSERT WITH CHECK (public.can_manage_cat(faculty, category, department, year));



--
-- Name: schedules schedules_read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY schedules_read ON public.schedules FOR SELECT TO authenticated USING ((public.my_scope(faculty, department, year) OR public.can_manage_cat(faculty, category, department, year)));



--
-- Name: schedules schedules_update; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY schedules_update ON public.schedules FOR UPDATE USING (public.can_manage_cat(faculty, category, department, year)) WITH CHECK (public.can_manage_cat(faculty, category, department, year));


--
-- Name: suggestion_status_history sugg_hist_super_all; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY sugg_hist_super_all ON public.suggestion_status_history TO authenticated USING (public.is_super()) WITH CHECK (public.is_super());



--
-- Name: suggestions sugg_super_all; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY sugg_super_all ON public.suggestions TO authenticated USING (public.is_super()) WITH CHECK (public.is_super());


--
-- Name: site_switches sw_ins_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY sw_ins_super ON public.site_switches FOR INSERT TO authenticated WITH CHECK (public.is_super());



--
-- Name: site_switches sw_read_auth; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY sw_read_auth ON public.site_switches FOR SELECT TO authenticated USING (true);



--
-- Name: site_switches sw_upd_super; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY sw_upd_super ON public.site_switches FOR UPDATE TO authenticated USING (public.is_super()) WITH CHECK (public.is_super());


--
-- Name: term_misses tm_delete; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY tm_delete ON public.term_misses FOR DELETE TO authenticated USING (public.can_review_terms());



--
-- Name: term_misses tm_read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY tm_read ON public.term_misses FOR SELECT TO authenticated USING (public.can_review_terms());



--
-- Name: term_reports tr_delete; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY tr_delete ON public.term_reports FOR DELETE TO authenticated USING (public.can_review_terms());



--
-- Name: term_reports tr_insert_own; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY tr_insert_own ON public.term_reports FOR INSERT TO authenticated WITH CHECK ((user_id = auth.uid()));



--
-- Name: term_reports tr_read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY tr_read ON public.term_reports FOR SELECT TO authenticated USING (((user_id = auth.uid()) OR public.can_review_terms()));



--
-- Name: term_reports tr_update; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY tr_update ON public.term_reports FOR UPDATE TO authenticated USING (public.can_review_terms()) WITH CHECK (public.can_review_terms());



--
-- Name: term_suggestions ts_insert_own; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY ts_insert_own ON public.term_suggestions FOR INSERT TO authenticated WITH CHECK ((user_id = auth.uid()));



--
-- Name: term_suggestions ts_read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY ts_read ON public.term_suggestions FOR SELECT TO authenticated USING (((user_id = auth.uid()) OR public.can_review_terms()));



--
-- Name: term_suggestions ts_read_accepted; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY ts_read_accepted ON public.term_suggestions FOR SELECT TO authenticated USING (((status = 'accepted'::text) AND public.is_active_user()));



--
-- Name: term_suggestions ts_review_delete; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY ts_review_delete ON public.term_suggestions FOR DELETE TO authenticated USING (public.can_review_terms());



--
-- Name: term_suggestions ts_review_update; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY ts_review_update ON public.term_suggestions FOR UPDATE TO authenticated USING (public.can_review_terms()) WITH CHECK (public.can_review_terms());


--
-- Name: weekly_notice wn_super_select; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY wn_super_select ON public.weekly_notice FOR SELECT TO authenticated USING (public.is_super());



--
-- Name: weekly_notice wn_super_update; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY wn_super_update ON public.weekly_notice FOR UPDATE TO authenticated USING (public.is_super()) WITH CHECK (public.is_super());