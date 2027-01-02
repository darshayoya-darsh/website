# حالة النسخ الاحتياطي

- آخر نسخة: 2026-12-19T02:04Z (UTC) — azu-2026-12-19T0204Z.tar.gpg — 646623 بايت
- المكان: مستودع خاص darshayoya-darsh/azu-science-backups (مش المستودع العام)
- اختبار الاسترجاع: tables=92 profiles=41 courses=3699 files=2 faq=26 news=2 errors=84 auth_users=41
- قراءة رجوعًا من المستودع الخاص: profiles=41 courses=3699 auth_users=41
- المحتوى: public.sql (كل الجداول العامة) + auth_users.csv + auth_identities.csv
- طريقة الفك: gpg --decrypt <file> | tar -xzf - ثم psql -v ON_ERROR_STOP=1 -f public.sql
- المفتاح: في الخزنة، اسم "AZU weekly backup passphrase"
