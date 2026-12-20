-- Program hours: 140 -> 138 (Mustafa, Dec 1). Rollback = the file 2026-12-01-hours-138-ROLLBACK.sql
update knowledge_docs set body=replace(body,'الساعات المعتمدة: 140 ساعة','الساعات المعتمدة: 138 ساعة'), updated_at=now() where id=18;
