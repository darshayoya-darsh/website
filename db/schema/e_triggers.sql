


--
-- Name: academic_courses acad_touch_t; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER acad_touch_t BEFORE UPDATE ON public.academic_courses FOR EACH ROW EXECUTE FUNCTION public.acad_touch();



--
-- Name: admin_grants admin_grants_guard_t; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER admin_grants_guard_t BEFORE INSERT OR DELETE OR UPDATE ON public.admin_grants FOR EACH ROW EXECUTE FUNCTION public.admin_grants_guard();



--
-- Name: academic_courses audit_academic; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER audit_academic AFTER INSERT OR DELETE OR UPDATE ON public.academic_courses FOR EACH ROW EXECUTE FUNCTION public.acad_audit_trg();



--
-- Name: batch_links audit_batch_links; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER audit_batch_links AFTER INSERT OR DELETE OR UPDATE ON public.batch_links FOR EACH ROW EXECUTE FUNCTION public.audit_trg();



--
-- Name: files audit_files; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER audit_files AFTER INSERT OR DELETE OR UPDATE ON public.files FOR EACH ROW EXECUTE FUNCTION public.audit_trg();



--
-- Name: admin_grants audit_grants; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER audit_grants AFTER INSERT OR DELETE OR UPDATE ON public.admin_grants FOR EACH ROW EXECUTE FUNCTION public.audit_trg();



--
-- Name: news audit_news; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER audit_news AFTER INSERT OR DELETE OR UPDATE ON public.news FOR EACH ROW EXECUTE FUNCTION public.news_audit_trg();



--
-- Name: opportunities audit_opportunities; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER audit_opportunities AFTER INSERT OR DELETE OR UPDATE ON public.opportunities FOR EACH ROW EXECUTE FUNCTION public.opp_audit_trg();



--
-- Name: profiles audit_profiles; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER audit_profiles AFTER UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.audit_trg();



--
-- Name: admin_requests audit_requests; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER audit_requests AFTER INSERT OR UPDATE ON public.admin_requests FOR EACH ROW EXECUTE FUNCTION public.audit_trg();



--
-- Name: resource_categories audit_rescat; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER audit_rescat AFTER INSERT OR DELETE OR UPDATE ON public.resource_categories FOR EACH ROW EXECUTE FUNCTION public.rescat_audit_trg();



--
-- Name: schedules audit_schedules; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER audit_schedules AFTER INSERT OR DELETE OR UPDATE ON public.schedules FOR EACH ROW EXECUTE FUNCTION public.audit_trg();



--
-- Name: scholarships audit_scholarships; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER audit_scholarships AFTER INSERT OR DELETE OR UPDATE ON public.scholarships FOR EACH ROW EXECUTE FUNCTION public.sch_audit_trg();



--
-- Name: batch_links batch_links_touch; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER batch_links_touch BEFORE INSERT OR UPDATE ON public.batch_links FOR EACH ROW EXECUTE FUNCTION public.batch_links_touch();



--
-- Name: site_content_draft content_touch_d; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER content_touch_d BEFORE UPDATE ON public.site_content_draft FOR EACH ROW EXECUTE FUNCTION public.content_touch();



--
-- Name: site_dict content_touch_dict; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER content_touch_dict BEFORE UPDATE ON public.site_dict FOR EACH ROW EXECUTE FUNCTION public.content_touch();



--
-- Name: el_names content_touch_eln; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER content_touch_eln BEFORE UPDATE ON public.el_names FOR EACH ROW EXECUTE FUNCTION public.content_touch();



--
-- Name: site_faq content_touch_f; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER content_touch_f BEFORE UPDATE ON public.site_faq FOR EACH ROW EXECUTE FUNCTION public.content_touch();



--
-- Name: lab_sims content_touch_l; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER content_touch_l BEFORE UPDATE ON public.lab_sims FOR EACH ROW EXECUTE FUNCTION public.content_touch();



--
-- Name: program_settings content_touch_p; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER content_touch_p BEFORE UPDATE ON public.program_settings FOR EACH ROW EXECUTE FUNCTION public.content_touch();



--
-- Name: research_resources content_touch_r; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER content_touch_r BEFORE UPDATE ON public.research_resources FOR EACH ROW EXECUTE FUNCTION public.content_touch();



--
-- Name: site_switches content_touch_s; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER content_touch_s BEFORE UPDATE ON public.site_switches FOR EACH ROW EXECUTE FUNCTION public.content_touch();



--
-- Name: site_content content_touch_t; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER content_touch_t BEFORE UPDATE ON public.site_content FOR EACH ROW EXECUTE FUNCTION public.content_touch();



--
-- Name: experiences experiences_guard_t; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER experiences_guard_t BEFORE INSERT ON public.experiences FOR EACH ROW EXECUTE FUNCTION public.experiences_guard();



--
-- Name: el_names hist_el_names; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER hist_el_names AFTER INSERT OR DELETE OR UPDATE ON public.el_names FOR EACH ROW EXECUTE FUNCTION public.content_hist_trg();



--
-- Name: lab_sims hist_lab_sims; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER hist_lab_sims AFTER INSERT OR DELETE OR UPDATE ON public.lab_sims FOR EACH ROW EXECUTE FUNCTION public.content_hist_trg();



--
-- Name: program_settings hist_program_settings; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER hist_program_settings AFTER INSERT OR DELETE OR UPDATE ON public.program_settings FOR EACH ROW EXECUTE FUNCTION public.content_hist_trg();



--
-- Name: research_resources hist_research_resources; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER hist_research_resources AFTER INSERT OR DELETE OR UPDATE ON public.research_resources FOR EACH ROW EXECUTE FUNCTION public.content_hist_trg();



--
-- Name: site_content hist_site_content; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER hist_site_content AFTER INSERT OR DELETE OR UPDATE ON public.site_content FOR EACH ROW EXECUTE FUNCTION public.content_hist_trg();



--
-- Name: site_dict hist_site_dict; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER hist_site_dict AFTER INSERT OR DELETE OR UPDATE ON public.site_dict FOR EACH ROW EXECUTE FUNCTION public.content_hist_trg();



--
-- Name: site_faq hist_site_faq; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER hist_site_faq AFTER INSERT OR DELETE OR UPDATE ON public.site_faq FOR EACH ROW EXECUTE FUNCTION public.content_hist_trg();



--
-- Name: site_switches hist_site_switches; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER hist_site_switches AFTER INSERT OR DELETE OR UPDATE ON public.site_switches FOR EACH ROW EXECUTE FUNCTION public.content_hist_trg();



--
-- Name: news news_touch_t; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER news_touch_t BEFORE UPDATE ON public.news FOR EACH ROW EXECUTE FUNCTION public.news_touch();



--
-- Name: academic_courses notif_t_courses; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER notif_t_courses AFTER INSERT ON public.academic_courses FOR EACH ROW EXECUTE FUNCTION public.notif_simple();



--
-- Name: files notif_t_files; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER notif_t_files AFTER INSERT ON public.files FOR EACH ROW EXECUTE FUNCTION public.notif_files();



--
-- Name: interest_suggestions notif_t_int_sugg; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER notif_t_int_sugg AFTER UPDATE OF status ON public.interest_suggestions FOR EACH ROW EXECUTE FUNCTION public.notif_sugg_status();



--
-- Name: lab_sims notif_t_lab; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER notif_t_lab AFTER INSERT ON public.lab_sims FOR EACH ROW EXECUTE FUNCTION public.notif_simple();



--
-- Name: news notif_t_news; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER notif_t_news AFTER INSERT ON public.news FOR EACH ROW EXECUTE FUNCTION public.notif_simple();



--
-- Name: opportunities notif_t_opps; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER notif_t_opps AFTER INSERT ON public.opportunities FOR EACH ROW EXECUTE FUNCTION public.notif_simple();



--
-- Name: program_settings notif_t_prog; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER notif_t_prog AFTER UPDATE ON public.program_settings FOR EACH ROW EXECUTE FUNCTION public.notif_program_open();



--
-- Name: research_resources notif_t_res; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER notif_t_res AFTER INSERT ON public.research_resources FOR EACH ROW EXECUTE FUNCTION public.notif_simple();



--
-- Name: schedules notif_t_sched_ins; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER notif_t_sched_ins AFTER INSERT ON public.schedules FOR EACH ROW EXECUTE FUNCTION public.notif_schedules();



--
-- Name: schedules notif_t_sched_upd; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER notif_t_sched_upd AFTER UPDATE ON public.schedules FOR EACH ROW EXECUTE FUNCTION public.notif_schedules();



--
-- Name: scholarships notif_t_schol; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER notif_t_schol AFTER INSERT ON public.scholarships FOR EACH ROW EXECUTE FUNCTION public.notif_simple();



--
-- Name: suggestions notif_t_sugg; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER notif_t_sugg AFTER UPDATE OF status ON public.suggestions FOR EACH ROW EXECUTE FUNCTION public.notif_sugg_status();



--
-- Name: term_suggestions notif_t_term_sugg; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER notif_t_term_sugg AFTER UPDATE OF status ON public.term_suggestions FOR EACH ROW EXECUTE FUNCTION public.notif_sugg_status();



--
-- Name: opportunities opp_touch_t; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER opp_touch_t BEFORE UPDATE ON public.opportunities FOR EACH ROW EXECUTE FUNCTION public.opp_touch();



--
-- Name: profiles profiles_guard_status_role_t; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER profiles_guard_status_role_t BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.profiles_guard_status_role();



--
-- Name: scholarships sch_touch_t; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER sch_touch_t BEFORE UPDATE ON public.scholarships FOR EACH ROW EXECUTE FUNCTION public.sch_touch();



--
-- Name: suggestions suggestions_status_log_t; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER suggestions_status_log_t AFTER UPDATE ON public.suggestions FOR EACH ROW EXECUTE FUNCTION public.suggestions_status_log();



--
-- Name: suggestions suggestions_touch_t; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER suggestions_touch_t BEFORE UPDATE ON public.suggestions FOR EACH ROW EXECUTE FUNCTION public.suggestions_touch();



--
-- Name: term_reports term_reports_limit_t; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER term_reports_limit_t BEFORE INSERT ON public.term_reports FOR EACH ROW EXECUTE FUNCTION public.term_reports_limit();



--
-- Name: term_suggestions term_suggestions_limit_t; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER term_suggestions_limit_t BEFORE INSERT ON public.term_suggestions FOR EACH ROW EXECUTE FUNCTION public.term_suggestions_limit();

CREATE TRIGGER log_sign_in_session AFTER INSERT ON auth.sessions FOR EACH ROW EXECUTE FUNCTION log_sign_in_session();

CREATE TRIGGER log_sign_in_aal2 AFTER UPDATE ON auth.sessions FOR EACH ROW WHEN (((new.aal = 'aal2'::auth.aal_level) AND (old.aal IS DISTINCT FROM 'aal2'::auth.aal_level))) EXECUTE FUNCTION log_sign_in_session();