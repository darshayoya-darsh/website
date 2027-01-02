# حالة النسخ الاحتياطي

- آخر نسخة: 2027-01-02T07:51Z (UTC) — azu-2027-01-02T0751Z.tar.gpg — 692070 بايت
- المكان: مستودع خاص darshayoya-darsh/azu-science-backups (مش المستودع العام)
- اختبار الاسترجاع: tables=100 profiles=43 courses=3699 files=2 faq=26 news=2 errors=102 auth_users=43
- قراءة رجوعًا من المستودع الخاص: profiles=43 courses=3699 auth_users=43
- المحتوى: public.sql (كل الجداول العامة) + auth_users.csv + auth_identities.csv
- طريقة الفك: gpg --decrypt <file> | tar -xzf - ثم psql -v ON_ERROR_STOP=1 -f public.sql
- المفتاح: في الخزنة، اسم "AZU weekly backup passphrase"
