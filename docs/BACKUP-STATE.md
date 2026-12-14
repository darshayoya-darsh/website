# حالة النسخ الاحتياطي

- آخر نسخة: 2026-12-14T10:51Z (UTC) — azu-2026-12-14T1051Z.tar.gpg — 253105 بايت
- المكان: مستودع خاص darshayoya-darsh/azu-science-backups (مش المستودع العام)
- اختبار الاسترجاع: tables=65 profiles=38 courses=3699 files=0 faq=26 news=2 errors=72 auth_users=38
- قراءة رجوعًا من المستودع الخاص: profiles=38 courses=3699 auth_users=38
- المحتوى: public.sql (كل الجداول العامة) + auth_users.csv + auth_identities.csv
- طريقة الفك: gpg --decrypt <file> | tar -xzf - ثم psql -v ON_ERROR_STOP=1 -f public.sql
- المفتاح: في الخزنة، اسم "AZU weekly backup passphrase"
