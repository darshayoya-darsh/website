-- فحص دخان لطبقة الكتابة (بند ١ / م١). بيتشغل في معاملة واحدة وبيرجع كل حاجة في الآخر.
begin;
select set_config('request.jwt.claims', '{"sub":"48eea8eb-97a9-4a22-be5a-76f3307049ee","role":"authenticated"}', true);
select public.admin_content('news.save', '{"chip":"probe3","title":"RPC probe news","body":"Written through the single API layer.","status":"hidden"}'::jsonb) as created;
select public.admin_content('news.save', jsonb_build_object('id',(select max(id) from public.news where chip = 'probe3')::text,'status','live')) as published;
select public.notif_audience_count(null,null,null) as audience;
select public.admin_content('news.delete', jsonb_build_object('id',(select max(id) from public.news where chip = 'probe3'))) as deleted;
select action, target from public.admin_audit order by id desc limit 3;
rollback;
