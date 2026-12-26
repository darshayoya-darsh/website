# حالة النسخ الاحتياطي

- آخر نسخة: 2026-12-26T02:10Z (UTC) — azu-2026-12-26T0210Z.tar.gpg — 662699 بايت
- المكان: مستودع خاص darshayoya-darsh/azu-science-backups (مش المستودع العام)
- اختبار الاسترجاع: tables=95 profiles=42 courses=3699 files=2 faq=26 news=2 errors=91 auth_users=42
- قراءة رجوعًا من المستودع الخاص: profiles=42 courses=3699 auth_users=42
- المحتوى: public.sql (كل الجداول العامة) + auth_users.csv + auth_identities.csv
- طريقة الفك: gpg --decrypt <file> | tar -xzf - ثم psql -v ON_ERROR_STOP=1 -f public.sql
- المفتاح: في الخزنة، اسم "AZU weekly backup passphrase"
