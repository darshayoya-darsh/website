/* محتوى صفحتي الخصوصية والشروط.
   العربي منقول بالحرف من نص مصطفى اللي بعته (14 ديسمبر 2026)، والإنجليزي ترجمة له بنفس الترتيب.
   الملف ده متولّد من النص الأصلي ببرنامج، فمفيش أي تعديل يدوي على الكلمات. */

export type LegalPart = { k: 'p' | 'h3'; t: string } | { k: 'ul'; items: string[] };
export type LegalSection = { h: string; parts: LegalPart[] };
export type LegalDoc = { title: string; sub: string; date: string; sections: LegalSection[]; foot: string[] };

export const PRIVACY_AR: LegalDoc = {
 "title": "سياسة الخصوصية",
 "sub": "منصة AZU Science",
 "date": "تاريخ آخر تحديث: 11 ديسمبر 2026",
 "sections": [
  {
   "h": "1. مقدمة وتعريف بالمنصة",
   "parts": [
    {
     "k": "p",
     "t": "تُعد منصة AZU Science مبادرة طلابية مستقلة موجهة لطلاب كليات العلوم بجامعة الأزهر، وتهدف إلى توفير بيئة رقمية تساعد الطلاب على الوصول إلى المحتوى الأكاديمي والاستفادة من الأدوات والخدمات التعليمية المتاحة عبر المنصة."
    },
    {
     "k": "p",
     "t": "وتؤكد المنصة أنها كيان طلابي مستقل، ولا تمثل الموقع الرسمي لجامعة الأزهر أو أي من كلياتها، ولا تتحدث باسم أي جهة إدارية أو أكاديمية تابعة للجامعة."
    },
    {
     "k": "p",
     "t": "توضح هذه السياسة طبيعة البيانات التي تجمعها المنصة، وأغراض استخدامها، وآليات تخزينها ومعالجتها، والجهات التي قد تتمكن من الوصول إليها، بالإضافة إلى الحقوق المتاحة للمستخدمين فيما يتعلق ببياناتهم الشخصية."
    }
   ]
  },
  {
   "h": "2. البيانات التي نقوم بجمعها",
   "parts": [
    {
     "k": "p",
     "t": "تجمع المنصة بعض البيانات اللازمة لتشغيل خدماتها وتحسين تجربة الاستخدام، وتشمل ما يلي:"
    },
    {
     "k": "h3",
     "t": "أولًا: بيانات الحساب الشخصي"
    },
    {
     "k": "ul",
     "items": [
      "البريد الإلكتروني المستخدم في إنشاء الحساب.",
      "الاسم المسجل للمستخدم.",
      "الكلية والقسم والسنة الدراسية والشعبة، إن وجدت.",
      "الصورة الشخصية، في حال قيام المستخدم برفعها.",
      "لغة واجهة الاستخدام.",
      "تاريخ إنشاء الحساب."
     ]
    },
    {
     "k": "p",
     "t": "ولا تتيح المنصة لأعضاء فريق العمل أو المشرفين الاطلاع على كلمات مرور المستخدمين بصورتها الأصلية، حيث تتم معالجتها وتخزينها من خلال مزود خدمة قاعدة البيانات وفق آليات الحماية المعتمدة لديه."
    },
    {
     "k": "h3",
     "t": "ثانيًا: بيانات النشاط داخل المنصة"
    },
    {
     "k": "p",
     "t": "قد تحتفظ المنصة بالبيانات المرتبطة باستخدام الخدمات المختلفة، ومنها:"
    },
    {
     "k": "ul",
     "items": [
      "حالة إنجاز المقررات الدراسية.",
      "الجداول الدراسية الشخصية.",
      "بيانات الوقت المسجل في لوحة المذاكرة، عند استخدام هذه الخدمة.",
      "المحتوى الذي ينشره المستخدم، بما في ذلك التعليقات والتجارب والمقترحات.",
      "الرسائل المرسلة من خلال صفحات التواصل والإبلاغ."
     ]
    },
    {
     "k": "h3",
     "t": "ثالثًا: بيانات الإشعارات"
    },
    {
     "k": "p",
     "t": "في حال تفعيل المستخدم للإشعارات، تحتفظ المنصة بمعرّف تقني خاص بالمتصفح أو الجهاز، بما يسمح بإرسال الإشعارات إليه."
    },
    {
     "k": "p",
     "t": "ويتم حذف هذا المعرّف عند إيقاف الإشعارات، وفق آلية إدارة الاشتراكات المعتمدة في المنصة."
    },
    {
     "k": "h3",
     "t": "رابعًا: بيانات استخدام المساعد الذكي"
    },
    {
     "k": "p",
     "t": "عند استخدام المساعد الذكي، يُرسل السؤال الذي يقدمه المستخدم إلى مزود نموذج الذكاء الاصطناعي، بهدف معالجة الطلب وإنشاء الإجابة المناسبة."
    },
    {
     "k": "p",
     "t": "وفي حال قيام المستخدم بتقييم إجابة أو الإبلاغ عنها، يتم إرسال السؤال والإجابة المرتبطة به إلى الجهة المعنية دون إرفاق اسم المستخدم أو بيانات حسابه، وفق الآلية الموضحة في النظام."
    },
    {
     "k": "h3",
     "t": "خامسًا: السجلات والبيانات التقنية"
    },
    {
     "k": "p",
     "t": "تحتفظ المنصة ببعض السجلات التقنية اللازمة لمتابعة الأداء ومعالجة الأخطاء، وتشمل:"
    },
    {
     "k": "ul",
     "items": [
      "رسائل الأخطاء التقنية.",
      "الصفحة المرتبطة بحدوث الخطأ.",
      "عدادات تنظيم الطلبات والحد من تكرارها."
     ]
    },
    {
     "k": "p",
     "t": "ولا تتضمن هذه السجلات، وفق تصميم النظام الحالي، محتوى الرسائل الشخصية للمستخدمين."
    }
   ]
  },
  {
   "h": "3. استخدام البيانات الشخصية",
   "parts": [
    {
     "k": "p",
     "t": "تستخدم المنصة البيانات التي تجمعها للأغراض المرتبطة بتشغيل خدماتها، وتشمل:"
    },
    {
     "k": "ul",
     "items": [
      "إنشاء حسابات المستخدمين وإدارتها.",
      "تحديد الكلية والقسم والسنة الدراسية المناسبة لعرض المحتوى الأكاديمي.",
      "توفير الخدمات والأدوات التعليمية المرتبطة بحساب المستخدم.",
      "تنظيم التفاعل داخل المجتمع الطلابي.",
      "إدارة الإشعارات عند تفعيلها.",
      "استقبال المقترحات والبلاغات وطلبات التواصل ومعالجتها.",
      "متابعة الأداء التقني واكتشاف الأخطاء وتحسين جودة الخدمات."
     ]
    },
    {
     "k": "p",
     "t": "ولا يجوز استخدام البيانات خارج الأغراض المرتبطة بتشغيل المنصة وإدارة خدماتها إلا وفق أساس مشروع ومعلن للمستخدم."
    }
   ]
  },
  {
   "h": "4. الوصول إلى البيانات والصلاحيات",
   "parts": [
    {
     "k": "p",
     "t": "تلتزم المنصة بتطبيق مبدأ تحديد الصلاحيات وفق طبيعة الدور الوظيفي داخل النظام، وذلك على النحو التالي:"
    },
    {
     "k": "h3",
     "t": "بيانات المستخدم الظاهرة للطلاب:"
    },
    {
     "k": "p",
     "t": "قد يظهر اسم المستخدم وصورته الشخصية للطلاب المسجلين في المواضع التي يشارك فيها، مثل لوحة المذاكرة والتعليقات والتجارب المنشورة."
    },
    {
     "k": "h3",
     "t": "البيانات الأكاديمية:"
    },
    {
     "k": "p",
     "t": "تُستخدم بيانات الكلية والقسم والسنة الدراسية والشعبة لتخصيص المحتوى والخدمات، كما يمكن للمشرفين المختصين الاطلاع على البيانات اللازمة لأداء مهامهم التنظيمية."
    },
    {
     "k": "h3",
     "t": "صلاحيات المشرفين:"
    },
    {
     "k": "p",
     "t": "يقتصر وصول المشرف على الملفات والطلبات والبيانات المرتبطة بالكلية التي يتولى الإشراف عليها، وفق الصلاحيات الممنوحة له."
    },
    {
     "k": "h3",
     "t": "صلاحيات المدير العام (Super Admin):"
    },
    {
     "k": "p",
     "t": "يختص المدير العام بالاطلاع على صلاحيات المشرفين وسجل التغييرات الإدارية، وفق نظام الصلاحيات المعتمد."
    },
    {
     "k": "h3",
     "t": "كلمات المرور:"
    },
    {
     "k": "p",
     "t": "لا يملك فريق المنصة أو المشرفون صلاحية الاطلاع على كلمات مرور المستخدمين بصورتها الأصلية."
    },
    {
     "k": "p",
     "t": "ويُسجَّل عنوان الشبكة (IP) ونوع المتصفح عند تسجيل دخول الحسابات الإدارية، وتُحفظ هذه البيانات ضمن سجل التغييرات الإداري لأغراض الأمان والمراجعة، ويقتصر الاطلاع على هذا السجل على المدير العام."
    }
   ]
  },
  {
   "h": "5. الجهات والخدمات التقنية المستخدمة",
   "parts": [
    {
     "k": "p",
     "t": "تعتمد المنصة على مجموعة من الخدمات التقنية الخارجية لتشغيل بنيتها التحتية وتقديم خدماتها، وتشمل:"
    },
    {
     "k": "ul",
     "items": [
      "Supabase: لاستضافة قاعدة البيانات وإدارة الحسابات.",
      "Backblaze: لتخزين الملفات.",
      "Cloudflare: لتوفير خدمات الوصول إلى الملفات والإشعارات.",
      "GitHub Pages: لاستضافة الموقع الإلكتروني.",
      "Google Fonts: لتوفير الخطوط المستخدمة في واجهة الموقع.",
      "مزود نموذج الذكاء الاصطناعي: لمعالجة الأسئلة المرسلة إلى المساعد الذكي وإنشاء الإجابات."
     ]
    },
    {
     "k": "p",
     "t": "وقد تخضع البيانات المرسلة إلى هذه الخدمات لسياسات الخصوصية وشروط الاستخدام الخاصة بمقدميها، وذلك في حدود الخدمات التي يقدمونها."
    }
   ]
  },
  {
   "h": "6. الاحتفاظ بالبيانات والنسخ الاحتياطية",
   "parts": [
    {
     "k": "p",
     "t": "تحتفظ المنصة ببيانات الحساب طوال فترة وجود الحساب، ما لم يطلب المستخدم حذفها وفق الإجراءات الموضحة في هذه السياسة، أو تستلزم متطلبات التشغيل أو الالتزامات القانونية الاحتفاظ ببعض البيانات."
    },
    {
     "k": "p",
     "t": "وتُجرى نسخ احتياطية أسبوعية مشفرة، وتُحفظ في مستودع خاص."
    },
    {
     "k": "p",
     "t": "وبناءً عليه، قد تظل بعض البيانات المحذوفة موجودة مؤقتًا ضمن نسخ احتياطية سابقة إلى حين انتهاء فترة الاحتفاظ بها أو استبدالها وفق آلية النسخ الاحتياطي المعتمدة."
    }
   ]
  },
  {
   "h": "7. حذف الحساب والبيانات الشخصية",
   "parts": [
    {
     "k": "p",
     "t": "يحق للمستخدم طلب حذف حسابه وبياناته الشخصية من خلال إحدى الوسيلتين التاليتين:"
    },
    {
     "k": "ul",
     "items": [
      "إرسال طلب عبر صفحة «تواصل معنا» داخل المنصة.",
      "إرسال الطلب من البريد الإلكتروني المسجل في الحساب."
     ]
    },
    {
     "k": "p",
     "t": "وبعد التحقق من الطلب، تتولى المنصة حذف الحساب والبيانات الشخصية المرتبطة به وفق الإجراءات التقنية المعتمدة."
    },
    {
     "k": "p",
     "t": "كما يمكن للمستخدم طلب حذف المحتوى الذي سبق له نشره داخل المنصة، ويُعالج هذا الطلب وفق طبيعة المحتوى وإمكانية حذفه من الأنظمة والسجلات والنسخ الاحتياطية."
    }
   ]
  },
  {
   "h": "8. حقوق المستخدم",
   "parts": [
    {
     "k": "p",
     "t": "يحق للمستخدم، في حدود الإمكانات التقنية والإجراءات المعتمدة، التقدم بطلبات تتعلق ببياناته الشخصية، وتشمل:"
    },
    {
     "k": "ul",
     "items": [
      "طلب الحصول على نسخة من بياناته.",
      "طلب تصحيح البيانات غير الدقيقة.",
      "طلب حذف بياناته الشخصية.",
      "الاستفسار عن كيفية جمع بياناته واستخدامها."
     ]
    },
    {
     "k": "p",
     "t": "وتُقدم هذه الطلبات من خلال قنوات التواصل المحددة في هذه السياسة."
    }
   ]
  },
  {
   "h": "9. حماية البيانات وأمن المعلومات",
   "parts": [
    {
     "k": "p",
     "t": "تعمل المنصة على تطبيق مجموعة من التدابير التقنية والتنظيمية لحماية البيانات، وتشمل وفق البنية الحالية:"
    },
    {
     "k": "ul",
     "items": [
      "استخدام اتصالات مشفرة أثناء نقل البيانات.",
      "تطبيق صلاحيات الوصول على مستوى الصفوف داخل قاعدة البيانات (Row Level Security).",
      "تنظيم صلاحيات المستخدمين والمشرفين وفق أدوارهم.",
      "تسجيل التغييرات الإدارية من خلال سجل النشاط الإداري.",
      "تسجيل عنوان الشبكة (IP) ونوع المتصفح عند دخول الحسابات الإدارية، ضمن سجل التغييرات الإداري."
     ]
    },
    {
     "k": "p",
     "t": "ومع ذلك، لا يمكن ضمان الحماية المطلقة لأي نظام إلكتروني من جميع المخاطر التقنية، وتعمل المنصة على متابعة إجراءات الحماية وتطويرها بما يتناسب مع طبيعة خدماتها."
    }
   ]
  },
  {
   "h": "10. تحديث سياسة الخصوصية",
   "parts": [
    {
     "k": "p",
     "t": "تحتفظ المنصة بحق مراجعة هذه السياسة وتحديثها عند الحاجة، بما يتوافق مع التغييرات التقنية أو التشغيلية أو متطلبات العمل."
    },
    {
     "k": "p",
     "t": "ويُشار إلى تاريخ آخر تحديث في بداية هذه الصفحة، وتعمل المنصة على توضيح التغييرات الجوهرية للمستخدمين عبر القنوات المناسبة."
    }
   ]
  },
  {
   "h": "11. التواصل والاستفسارات",
   "parts": [
    {
     "k": "p",
     "t": "للاستفسار عن سياسة الخصوصية أو تقديم طلب يتعلق بالبيانات الشخصية، يمكن للمستخدم التواصل مع فريق المنصة من خلال صفحة «تواصل معنا»."
    }
   ]
  }
 ],
 "foot": [
  "AZU Science",
  "منصة طلابية مستقلة لخدمة طلاب كليات العلوم بجامعة الأزهر."
 ]
};

export const PRIVACY_EN: LegalDoc = {
 "title": "Privacy Policy",
 "sub": "AZU Science Platform",
 "date": "Last updated: 11 December 2026",
 "sections": [
  {
   "h": "1. Introduction and platform definition",
   "parts": [
    {
     "k": "p",
     "t": "AZU Science is an independent student initiative directed at students of the faculties of science at Al-Azhar University, aiming to provide a digital environment that helps students reach academic content and make use of the educational tools and services available through the platform."
    },
    {
     "k": "p",
     "t": "The platform affirms that it is an independent student entity. It does not represent the official website of Al-Azhar University or any of its faculties, and it does not speak on behalf of any administrative or academic body affiliated with the university."
    },
    {
     "k": "p",
     "t": "This policy explains the nature of the data the platform collects, the purposes for which it is used, how it is stored and processed, the parties that may be able to access it, and the rights available to users in relation to their personal data."
    }
   ]
  },
  {
   "h": "2. The data we collect",
   "parts": [
    {
     "k": "p",
     "t": "The platform collects certain data needed to operate its services and improve the user experience, including the following:"
    },
    {
     "k": "h3",
     "t": "First: Personal account data"
    },
    {
     "k": "ul",
     "items": [
      "The email address used to create the account.",
      "The name registered for the user.",
      "The faculty, department, academic year and section, where they exist.",
      "The profile picture, if the user uploads one.",
      "The interface language.",
      "The date the account was created."
     ]
    },
    {
     "k": "p",
     "t": "The platform does not allow members of the team or moderators to view users' passwords in their original form, as they are processed and stored through the database service provider according to the protection mechanisms it adopts."
    },
    {
     "k": "h3",
     "t": "Second: Activity data within the platform"
    },
    {
     "k": "p",
     "t": "The platform may keep data related to the use of the various services, including:"
    },
    {
     "k": "ul",
     "items": [
      "The completion status of courses.",
      "Personal study timetables.",
      "Time recorded on the study board, when this service is used.",
      "Content the user publishes, including comments, experiences and suggestions.",
      "Messages sent through the contact and report pages."
     ]
    },
    {
     "k": "h3",
     "t": "Third: Notification data"
    },
    {
     "k": "p",
     "t": "If the user enables notifications, the platform keeps a technical identifier for the browser or device, which allows notifications to be sent to it."
    },
    {
     "k": "p",
     "t": "This identifier is deleted when notifications are switched off, according to the subscription management mechanism adopted on the platform."
    },
    {
     "k": "h3",
     "t": "Fourth: Data from use of the smart assistant"
    },
    {
     "k": "p",
     "t": "When the smart assistant is used, the question submitted by the user is sent to the AI model provider, for the purpose of processing the request and generating the appropriate answer."
    },
    {
     "k": "p",
     "t": "If the user rates an answer or reports it, the question and the answer related to it are sent to the relevant party without attaching the user's name or account data, according to the mechanism set out in the system."
    },
    {
     "k": "h3",
     "t": "Fifth: Logs and technical data"
    },
    {
     "k": "p",
     "t": "The platform keeps certain technical logs needed to follow up performance and handle errors, including:"
    },
    {
     "k": "ul",
     "items": [
      "Technical error messages.",
      "The page associated with the occurrence of the error.",
      "Counters that organise requests and limit their repetition."
     ]
    },
    {
     "k": "p",
     "t": "Under the current system design, these logs do not include the content of users' personal messages."
    }
   ]
  },
  {
   "h": "3. Use of personal data",
   "parts": [
    {
     "k": "p",
     "t": "The platform uses the data it collects for purposes related to operating its services, including:"
    },
    {
     "k": "ul",
     "items": [
      "Creating and managing user accounts.",
      "Determining the faculty, department and academic year suitable for displaying academic content.",
      "Providing the services and educational tools related to the user's account.",
      "Organising interaction within the student community.",
      "Managing notifications when they are enabled.",
      "Receiving and processing suggestions, reports and contact requests.",
      "Following up technical performance, detecting errors and improving the quality of services."
     ]
    },
    {
     "k": "p",
     "t": "The data may not be used outside the purposes related to operating the platform and managing its services except on a lawful basis that is disclosed to the user."
    }
   ]
  },
  {
   "h": "4. Access to data and permissions",
   "parts": [
    {
     "k": "p",
     "t": "The platform is committed to applying the principle of limiting permissions according to the nature of the role within the system, as follows:"
    },
    {
     "k": "h3",
     "t": "Data of the user visible to students:"
    },
    {
     "k": "p",
     "t": "The user's name and profile picture may appear to registered students in the places where the user participates, such as the study board, comments and published experiences."
    },
    {
     "k": "h3",
     "t": "Academic data:"
    },
    {
     "k": "p",
     "t": "Faculty, department, academic year and section data are used to customise content and services, and the competent moderators may view the data needed to carry out their organisational tasks."
    },
    {
     "k": "h3",
     "t": "Moderator permissions:"
    },
    {
     "k": "p",
     "t": "A moderator's access is limited to the files, requests and data related to the faculty they supervise, according to the permissions granted to them."
    },
    {
     "k": "h3",
     "t": "Super Admin permissions:"
    },
    {
     "k": "p",
     "t": "The Super Admin is concerned with viewing moderator permissions and the administrative change log, according to the approved permissions system."
    },
    {
     "k": "h3",
     "t": "Passwords:"
    },
    {
     "k": "p",
     "t": "Neither the platform team nor the moderators have the right to view users' passwords in their original form."
    },
    {
     "k": "p",
     "t": "The network address (IP) and browser type are recorded when an administrative account signs in, and are kept within the administrative change log for security and review purposes. Access to this log is limited to the Super Admin."
    }
   ]
  },
  {
   "h": "5. Parties and technical services used",
   "parts": [
    {
     "k": "p",
     "t": "The platform relies on a set of external technical services to operate its infrastructure and provide its services, including:"
    },
    {
     "k": "ul",
     "items": [
      "Supabase: to host the database and manage accounts.",
      "Backblaze: to store files.",
      "Cloudflare: to provide file access and notification services.",
      "GitHub Pages: to host the website.",
      "Google Fonts: to provide the fonts used in the site interface.",
      "The AI model provider: to process the questions sent to the smart assistant and generate the answers."
     ]
    },
    {
     "k": "p",
     "t": "Data sent to these services may be subject to the privacy policies and terms of use of their providers, within the limits of the services they provide."
    }
   ]
  },
  {
   "h": "6. Retention of data and backups",
   "parts": [
    {
     "k": "p",
     "t": "The platform keeps account data throughout the period in which the account exists, unless the user requests its deletion according to the procedures set out in this policy, or operating requirements or legal obligations require keeping some of the data."
    },
    {
     "k": "p",
     "t": "Encrypted weekly backups are taken and kept in a private repository."
    },
    {
     "k": "p",
     "t": "Accordingly, some deleted data may remain temporarily within earlier backups until the period of retention for it ends or it is replaced according to the approved backup mechanism."
    }
   ]
  },
  {
   "h": "7. Deleting the account and personal data",
   "parts": [
    {
     "k": "p",
     "t": "The user has the right to request the deletion of their account and personal data through one of the following two methods:"
    },
    {
     "k": "ul",
     "items": [
      "Sending a request through the Contact page within the platform.",
      "Sending the request from the email address registered on the account."
     ]
    },
    {
     "k": "p",
     "t": "After verifying the request, the platform deletes the account and the personal data associated with it according to the approved technical procedures."
    },
    {
     "k": "p",
     "t": "The user may also request the deletion of content they previously published within the platform, and this request is handled according to the nature of the content and the possibility of deleting it from the systems, logs and backups."
    }
   ]
  },
  {
   "h": "8. User rights",
   "parts": [
    {
     "k": "p",
     "t": "The user has the right, within the limits of technical capabilities and the approved procedures, to submit requests concerning their personal data, including:"
    },
    {
     "k": "ul",
     "items": [
      "Requesting a copy of their data.",
      "Requesting correction of inaccurate data.",
      "Requesting deletion of their personal data.",
      "Enquiring about how their data is collected and used."
     ]
    },
    {
     "k": "p",
     "t": "These requests are submitted through the contact channels specified in this policy."
    }
   ]
  },
  {
   "h": "9. Data protection and information security",
   "parts": [
    {
     "k": "p",
     "t": "The platform works to apply a set of technical and organisational measures to protect data, which, according to the current structure, include:"
    },
    {
     "k": "ul",
     "items": [
      "Using encrypted connections while transferring data.",
      "Applying access permissions at row level within the database (Row Level Security).",
      "Organising the permissions of users and moderators according to their roles.",
      "Recording administrative changes through the administrative activity log.",
      "Recording the network address (IP) and browser type when administrative accounts sign in, within the administrative change log."
     ]
    },
    {
     "k": "p",
     "t": "However, absolute protection of any electronic system against all technical risks cannot be guaranteed, and the platform works to follow up and develop protection procedures in a way that suits the nature of its services."
    }
   ]
  },
  {
   "h": "10. Updating the privacy policy",
   "parts": [
    {
     "k": "p",
     "t": "The platform reserves the right to review this policy and update it when needed, in line with technical or operational changes or work requirements."
    },
    {
     "k": "p",
     "t": "The date of the last update is indicated at the beginning of this page, and the platform works to clarify material changes to users through the appropriate channels."
    }
   ]
  },
  {
   "h": "11. Contact and enquiries",
   "parts": [
    {
     "k": "p",
     "t": "To enquire about the privacy policy or to submit a request concerning personal data, the user can contact the platform team through the Contact page."
    }
   ]
  }
 ],
 "foot": [
  "AZU Science",
  "An independent student platform serving students of the faculties of science at Al-Azhar University."
 ]
};

export const TERMS_AR: LegalDoc = {
 "title": "شروط وأحكام الاستخدام",
 "sub": "منصة AZU Science",
 "date": "تاريخ آخر تحديث: 11 ديسمبر 2026",
 "sections": [
  {
   "h": "1. التعريف بالمنصة ونطاق الخدمة",
   "parts": [
    {
     "k": "p",
     "t": "تُعد AZU Science مبادرة طلابية مستقلة موجهة لطلاب كليات العلوم بجامعة الأزهر، وتهدف إلى توفير خدمات ومحتويات وأدوات رقمية مساعدة في المجال الأكاديمي والطلابي."
    },
    {
     "k": "p",
     "t": "ولا تمثل المنصة الموقع الرسمي لجامعة الأزهر أو أي من كلياتها، كما أنها لا تصدر مستندات جامعية رسمية أو نتائج امتحانات أو إفادات أكاديمية معتمدة."
    },
    {
     "k": "p",
     "t": "ويُعد استخدام المنصة أو إنشاء حساب عليها موافقة من المستخدم على الالتزام بالأحكام والضوابط الواردة في هذه الوثيقة."
    }
   ]
  },
  {
   "h": "2. إنشاء الحساب واستخدامه",
   "parts": [
    {
     "k": "p",
     "t": "يلتزم المستخدم عند إنشاء حساب على المنصة بما يلي:"
    },
    {
     "k": "ul",
     "items": [
      "إنشاء حساب واحد خاص به وعدم إنشاء حسابات متعددة بالمخالفة لسياسات المنصة.",
      "تقديم بيانات صحيحة وحقيقية، بما يشمل الاسم والكلية والقسم والسنة الدراسية.",
      "تحديث بيانات الحساب عند حدوث أي تغيير يستلزم ذلك.",
      "المحافظة على سرية بيانات تسجيل الدخول وعدم مشاركتها مع الآخرين.",
      "عدم السماح لأي شخص آخر باستخدام الحساب أو الدخول من خلاله."
     ]
    },
    {
     "k": "p",
     "t": "ويتحمل المستخدم مسؤولية الأنشطة التي تتم من خلال حسابه، مع مراعاة ما قد يثبت من استخدام غير مصرح به أو خلل أمني خارج عن إرادته."
    }
   ]
  },
  {
   "h": "3. الاستخدامات المسموح بها",
   "parts": [
    {
     "k": "p",
     "t": "تتيح المنصة للمستخدمين الاستفادة من خدماتها في الأغراض التعليمية والطلابية المشروعة، ومن ذلك:"
    },
    {
     "k": "ul",
     "items": [
      "الوصول إلى المحتوى الأكاديمي والملفات الدراسية المتاحة.",
      "تنزيل الملفات المتعلقة بالمقررات الدراسية للاستخدام التعليمي.",
      "الاستفادة من الأدوات والخدمات المساعدة على تنظيم الدراسة.",
      "استخدام المساعد الذكي في الاستفسارات التعليمية.",
      "المشاركة في المجتمع الطلابي من خلال التعليقات والتجارب والمقترحات.",
      "التواصل مع فريق المنصة وتقديم البلاغات والاستفسارات."
     ]
    },
    {
     "k": "p",
     "t": "ويجب أن تتم جميع أشكال الاستخدام بما يحفظ حقوق الآخرين ويحترم القوانين والضوابط المنظمة."
    }
   ]
  },
  {
   "h": "4. الاستخدامات المحظورة",
   "parts": [
    {
     "k": "p",
     "t": "يُحظر على المستخدم القيام بأي من الأفعال التالية:"
    },
    {
     "k": "ul",
     "items": [
      "الإساءة إلى المستخدمين الآخرين أو التشهير بهم أو مضايقتهم.",
      "نشر محتوى مسيء أو مخالف للقوانين والآداب العامة.",
      "رفع أو مشاركة ملفات أو مواد لا يملك المستخدم الحق في نشرها أو توزيعها.",
      "محاولة الوصول غير المصرح به إلى حسابات المستخدمين الآخرين أو بياناتهم.",
      "استغلال ثغرات المنصة أو محاولة تجاوز أنظمة الحماية والصلاحيات.",
      "استخدام البرامج أو الوسائل الآلية بطريقة تؤدي إلى الضغط غير المبرر على خدمات المنصة أو التأثير في أدائها.",
      "إساءة استخدام أدوات المنصة أو خدماتها بما يتعارض مع أهدافها التعليمية."
     ]
    },
    {
     "k": "p",
     "t": "ويحق لإدارة المنصة اتخاذ الإجراءات المناسبة عند ثبوت وقوع أي مخالفة لهذه الضوابط."
    }
   ]
  },
  {
   "h": "5. الملكية الفكرية وحقوق المحتوى",
   "parts": [
    {
     "k": "p",
     "t": "تحترم منصة AZU Science حقوق الملكية الفكرية لأصحاب المحتوى والمواد المنشورة، وتوضح في هذا الشأن ما يلي:"
    },
    {
     "k": "h3",
     "t": "أولًا: الملفات والمحتويات الأكاديمية"
    },
    {
     "k": "p",
     "t": "لا تدّعي المنصة ملكية الملفات الدراسية أو المواد الأكاديمية التي تعود حقوقها إلى أصحابها أو الجهات الأكاديمية التي أصدرتها."
    },
    {
     "k": "p",
     "t": "ويقتصر دور المنصة على إتاحة هذه المواد للطلاب في إطار الأغراض التعليمية، دون الإخلال بحقوق أصحابها."
    },
    {
     "k": "h3",
     "t": "ثانيًا: المحتوى الذي ينشئه المستخدم"
    },
    {
     "k": "p",
     "t": "تظل حقوق المحتوى الذي ينشئه المستخدم وينشره على المنصة محفوظة له، مع منحه المنصة الإذن اللازم لعرض هذا المحتوى وإتاحته للمستخدمين ضمن خدماتها."
    },
    {
     "k": "p",
     "t": "ولا يعني نشر المحتوى انتقال ملكيته إلى المنصة."
    }
   ]
  },
  {
   "h": "6. الإشراف وإدارة المحتوى",
   "parts": [
    {
     "k": "p",
     "t": "تخضع المشاركات والملفات والمحتويات المنشورة داخل المنصة لإشراف إداري وفق نظام الصلاحيات المعتمد."
    },
    {
     "k": "p",
     "t": "ويجوز للمشرفين المختصين مراجعة المحتوى واتخاذ الإجراءات المناسبة تجاه المواد المخالفة، بما في ذلك:"
    },
    {
     "k": "ul",
     "items": [
      "إزالة المحتوى المخالف.",
      "التعامل مع البلاغات المتعلقة بالمحتوى المنشور.",
      "اتخاذ الإجراءات الإدارية المناسبة تجاه الحسابات المخالفة.",
      "إيقاف الحساب عند ثبوت مخالفته لشروط الاستخدام."
     ]
    },
    {
     "k": "p",
     "t": "وتُمارس هذه الصلاحيات في حدود الاختصاصات الممنوحة لكل دور إداري داخل المنصة."
    }
   ]
  },
  {
   "h": "7. دقة المعلومات وإخلاء المسؤولية",
   "parts": [
    {
     "k": "p",
     "t": "تقدم المنصة محتوى أكاديميًا وأدوات مساعدة تهدف إلى تسهيل العملية التعليمية وتنظيمها، ومع ذلك يجب مراعاة ما يلي:"
    },
    {
     "k": "ul",
     "items": [
      "بيانات اللوائح الدراسية والمقررات والمحتوى الأكاديمي ذات طبيعة استرشادية.",
      "الملفات والمواد المتاحة لا تُعد بديلًا عن المصادر الرسمية المعتمدة.",
      "المرجع النهائي فيما يتعلق باللوائح والقرارات الأكاديمية هو إدارة الكلية والجهات الجامعية المختصة.",
      "الأدوات الحسابية والتعليمية، بما فيها حاسبة التقدير والقاموس العلمي، هي أدوات مساعدة ولا تُعد بديلًا عن النتائج أو التقييمات الرسمية.",
      "لا تتحمل المنصة مسؤولية اعتبار المعلومات الاسترشادية أو الأدوات المساعدة مستندات أو نتائج أكاديمية معتمدة."
     ]
    }
   ]
  },
  {
   "h": "8. توافر الخدمات والتحديثات",
   "parts": [
    {
     "k": "p",
     "t": "تعمل المنصة على توفير خدماتها وتحسينها بصورة مستمرة، وقد تطرأ بعض التعديلات أو التحديثات على الخدمات والمحتويات أو آليات تشغيلها."
    },
    {
     "k": "p",
     "t": "ولا يعني ذلك ضمان استمرار توافر جميع الخدمات دون انقطاع، إذ قد تتأثر بعض الوظائف بأعمال الصيانة أو التحديثات أو الظروف التقنية الخارجة عن نطاق تشغيل المنصة."
    }
   ]
  },
  {
   "h": "9. تعديل شروط الاستخدام",
   "parts": [
    {
     "k": "p",
     "t": "تحتفظ إدارة AZU Science بحق مراجعة هذه الشروط وتعديلها عند الحاجة، بما يتناسب مع تطور خدمات المنصة أو طبيعة استخدامها."
    },
    {
     "k": "p",
     "t": "وتُنشر النسخة المحدثة من الشروط على الصفحة المخصصة لذلك، مع توضيح تاريخ آخر تحديث والتغييرات الجوهرية التي تطرأ عليها."
    },
    {
     "k": "p",
     "t": "ويُعد استمرار استخدام المنصة بعد سريان التعديلات موافقة على الشروط المحدثة، في حدود ما تسمح به القوانين المعمول بها."
    }
   ]
  },
  {
   "h": "10. التواصل وتقديم الاعتراضات",
   "parts": [
    {
     "k": "p",
     "t": "يمكن للمستخدمين تقديم الاستفسارات أو الاعتراضات أو البلاغات المتعلقة بتطبيق هذه الشروط من خلال صفحة «تواصل معنا» داخل المنصة."
    },
    {
     "k": "p",
     "t": "وتعمل إدارة المنصة على مراجعة الطلبات والتعامل معها وفق طبيعتها والإجراءات التنظيمية المعتمدة."
    }
   ]
  }
 ],
 "foot": [
  "AZU Science",
  "منصة طلابية مستقلة لخدمة طلاب كليات العلوم بجامعة الأزهر."
 ]
};

export const TERMS_EN: LegalDoc = {
 "title": "Terms and Conditions of Use",
 "sub": "AZU Science Platform",
 "date": "Last updated: 11 December 2026",
 "sections": [
  {
   "h": "1. Definition of the platform and scope of service",
   "parts": [
    {
     "k": "p",
     "t": "AZU Science is an independent student initiative directed at students of the faculties of science at Al-Azhar University, aiming to provide digital services, content and tools that assist in the academic and student field."
    },
    {
     "k": "p",
     "t": "The platform does not represent the official website of Al-Azhar University or any of its faculties, and it does not issue official university documents, exam results or certified academic statements."
    },
    {
     "k": "p",
     "t": "Using the platform or creating an account on it is considered the user's agreement to comply with the provisions and controls set out in this document."
    }
   ]
  },
  {
   "h": "2. Creating and using the account",
   "parts": [
    {
     "k": "p",
     "t": "When creating an account on the platform, the user undertakes the following:"
    },
    {
     "k": "ul",
     "items": [
      "Creating one account of their own and not creating multiple accounts in violation of the platform's policies.",
      "Providing correct and real data, including the name, faculty, department and academic year.",
      "Updating the account data when any change requires it.",
      "Keeping login data confidential and not sharing it with others.",
      "Not allowing any other person to use the account or to sign in through it."
     ]
    },
    {
     "k": "p",
     "t": "The user bears responsibility for the activities carried out through their account, taking into account any unauthorised use or security defect that is proven to be beyond their control."
    }
   ]
  },
  {
   "h": "3. Permitted uses",
   "parts": [
    {
     "k": "p",
     "t": "The platform allows users to benefit from its services for legitimate educational and student purposes, including:"
    },
    {
     "k": "ul",
     "items": [
      "Accessing the available academic content and study files.",
      "Downloading files related to courses for educational use.",
      "Benefiting from the tools and services that help organise study.",
      "Using the smart assistant for educational enquiries.",
      "Participating in the student community through comments, experiences and suggestions.",
      "Communicating with the platform team and submitting reports and enquiries."
     ]
    },
    {
     "k": "p",
     "t": "All forms of use must be carried out in a way that preserves the rights of others and respects the laws and controls in force."
    }
   ]
  },
  {
   "h": "4. Prohibited uses",
   "parts": [
    {
     "k": "p",
     "t": "The user is prohibited from carrying out any of the following acts:"
    },
    {
     "k": "ul",
     "items": [
      "Insulting other users, defaming them or harassing them.",
      "Publishing offensive content or content that violates the laws and public morals.",
      "Uploading or sharing files or material that the user does not have the right to publish or distribute.",
      "Attempting unauthorised access to the accounts or data of other users.",
      "Exploiting the platform's vulnerabilities or attempting to bypass the protection and permission systems.",
      "Using programs or automated means in a way that leads to unjustified pressure on the platform's services or affects their performance.",
      "Misusing the platform's tools or services in a way that conflicts with their educational objectives."
     ]
    },
    {
     "k": "p",
     "t": "The platform administration has the right to take the appropriate measures when any violation of these controls is established."
    }
   ]
  },
  {
   "h": "5. Intellectual property and content rights",
   "parts": [
    {
     "k": "p",
     "t": "The AZU Science platform respects the intellectual property rights of the owners of content and published material, and clarifies the following in this regard:"
    },
    {
     "k": "h3",
     "t": "First: Academic files and content"
    },
    {
     "k": "p",
     "t": "The platform does not claim ownership of the study files or academic material whose rights belong to their owners or to the academic bodies that issued them."
    },
    {
     "k": "p",
     "t": "The platform's role is limited to making this material available to students within the framework of educational purposes, without prejudice to the rights of its owners."
    },
    {
     "k": "h3",
     "t": "Second: Content created by the user"
    },
    {
     "k": "p",
     "t": "The rights to the content that the user creates and publishes on the platform remain reserved to them, while the user grants the platform the necessary permission to display this content and make it available to users within its services."
    },
    {
     "k": "p",
     "t": "Publishing content does not mean that its ownership transfers to the platform."
    }
   ]
  },
  {
   "h": "6. Moderation and content management",
   "parts": [
    {
     "k": "p",
     "t": "The posts, files and content published within the platform are subject to administrative moderation according to the approved permissions system."
    },
    {
     "k": "p",
     "t": "The competent moderators may review content and take the appropriate measures towards violating material, including:"
    },
    {
     "k": "ul",
     "items": [
      "Removing the violating content.",
      "Handling reports concerning the published content.",
      "Taking the appropriate administrative measures towards violating accounts.",
      "Suspending the account when its violation of the terms of use is established."
     ]
    },
    {
     "k": "p",
     "t": "These powers are exercised within the limits of the competences granted to each administrative role within the platform."
    }
   ]
  },
  {
   "h": "7. Accuracy of information and disclaimer",
   "parts": [
    {
     "k": "p",
     "t": "The platform provides academic content and assisting tools aimed at facilitating and organising the educational process, and nevertheless the following must be taken into account:"
    },
    {
     "k": "ul",
     "items": [
      "The data of study bylaws, courses and academic content is of a guidance nature.",
      "The available files and material are not considered a substitute for the approved official sources.",
      "The final reference regarding bylaws and academic decisions is the faculty administration and the competent university bodies.",
      "The calculation and educational tools, including the grade calculator and the scientific dictionary, are assisting tools and are not considered a substitute for official results or assessments.",
      "The platform does not bear responsibility for treating guidance information or assisting tools as certified academic documents or results."
     ]
    }
   ]
  },
  {
   "h": "8. Availability of services and updates",
   "parts": [
    {
     "k": "p",
     "t": "The platform works to provide its services and improve them continuously, and some modifications or updates may occur to the services, content or operating mechanisms."
    },
    {
     "k": "p",
     "t": "This does not mean guaranteeing the continued availability of all services without interruption, as some functions may be affected by maintenance work, updates or technical conditions beyond the scope of the platform's operation."
    }
   ]
  },
  {
   "h": "9. Amending the terms of use",
   "parts": [
    {
     "k": "p",
     "t": "The AZU Science administration reserves the right to review these terms and amend them when needed, in a way that suits the development of the platform's services or the nature of their use."
    },
    {
     "k": "p",
     "t": "The updated version of the terms is published on the page designated for that, with a clarification of the date of the last update and the material changes that occur to them."
    },
    {
     "k": "p",
     "t": "Continuing to use the platform after the amendments take effect is considered agreement to the updated terms, within the limits permitted by the laws in force."
    }
   ]
  },
  {
   "h": "10. Contact and submitting objections",
   "parts": [
    {
     "k": "p",
     "t": "Users can submit enquiries, objections or reports concerning the application of these terms through the Contact page within the platform."
    },
    {
     "k": "p",
     "t": "The platform administration works to review the requests and deal with them according to their nature and the approved organisational procedures."
    }
   ]
  }
 ],
 "foot": [
  "AZU Science",
  "An independent student platform serving students of the faculties of science at Al-Azhar University."
 ]
};

