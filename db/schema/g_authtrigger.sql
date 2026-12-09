

--
-- PostgreSQL database dump complete
--



-- triggers on auth schema objects (kept out of the public dump on purpose)
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION handle_new_user();