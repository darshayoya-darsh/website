# مخططات النظام — AZU Science

> كل المخططات نصية (Mermaid) عشان تتحوّل لصور في أي أداة، وتتحدّث مع الكود.
> المصدر: قراءة الكود في `src/` و`worker/src/`، وسكيما قاعدة البيانات من مشروع الإنتاج (قراءة فقط).
> آخر تحديث: ٢٠ ديسمبر ٢٠٢٦.

---

## ١. مخطط النظام (System context)

```mermaid
graph TB
    subgraph Browser["المتصفح — تطبيق React"]
        UI["الواجهة (React 18 + Vite)"]
        SW["Service Worker — كاش الأصول"]
        LS["تخزين محلي: الجلسة + التفضيلات"]
    end

    subgraph Edge["الحافة"]
        GH["GitHub Pages<br/>/website (الحي)<br/>/website/test (التجريبي)"]
        CF["Cloudflare Worker<br/>المساعد · الملفات · الحدود"]
    end

    subgraph Backend["الخلفية"]
        SB["Supabase<br/>Auth + Postgres + RLS"]
        B2["Backblaze B2<br/>تخزين الملفات"]
    end

    subgraph Third["خدمات خارجية"]
        HC["hCaptcha"]
        PWN["Have I Been Pwned<br/>كشف كلمات السر المسربة"]
        RCSB["RCSB PDB<br/>بيانات المجسمات"]
    end

    UI --> GH
    UI -- "REST /rpc (JWT)" --> SB
    UI -- "رفع/فتح/حذف ملف" --> CF
    UI -- "توكن التحقق" --> HC
    UI -- "فحص كلمة السر" --> PWN
    CF --> B2
    CF --> SB
    UI --> RCSB
    SW --> GH
    LS --- UI
```

**نقطتان تستاهلان الانتباه للمراجع:**
- لا يوجد سيرفر تطبيق تقليدي: المنطق الحسّاس كله إمّا في **سياسات RLS ودوال SQL** داخل Supabase، أو في **الـWorker**.
- الواجهة تتكلم مع Supabase **مباشرة** بمفتاح عام (publishable)، والحماية كلها في RLS — مش في طبقة وسيطة.

---

## ٢. مخطط النشر (Deployment)

```mermaid
graph LR
    subgraph Repo["مستودع darshayoya-darsh/website"]
        SRC["فرع الكود<br/>(src/ · web/ · worker/ · db/)"]
        GHP["فرع gh-pages<br/>الحي في الجذر + التجريبي في /test"]
    end

    subgraph CI["GitHub Actions (٨ workflows)"]
        CI1["ci — فحص صيغة Worker + npm ci + فحص فروق البيانات"]
        CI2["perf — Lighthouse بحدود"]
        CI3["link-check"]
        CI4["schema-dump"]
        CI5["backup — نسخة مشفرة أسبوعية + اختبار استرجاع"]
        CI6["deploy-live / deploy-worker / last-good"]
    end

    subgraph Envs["البيئتان"]
        LIVE["الحي<br/>Supabase: مشروع الإنتاج<br/>الجمهور: طلبة حقيقيون"]
        TEST["التجريبي<br/>Supabase: مشروع منفصل<br/>noindex + robots ممنوع"]
    end

    SRC --> CI1 --> CI2
    SRC --> CI3
    SRC --> CI4
    LIVE --> CI5
    GHP --> LIVE
    GHP --> TEST
    CI6 --> GHP
```

**البناء:** `cd web && npm run build` — والبناء بيولّد 404، صفحات SEO، هيدر CSP، منع فهرسة للتجريبي، وبصمة للـService Worker.
**النشر:** دفع محتويات `web/dist` إلى `gh-pages` (الجذر = الحي، `/test` = التجريبي).
**الفصل بين البيئتين** يتم وقت البناء عبر متغيّرات (`AZU_LANE`, `AZU_BASE`, `AZU_SUPA_URL`, `AZU_SUPA_KEY`).

---

## ٣. مخطط المصادقة (Authentication)

```mermaid
sequenceDiagram
    participant U as المستخدم
    participant W as الواجهة
    participant C as hCaptcha
    participant S as Supabase Auth
    participant K as Cloudflare Worker

    U->>W: إيميل + كلمة سر
    W->>C: يطلب توكن تحقق (اختياري — fail-open لو الويدجت فشل)
    C-->>W: توكن
    W->>K: POST /login (إيميل · كلمة سر · توكن)
    alt الـWorker متاح
        K->>S: تحقق + فحص كلمة السر المسربة
        S-->>K: جلسة
        K-->>W: access + refresh
    else الـWorker غير متاح
        W->>S: طلب مباشر (نفس البيانات)
        S-->>W: جلسة
    end
    W->>W: تخزين الجلسة محليًا
    Note over W: لأصحاب role=admin فقط:<br/>بوابة تحقق بخطوتين (TOTP)
    W->>S: تحدّي + كود → جلسة aal2
    W->>W: تفتح اللوحة لو is_super()
```

**قواعد مثبتة في هذا المسار:**
- توكن التحقق (hCaptcha) **لا يقفل الدخول** لو الويدجت فشل تحميل — الدخول بيكمّل، والحماية الحقيقية (قفل بعد ٥ محاولات + حد الشبكة + كشف كلمات السر المسربة) شغالة.
- بوابة التحقق بخطوتين **لا تُرسم** على راوت الدخول ولا بجلسة منتهية.
- صلاحية السوبر أدمن مرتبطة بجلسة `aal2` + توكن TOTP حديث (نافذة ساعة) — بعدها الصلاحية تقع ويُطلب كود جديد.

---

## ٤. مخطط التفويض (Authorization)

```mermaid
graph TB
    REQ["طلب من الواجهة (JWT)"] --> RLS{"RLS على الجدول"}
    RLS -->|"مسار سوبر أدمن"| S["is_super()"]
    RLS -->|"مسار نطاق"| SC["has_scope(tab, faculty, track, year, committee, item)"]

    S --> S1["profiles.role = admin"]
    S1 --> S2["jwt.aal = aal2"]
    S2 --> S3["amr فيه totp خلال آخر ساعة"]

    SC --> T1["التعيين يسمح بالتاب"]
    T1 --> T2{"نوع التعيين"}
    T2 -->|"faculty_admin"| F["كلية / تراك / مستوى"]
    T2 -->|"family_officer"| C["كلية / لجنة"]
    T2 -->|"tab_admin"| I["التاب كله / عنصر واحد"]

    ROOT["is_root()"] --> S
    ROOT --> RA["وجود المستخدم في root_admins"]
```

**أربع طبقات حماية في القاعدة، مش في الواجهة:**
1. **صلاحيات الجدول (GRANT)** لدور `authenticated` — على مستوى الجدول أو العمود.
2. **RLS** — أي صف يُقرأ أو يُكتب.
3. **دوال التحقق** (`is_super`, `is_root`, `has_scope`, `has_tab`, `can_manage`).
4. **Triggers حارسة** — تمنع تغيير حقول حسّاسة (الدور، النطاق، حالة الملف) من مسارات غير مصرّح لها.

---

## ٥. مخطط تدفق البيانات — دورة حياة الملف

```mermaid
stateDiagram-v2
    [*] --> اختيار: المشرف يختار ملف
    اختيار --> فحص_محلي: نوع + حجم
    فحص_محلي --> رفض: نوع غير مسموح أو > الحد
    فحص_محلي --> رفع: مقبول
    رفع --> Worker: multipart + JWT
    Worker --> B2: تخزين الكائن
    Worker --> Postgres: صف في files (b2_key, size, uploaded_by)
    Postgres --> ظاهر: للطلبة داخل نطاق الدفعة
    ظاهر --> رابط_مشاركة: توكن بوقت انتهاء (اختياري)
    ظاهر --> محذوف: حذف من اللوحة
    محذوف --> B2: حذف الكائن
    رفض --> [*]
```

**ملاحظة صادقة:** الحذف يمر بمسار الـWorker (`POST /delete`). في اختبار ٢٠ ديسمبر ظهر أن الـWorker يرفض التوكنات المُصدرة من خارج المتصفح (401) — المسار يعمل من الواجهة، ويحتاج توثيقًا لشرط التحقق الدقيق.

---

## ٦. مخطط الاعتماديات (Build-time)

```mermaid
graph LR
    subgraph Build["بناء الواجهة"]
        V["Vite 5"]
        TS["TypeScript 5.6"]
        R["React 18 + react-router 7"]
        PDF["pdf-lib + pdfjs-dist"]
        PPT["pptxgenjs"]
        M3["@google/model-viewer + 3Dmol"]
        AST["astronomy-engine"]
        HEIC["heic2any"]
    end
    V --> DIST["web/dist"]
    TS --> DIST
    R --> DIST
    PDF --> DIST
    PPT --> DIST
    M3 --> DIST
    AST --> DIST
    HEIC --> DIST
    DIST --> GHP["gh-pages"]
```

الـWorker: JavaScript خام على Cloudflare Workers (بدون حزم بناء) — يُفحص بـ`node --check` في CI.
الـCI: Node 20 (مثبت في الـworkflows).

---

## ٧. ERD — النواة

الجدول المحوري هو `profiles` (مرتبط بـ`auth.users` في Supabase). كل الكيانات الأخرى إمّا بتشاور عليه أو على جدول محتوى.

```mermaid
erDiagram
    profiles ||--o{ admin_grants : "email/created_by"
    profiles ||--o| root_admins : "user_id"
    profiles ||--o{ files : "uploaded_by"
    profiles ||--o{ notifications : "user_id"
    profiles ||--o{ portfolio_items : "user_id"
    profiles ||--o{ decks : "user_id"
    profiles ||--o{ alumni_profiles : "owner_id"
    profiles ||--o{ profile_change_requests : "profile_id"
    profiles ||--o{ activity_join_requests : "profile_id"

    files ||--o{ file_share_links : "file_id"
    notifications ||--o{ notification_reads : "notification_id"
    notifications ||--o| scheduled_notifications : "sent_notification_id"
    activities ||--o{ activity_join_requests : "activity_id"
    activities }o--|| activity_committees : "committee"
    community_groups ||--o{ community_group_reports : "group_id"
    community_groups ||--o{ community_group_link_history : "group_id"
    alumni_profiles ||--o{ alumni_contact_requests : "alumni_id"
    alumni_profiles ||--o{ opportunities : "alumni_id"
    decks ||--o{ deck_assets : "deck_id"
    about_comments ||--o{ about_comment_reports : "comment_id"
    suggestions ||--o{ suggestion_status_history : "suggestion_id"
    study_board ||--o{ study_active : "user_id"
    study_board ||--o{ study_daily : "user_id"
```

---

## ٨. ERD — المجالات

### ٨.أ الهوية والصلاحيات
```mermaid
erDiagram
    profiles {
        uuid id PK
        text email
        text role "student | admin"
        text full_name
    }
    admin_grants {
        bigint id PK
        text email
        text kind "faculty_admin | family_officer | tab_admin"
        text scope "faculty | track | cohort | section | committee | item | all"
        text faculty
        text track
        smallint year
        text section
        text item
        text committee
        text_array tabs "NULL = كل التابات"
        bool can_publish
    }
    root_admins {
        uuid user_id PK
    }
    profile_scopes {
        bigint id PK
        uuid profile_id FK
    }
    admin_requests {
        bigint id PK
        uuid requested_by FK
        uuid decided_by FK
        text status
    }
```

### ٨.ب المحتوى الأكاديمي
```mermaid
erDiagram
    academic_courses {
        text code PK
        text faculty
        text department
        smallint year
        text title
    }
    files {
        bigint id PK
        text faculty
        text department
        smallint year
        text course_code
        text kind
        text b2_key
        bigint size_bytes
        uuid uploaded_by FK
        text status
        timestamptz deleted_at
    }
    academic_calendar {
        bigint id PK
        text faculty
        date starts_on
    }
    grade_scale {
        bigint id PK
        text label
        numeric min_pct
    }
    knowledge_docs {
        bigint id PK
        text slug
        text title
        text body
    }
```

### ٨.ج المجتمع والأنشطة
```mermaid
erDiagram
    activity_committees {
        text id PK
        text ar
        text en
    }
    activities {
        bigint id PK
        text committee FK
        text title_en
        text status "draft | pending | published"
        uuid owner_id FK
    }
    activity_join_requests {
        bigint id PK
        bigint activity_id FK
        uuid profile_id FK
        text status
    }
    community_groups {
        bigint id PK
        text faculty
        text kind
        text invite_url
        int capacity
    }
    alumni_profiles {
        bigint id PK
        uuid owner_id FK
        text faculty
        text status
    }
```

### ٨.د الاتصال والمراجعة
```mermaid
erDiagram
    inbox_messages {
        bigint id PK
        text kind "contact | report | suggestion"
        text name
        text body
        timestamptz read_at "العمود الوحيد القابل للتعديل من الدور authenticated"
    }
    suggestions {
        bigint id PK
        text category
        text target_section
        text status
    }
    suggestion_status_history {
        bigint id PK
        bigint suggestion_id FK
        text action
    }
    admin_audit {
        bigint id PK
        text actor_email
        text action
        text target
        timestamptz ts
    }
    error_logs {
        bigint id PK
        text message
        timestamptz ts
    }
```

---

## ٩. فهرس الجداول

قاعدة الإنتاج فيها **٩٣ جدولًا** في `public`، و**٥٧ علاقة خارجية**. الجداول الأساسية موثّقة في الأقسام ٧ و٨؛ والباقي (ألعاب، مساعد، قاموس، تصويت، تتبع دراسة) مذكور بالاسم في `docs/engineering/02-database.md` مع عمود الوصف.

---

## ١٠. ما لا يوجد في هذا الملف

- **مخطط تدفق بيانات تفصيلي (DFD)** لكل شاشة: مش موجود.
- **مخطط تسلسل لعمليات اللوحة** (إضافة مشرف، نشر خبر): مش موجود — يحتاج جهدًا منفصلًا.
- أي مخطط يعتمد على أرقام أداء حقيقية: مش موجود (يحتاج قياسًا مُدارًا).
