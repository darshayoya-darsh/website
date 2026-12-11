# حالة النسخ الاحتياطي

- آخر نسخة: 2026-12-11T11:08Z (UTC) — azu-2026-12-11T1107Z.tar.gpg — 229647 بايت
- المكان: مستودع خاص darshayoya-darsh/azu-science-backups (مش المستودع العام)
- اختبار الاسترجاع: tables=62 profiles=34 courses=3699 files=0 faq=26 news=0 errors=72 auth_users=34
- قراءة رجوعًا من المستودع الخاص: profiles=32 courses=3699 auth_users=32
- المحتوى: public.sql (كل الجداول العامة) + auth_users.csv + auth_identities.csv
- طريقة الفك: gpg --decrypt <file> | tar -xzf - ثم psql -v ON_ERROR_STOP=1 -f public.sql
- المفتاح: في الخزنة، اسم "AZU weekly backup passphrase"
