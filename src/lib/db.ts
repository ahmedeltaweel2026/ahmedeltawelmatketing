import fs from "fs";
import os from "os";
import path from "path";
import { cookies } from "next/headers";
import { hashPassword } from "@/lib/password";
import type {
  DatabaseSchema,
  User,
  PlanTier,
  BillingDuration,
} from "@/types/platform";

const IS_SERVERLESS = Boolean(
  process.env.VERCEL ||
    process.env.NETLIFY ||
    process.env.AWS_LAMBDA_FUNCTION_NAME
);
const DATA_DIR = IS_SERVERLESS
  ? path.join(os.tmpdir(), "nexus-marketing-data")
  : path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "db.json");
export const SESSION_COOKIE = "nexus_session_token";

function seedAdminUsers(): User[] {
  const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || "";
  if (!email || !password) return [];
  return [
    {
      id: "usr_admin_1",
      name: "مدير المنصة (Super Admin)",
      email,
      password: hashPassword(password),
      role: "admin",
      businessName: "إدارة ماركت فلو للتسويق الرقمي",
      phone: "",
      plan: "Company",
      expiresAt: "2027-12-31",
      points: 400000,
      maxBots: 10,
      maxChannels: 25,
      maxSensors: 50,
      geminiApiKey: "",
      openaiApiKey: "",
      createdAt: new Date().toISOString(),
    },
  ];
}

function createSeedDatabase(): DatabaseSchema {
  return {
    settings: {
      brandNameAr: "ماركت فلو",
      brandNameEn: "MarketFlow",
      taglineAr: "المنصة العربية الأذكى للبوتات وحملات الواتساب وأتمتة السوشيال ميديا",
      taglineEn: "The Smartest AI Bots, WhatsApp Cloud & Social Automation Platform",
      heroTitleAr: "أفضل حلول التسويق والأتمتة الذكية لتنمية مبيعاتك 24/7",
      heroTitleEn: "The Smartest AI Marketing & Bots to Scale Sales 24/7",
      heroSubtitleAr:
        "اربط واتساب الرسمي وفيسبوك وإنستجرام وتيليجرام ببوت ذكاء اصطناعي واحد يفهم ملفات شركتك، يرد على التعليقات والرسائل الخاصة لحظياً، ويطلق حملات جماعية بتتبع دقيق للنقرات.",
      heroSubtitleEn:
        "Connect official WhatsApp Cloud API, Facebook, Instagram, and Telegram to a single RAG-powered AI Global Bot that replies to comments, sends instant DMs, and runs high-CTR broadcasts.",
      footerTextAr: "جميع الحقوق محفوظة © 2026",
      footerTextEn: "All Rights Reserved © 2026",
      salesWhatsapp: "201013828689",
      supportWhatsapp: "201013828689",
      contactPhone: "+20 101 382 8689",
      contactEmail: "support@marketflow.app",
      youtubeUrl: "https://youtube.com",
      facebookUrl: "https://facebook.com",
      instagramUrl: "https://instagram.com",
      telegramUrl: "https://t.me",
      sectionsVisibility: {
        features: true,
        academy: true,
        pricing: true,
        faq: true,
      },
      enabledModules: {
        bots: true,
        whatsapp: true,
        social: true,
        inbox: true,
      },
      featureCards: [
        {
          id: "feat_1",
          iconKey: "bot",
          titleAr: "بوتات الذكاء الاصطناعي + RAG",
          titleEn: "AI Global Bots & RAG",
          descAr:
            "ارفع ملفات الأسعار والـ FAQ ودع محرك Gemini أو OpenAI يرد بدقة، مع محاكي اختبار مباشر ومصمم مسارات تفاعلي.",
          descEn:
            "Upload FAQs & catalogs so Gemini/OpenAI answers accurately, complete with live simulator and visual flow builder.",
        },
        {
          id: "feat_2",
          iconKey: "whatsapp",
          titleAr: "منظومة واتساب (QR + Meta Cloud)",
          titleEn: "WhatsApp Suite (QR + Cloud API)",
          descAr:
            "اربط رقمك بمسح QR خلال 10 ثوانٍ أو عبر Meta Cloud API الرسمي، مع قوالب تفاعلية وحملات آمنة وفاحص أرقام حقيقي.",
          descEn:
            "Pair via instant QR scan or official Meta Cloud API with interactive templates, safe broadcasts, and live number checks.",
        },
        {
          id: "feat_3",
          iconKey: "radar",
          titleAr: "مستشعر التعليقات والرد الخاص",
          titleEn: "Comment Sensors & Auto-DM",
          descAr:
            "راقب تعليقات منشورات وإعلانات فيسبوك وإنستجرام بالكلمات المفتاحية، أرسل رداً عاماً متنوعاً ورسالة خاصة فورية واحفظ العميل.",
          descEn:
            "Track FB & IG post comments by keyword, post varied public replies, trigger instant personalized DMs, and save leads.",
        },
        {
          id: "feat_4",
          iconKey: "inbox",
          titleAr: "الناشر الذكي وصندوق الوارد الموحد",
          titleEn: "AI Poster & Unified Inbox",
          descAr:
            "ولّد منشورات بيعية وهاشتاجات بالذكاء الاصطناعي وجدولها لجميع منصاتك، وتابع كل محادثات العملاء مع إمكانية التدخل البشري.",
          descEn:
            "Generate persuasive posts with AI, schedule across platforms, and manage all customer chats with 1-click human takeover.",
        },
      ],
      academyCourses: [
        {
          id: "crs_1",
          titleAr: "إعداد البوت الذكي ورفع ملفات قاعدة المعرفة (RAG)",
          titleEn: "Setting up AI Bots & RAG Knowledge Base",
          duration: "04:30",
          badgeAr: "ذكاء اصطناعي",
          badgeEn: "AI & RAG",
          videoUrl: "https://youtube.com",
        },
        {
          id: "crs_2",
          titleAr: "ربط واتساب بمسح QR أو Meta Cloud API وإطلاق أول حملة",
          titleEn: "Connecting WhatsApp QR / Cloud API & First Broadcast",
          duration: "06:15",
          badgeAr: "واتساب",
          badgeEn: "WhatsApp",
          videoUrl: "https://youtube.com",
        },
        {
          id: "crs_3",
          titleAr: "تحويل تعليقات فيسبوك وإنستجرام إلى مبيعات بمستشعر التعليقات",
          titleEn: "Converting FB & IG Comments into Sales with Sensors",
          duration: "03:45",
          badgeAr: "مستشعر التعليقات",
          badgeEn: "Comment Sensor",
          videoUrl: "https://youtube.com",
        },
        {
          id: "crs_4",
          titleAr: "جدولة محتوى شهر كامل في 5 دقائق بالناشر الذكي",
          titleEn: "Scheduling a Full Month of Content in 5 Mins with AI Poster",
          duration: "05:10",
          badgeAr: "نشر تلقائي",
          badgeEn: "Auto Poster",
          videoUrl: "https://youtube.com",
        },
      ],
      faqItems: [
        {
          id: "faq_1",
          qAr: "ما هو الـ Global Bot وكيف يعمل عبر أكثر من منصة؟",
          qEn: "What is a Global Bot and how does it work across platforms?",
          aAr: "البوت الموحد يتيح لك ربط صفحة فيسبوك + رقم واتساب + بوت تيليجرام + حساب إنستجرام بنفس قاعدة المعرفة ونفس مسارات المحادثة، بحيث يجيب الذكاء الاصطناعي على عملائك 24/7.",
          aEn: "A Global Bot connects your Facebook Page, WhatsApp number, Telegram Bot, and Instagram account to one unified RAG Knowledge Base answering leads 24/7.",
        },
        {
          id: "faq_2",
          qAr: "كيف يتم الاشتراك وتفعيل العضوية بالكوبون؟",
          qEn: "How do subscriptions and coupon activations work?",
          aAr: "اختر الباقة والمدة والعملة المناسبة من جدول الأسعار واضغط (اشترك عبر واتساب)، سيقوم فريق المبيعات بإصدار كود التفعيل لتسجل به حسابك فوراً أو تشحنه من داخل لوحة التحكم.",
          aEn: "Pick your tier, duration, and currency below and click Subscribe via WhatsApp. You will receive an instant Coupon Code to register or upgrade inside your dashboard.",
        },
        {
          id: "faq_3",
          qAr: "ما معنى نقاط الحملات والجماهير (Points)؟",
          qEn: "What are Campaign Points?",
          aAr: "كل باقة تمنحك رصيداً من النقاط (يبدأ من 20 ألف حتى 400 ألف نقطة) يُستخدم في إطلاق الحملات التسويقية واستهداف العملاء، وتترحل النقاط المتبقية عند التجديد قبل انتهاء الصلاحية.",
          aEn: "Every plan includes a points balance (20K to 400K) used for broadcasts and targeting. Unused points roll over when renewed before expiry.",
        },
      ],
      currencyRates: {
        USD: 1,
        EGP: 49.25,
        SAR: 3.75,
        AED: 3.67,
        EUR: 0.92,
      },
      plans: {
        Lite: {
          "3m": 42,
          "6m": 65,
          "1y": 100,
          points: { "3m": 20000, "6m": 40000, "1y": 80000 },
          maxBots: 1,
          maxChannels: 2,
          maxSensors: 2,
          maxCampaignsPerMonth: 20,
          featuresAr: [
            "1 جلوبال بوت ذكي (واتساب + ماسنجر + تيليجرام)",
            "محرك ذكاء اصطناعي + قاعدة معرفة RAG",
            "مستشعر تعليقات فيسبوك وإنستجرام (2 مستشعر)",
            "جدولة منشورات السوشيال ميديا بالذكاء الاصطناعي",
            "صندوق وارد موحد للمحادثات",
          ],
          featuresEn: [
            "1 Smart Global Bot (WA + Messenger + Telegram)",
            "AI Engine + RAG Knowledge Base",
            "Facebook & Instagram Comment Sensors (2)",
            "AI Social Media Post Scheduler",
            "Unified Multi-Channel Live Inbox",
          ],
        },
        Basic: {
          "3m": 84,
          "6m": 130,
          "1y": 200,
          points: { "3m": 40000, "6m": 80000, "1y": 160000 },
          maxBots: 3,
          maxChannels: 5,
          maxSensors: 6,
          maxCampaignsPerMonth: 60,
          popular: true,
          featuresAr: [
            "3 جلوبال بوت ذكي بوضع Hybrid و Full AI",
            "ربط WhatsApp Meta Cloud API الرسمي + القوالب",
            "حملات واتساب جماعية مع تتبع النقرات CTR",
            "6 مستشعرات تعليقات ورد خاص تلقائي وحفظ العملاء",
            "بناء مسارات محادثة تفاعلية (Flow Builder)",
          ],
          featuresEn: [
            "3 Smart Global Bots (Hybrid & Full AI Modes)",
            "Official WhatsApp Meta Cloud API + Templates",
            "Mass WhatsApp Broadcasts with CTR Tracking",
            "6 Comment Sensors + Auto DM & Lead Capture",
            "Interactive ChatFlow Builder",
          ],
        },
        Personal: {
          "3m": 96,
          "6m": 150,
          "1y": 265,
          points: { "3m": 60000, "6m": 120000, "1y": 240000 },
          maxBots: 5,
          maxChannels: 10,
          maxSensors: 15,
          maxCampaignsPerMonth: 150,
          featuresAr: [
            "5 جلوبال بوت ذكي لجميع المنصات",
            "10 قنوات واتساب وسوشيال متزامنة",
            "15 مستشعر تعليقات ورسائل خاصة بالذكاء الاصطناعي",
            "توليد محتوى وحملات تسويقية غير محدودة",
            "تحليلات متقدمة وتصدير العملاء المحتملين CSV",
          ],
          featuresEn: [
            "5 Smart Global Bots across all channels",
            "10 Concurrent WhatsApp & Social Channels",
            "15 Comment Sensors & Automated DMs",
            "Unlimited AI Copywriting & Campaign Flows",
            "Advanced Analytics & CSV Lead Export",
          ],
        },
        Company: {
          "3m": 195,
          "6m": 295,
          "1y": 535,
          points: { "3m": 100000, "6m": 200000, "1y": 400000 },
          maxBots: 10,
          maxChannels: 25,
          maxSensors: 50,
          maxCampaignsPerMonth: 500,
          featuresAr: [
            "10 جلوبال بوت ذكي للشركات والوكالات التسويقية",
            "25 قناة متصلة مع إدارة فريق خدمة العملاء",
            "50 مستشعر تعليقات وتفاعل لحظي",
            "ربط مفتاح Gemini / OpenAI الخاص بدون حدود",
            "أولوية القصوى في الإرسال والدعم الفني المخصص",
          ],
          featuresEn: [
            "10 Smart Global Bots for Agencies & Enterprises",
            "25 Connected Channels & Team Handover",
            "50 Comment Sensors & Real-time Triggers",
            "Custom Gemini / OpenAI API Keys Unlimited",
            "Priority Throughput & Dedicated Support",
          ],
        },
      },
    },
    users: seedAdminUsers(),
    sessions: {},
    coupons: [
      {
        id: "cpn_1",
        code: "NEXUS-BASIC-6M",
        plan: "Basic",
        duration: "6m",
        bonusPoints: 80000,
        maxUses: 25,
        usedCount: 2,
        active: true,
        note: "كوبون باقة Basic لمدة 6 شهور",
        createdAt: "2026-12-15T10:00:00Z",
      },
      {
        id: "cpn_2",
        code: "NEXUS-COMPANY-1Y",
        plan: "Company",
        duration: "1y",
        bonusPoints: 400000,
        maxUses: 10,
        usedCount: 0,
        active: true,
        note: "كوبون الشركات السنوي الشامل",
        createdAt: "2026-12-18T10:00:00Z",
      },
      {
        id: "cpn_3",
        code: "VIP-POINTS-50K",
        plan: "Personal",
        duration: "3m",
        bonusPoints: 50000,
        maxUses: 50,
        usedCount: 5,
        active: true,
        note: "كوبون ترقية وشحن نقاط إضافية",
        createdAt: "2026-12-20T10:00:00Z",
      },
    ],
    bots: [
      {
        id: "bot_realestate_1",
        userId: "usr_admin_1",
        name: "بوت المبيعات العقارية الذكي (Global Bot)",
        description: "يرد على استفسارات الوحدات السكنية، الأسعار، أنظمة التقسيط، ويحجز مواعيد المعاينة عبر واتساب وماسنجر وتيليجرام.",
        platforms: ["whatsapp", "facebook", "telegram"],
        status: "active",
        operationMode: "hybrid",
        aiProvider: "gemini",
        aiModel: "gemini-3.5-flash-lite",
        persona: "sales",
        systemPrompt:
          "أنت مستشار عقاري محترف وودود في شركة الراية العقارية. أجب باللغة العربية بأسلوب مقنع ومختصر، واستخدم المعلومات الموجودة في قاعدة المعرفة فقط. شجع العميل دائماً على ترك رقم هاتفه لحجز معاينة مجانية.",
        temperature: 0.3,
        fallbackMessage: "سأقوم بتحويلك الآن إلى أحد مستشاري المبيعات لخدمتك بشكل أدق، لحظات من فضلك.",
        subscribersCount: 1840,
        messagesHandled: 14320,
        createdAt: "2026-12-05T09:00:00Z",
        knowledgeItems: [
          {
            id: "kb_1",
            title: "أسعار ومساحات كمبوند التجمع الخامس",
            type: "catalog",
            content:
              "تبدأ مساحات الشقق في كمبوند نيو كايرو جاردنز من 125 متر (غرفتين) بسعر 3,800,000 ج.م، و165 متر (3 غرف) بسعر 4,950,000 ج.م. مقدم الحجز 10% فقط وتقسيط حتى 8 سنوات بدون فوائد. الاستلام خلال سنتين نصف تشطيب أو تشطيب كامل.",
            tags: ["أسعار", "التجمع", "شقق", "تقسيط"],
            updatedAt: "2026-12-20T10:00:00Z",
          },
          {
            id: "kb_2",
            title: "وحدات العاصمة الإدارية والمكاتب الإدارية",
            type: "faq",
            content:
              "المكاتب الإدارية في الحي المالي بالعاصمة الإدارية تبدأ من 55 متر كاملة التشطيب بالتكييفات بسعر يبدأ من 2,900,000 ج.م، بمقدم 10% وأقساط حتى 7 سنوات، وعائد إيجاري إلزامي من السنة الأولى.",
            tags: ["العاصمة", "مكاتب", "إداري", "استثمار"],
            updatedAt: "2026-12-20T11:00:00Z",
          },
          {
            id: "kb_3",
            title: "مواعيد العمل وحجز المعاينات",
            type: "faq",
            content:
              "مواعيد العمل يومياً من الساعة 10 صباحاً حتى 9 مساءً طوال أيام الأسبوع. المعاينات للموقع مجانية تماماً بسيارات الشركة من مقرنا في مدينة نصر أو التجمع الخامس.",
            tags: ["مواعيد", "معاينة", "عنوان"],
            updatedAt: "2026-12-21T09:00:00Z",
          },
        ],
        flows: [
          {
            id: "flw_1",
            name: "مسار الترحيب وتحديد نوع الوحدة",
            triggerType: "welcome",
            keywords: ["ابدأ", "تفاصيل", "سلام", "مرحبا"],
            active: true,
            executionsCount: 960,
            steps: [
              {
                id: "stp_1",
                type: "buttons",
                content: "أهلاً بك في الراية العقارية! أي نوع من الوحدات تبحث عنه اليوم؟",
                options: ["شقق سكنية بالتجمع", "مكاتب بالعاصمة الإدارية", "التحدث مع مستشار عقاري"],
              },
              {
                id: "stp_2",
                type: "collect_lead",
                content: "ممتاز! اترك رقم الواتساب والاسم الكامل لنرسل لك البروشور والأسعار المحدثة فوراً.",
              },
              {
                id: "stp_3",
                type: "ai_handover",
                content: "تحويل تلقائي إلى محرك الذكاء الاصطناعي للإجابة على أي سؤال تفصيلي من قاعدة المعرفة.",
              },
            ],
          },
          {
            id: "flw_2",
            name: "مسار الاستفسار السريع عن الأسعار",
            triggerType: "keyword",
            keywords: ["سعر", "بكام", "اسعار", "تقسيط", "مقدم"],
            active: true,
            executionsCount: 1420,
            steps: [
              {
                id: "stp_21",
                type: "message",
                content: "تبدأ الأسعار لدينا من 2.9 مليون للمكاتب الإدارية و3.8 مليون للشقق السكنية بمقدم 10% وتقسيط حتى 8 سنوات.",
              },
              {
                id: "stp_22",
                type: "ai_handover",
                content: "تفعيل الرد الذكي لحساب القسط الشهري المناسب لميزانية العميل.",
              },
            ],
          },
        ],
      },
      {
        id: "bot_ecommerce_2",
        userId: "usr_admin_1",
        name: "بوت متجر الإلكترونيات وخدمة العملاء",
        description: "تتبع الطلبات، الرد على أسعار الساعات الذكية والسماعات، وتأكيد طلبات الدفع عند الاستلام.",
        platforms: ["whatsapp", "instagram", "facebook"],
        status: "active",
        operationMode: "full_ai",
        aiProvider: "gemini",
        aiModel: "gemini-3.5-flash-lite",
        persona: "friendly",
        systemPrompt:
          "أنت مساعد مبيعات ذكي وودود لمتجر تك زون للإلكترونيات. ساعد العملاء في معرفة مواصفات المنتجات وسياسة الشحن والاستبدال.",
        temperature: 0.4,
        fallbackMessage: "سيقوم موظف خدمة العملاء بالرد عليك خلال دقائق.",
        subscribersCount: 3120,
        messagesHandled: 27400,
        createdAt: "2026-12-08T14:00:00Z",
        knowledgeItems: [
          {
            id: "kb_201",
            title: "سياسة الشحن والاسترجاع",
            type: "faq",
            content:
              "الشحن خلال 24 ساعة داخل القاهرة والجيزة بتكلفة 50 ج.م، و48 ساعة لجميع المحافظات بتكلفة 75 ج.م. الشحن مجاني للطلبات فوق 1500 ج.م. ضمان استبدال واسترجاع لمدة 14 يوماً.",
            tags: ["شحن", "توصيل", "ضمان", "استرجاع"],
            updatedAt: "2026-12-19T12:00:00Z",
          },
        ],
        flows: [],
      },
    ],
    whatsappChannels: [
      {
        id: "wa_ch_1",
        userId: "usr_admin_1",
        name: "قناة المبيعات الرئيسية — WhatsApp Cloud API",
        phoneNumber: "+20 101 382 8689",
        phoneNumberId: "109283746510293",
        wabaId: "998172635481920",
        accessToken: "EAAGm0PX4ZCpsBA...sandbox_token",
        verifyToken: "nexus_webhook_verify_2027",
        mode: "sandbox",
        status: "connected",
        linkedBotId: "bot_realestate_1",
        qualityRating: "GREEN",
        dailyLimit: "10,000 محادثة / يوم",
        messagesSent: 18450,
      },
      {
        id: "wa_ch_2",
        userId: "usr_admin_1",
        name: "قناة دعم المتجر وتأكيد الطلبات",
        phoneNumber: "+966 55 821 4490",
        phoneNumberId: "220194837261540",
        wabaId: "881726354019283",
        accessToken: "EAAGm0PX4ZCpsBA...sandbox_token_2",
        verifyToken: "nexus_store_verify_2027",
        mode: "sandbox",
        status: "connected",
        linkedBotId: "bot_ecommerce_2",
        qualityRating: "GREEN",
        dailyLimit: "100,000 محادثة / يوم",
        messagesSent: 42190,
      },
    ],
    whatsappTemplates: [
      {
        id: "tpl_1",
        userId: "usr_admin_1",
        name: "real_estate_vip_offer_ar",
        category: "MARKETING",
        language: "ar",
        headerText: "عرض حصري لفترة محدودة في التجمع الخامس",
        bodyText:
          "أهلاً {{1}} 👋\nامتلك وحدتك الآن في نيو كايرو جاردنز بمقدم 10% فقط وتقسيط حتى 8 سنوات بدون فوائد!\nاضغط على الزر بالأسفل لتحميل الكتالوج وحجز معاينتك المجانية.",
        footerText: "الراية العقارية — لإلغاء الاشتراك أرسل توقف",
        buttonText: "تحميل الكتالوج والأسعار",
        buttonUrl: "https://nx.link/cairo-offer",
        status: "APPROVED",
      },
      {
        id: "tpl_2",
        userId: "usr_admin_1",
        name: "order_confirmation_cod",
        category: "UTILITY",
        language: "ar",
        headerText: "تأكيد طلبك رقم {{2}}",
        bodyText:
          "مرحباً {{1}}، تم استلام طلبك بنجاح وجاري تجهيزه للشحن السريع خلال 24 ساعة. اضغط بالأسفل لتتبع حالة الشحنة لحظة بلحظة.",
        footerText: "متجر تك زون للإلكترونيات",
        buttonText: "تتبع الشحنة الآن",
        buttonUrl: "https://nx.link/track-order",
        status: "APPROVED",
      },
    ],
    whatsappCampaigns: [
      {
        id: "cmp_1",
        userId: "usr_admin_1",
        name: "حملة إطلاق المرحلة الثالثة — التجمع الخامس",
        channelId: "wa_ch_1",
        templateId: "tpl_1",
        customMessage: "",
        recipients: ["+201011223344", "+201122334455", "+201233445566"],
        recipientsCount: 2500,
        sentCount: 2500,
        deliveredCount: 2438,
        readCount: 1980,
        clickedCount: 645,
        failedCount: 62,
        ratePerMinute: 60,
        trackingUrl: "https://nx.link/cairo-offer",
        status: "completed",
        scheduledAt: null,
        createdAt: "2026-12-20T15:30:00Z",
      },
      {
        id: "cmp_2",
        userId: "usr_admin_1",
        name: "حملة عروض نهاية العام لعملاء المتجر VIP",
        channelId: "wa_ch_2",
        templateId: "tpl_2",
        customMessage: "",
        recipients: ["+966501122334", "+966552233445"],
        recipientsCount: 1200,
        sentCount: 1200,
        deliveredCount: 1185,
        readCount: 970,
        clickedCount: 412,
        failedCount: 15,
        ratePerMinute: 45,
        trackingUrl: "https://nx.link/vip-sale",
        status: "completed",
        scheduledAt: null,
        createdAt: "2026-12-21T18:00:00Z",
      },
    ],
    conversations: [
      {
        id: "conv_1",
        userId: "usr_admin_1",
        platform: "whatsapp",
        channelName: "قناة المبيعات الرئيسية",
        contactName: "م. محمود عبد الرحمن",
        contactHandle: "+20 106 554 3321",
        botAutoReply: true,
        linkedBotId: "bot_realestate_1",
        unreadCount: 1,
        tags: ["مهتم بالتجمع", "عميل VIP"],
        lastMessageAt: "منذ 3 دقائق",
        messages: [
          {
            id: "msg_1",
            sender: "contact",
            text: "السلام عليكم، محتاج أعرف أسعار الشقق الـ 3 غرف في التجمع الخامس ونظام التقسيط؟",
            timestamp: "13:40",
          },
          {
            id: "msg_2",
            sender: "bot",
            text: "وعليكم السلام أهلاً بك يا بشمهندس محمود! الشقق الـ 3 غرف (مساحة 165 متر) في كمبوند نيو كايرو جاردنز بسعر 4,950,000 ج.م، بمقدم 10% فقط وتقسيط حتى 8 سنوات بدون فوائد. تحب نحجز لك معاينة مجانية هذا الأسبوع؟",
            timestamp: "13:40",
            providerMeta: "AI Bot • RAG: أسعار ومساحات كمبوند التجمع الخامس",
          },
          {
            id: "msg_3",
            sender: "contact",
            text: "ممتاز جداً، هل المعاينة متاحة يوم الجمعة بعد الصلاة؟",
            timestamp: "13:44",
          },
        ],
      },
      {
        id: "conv_2",
        userId: "usr_admin_1",
        platform: "facebook",
        channelName: "صفحة الراية العقارية",
        contactName: "سارة خالد",
        contactHandle: "fb.com/sara.khaled",
        botAutoReply: false,
        linkedBotId: "bot_realestate_1",
        unreadCount: 0,
        tags: ["مستشعر التعليقات", "العاصمة الإدارية"],
        lastMessageAt: "منذ 25 دقيقة",
        messages: [
          {
            id: "msg_21",
            sender: "bot",
            text: "أهلاً بك يا أستاذة سارة! بناءً على تعليقك على منشور المكاتب الإدارية، أرسلنا لك تفاصيل المساحات التي تبدأ من 55 متر كاملة التشطيب.",
            timestamp: "13:15",
            providerMeta: "Comment Sensor Auto-DM",
          },
          {
            id: "msg_22",
            sender: "contact",
            text: "شكراً جداً، ممكن رقم المبيعات للتواصل المباشر؟",
            timestamp: "13:18",
          },
          {
            id: "msg_23",
            sender: "agent",
            text: "بالتأكيد يا فندم، رقم الخط المباشر 01013828689 وسيتواصل معك مستشارنا خلال 10 دقائق.",
            timestamp: "13:20",
          },
        ],
      },
      {
        id: "conv_3",
        userId: "usr_admin_1",
        platform: "instagram",
        channelName: "@techzone.eg",
        contactName: "عمر طارق",
        contactHandle: "@omar.tarek99",
        botAutoReply: true,
        linkedBotId: "bot_ecommerce_2",
        unreadCount: 0,
        tags: ["طلب شحن", "القاهرة"],
        lastMessageAt: "منذ ساعة",
        messages: [
          {
            id: "msg_31",
            sender: "contact",
            text: "الشحن للقاهرة بياخد وقت قد إيه وبكام؟",
            timestamp: "12:30",
          },
          {
            id: "msg_32",
            sender: "bot",
            text: "أهلاً يا عمر! الشحن داخل القاهرة والجيزة يتم خلال 24 ساعة فقط بتكلفة 50 ج.م، ومجاني تماماً لأي طلب فوق 1500 ج.م مع ضمان استبدال 14 يوماً.",
            timestamp: "12:30",
            providerMeta: "AI Bot • RAG: سياسة الشحن والاسترجاع",
          },
        ],
      },
    ],
    sensors: [
      {
        id: "sns_1",
        userId: "usr_admin_1",
        name: "مستشعر عروض التجمع الخامس — رد عام + رسالة خاصة",
        platform: "facebook",
        pageName: "صفحة الراية العقارية الرسمية",
        postTarget: "specific_post",
        postTitle: "إعلان شقق نيو كايرو جاردنز بمقدم 10%",
        keywords: ["سعر", "بكام", "تفاصيل", "مهتم", "تقسيط"],
        matchAllComments: false,
        publicReplies: [
          "تم إرسال كافة الأسعار ونظام التقسيط في رسالة خاصة يا فندم، تفقد صندوق الوارد الآن 📩",
          "أهلاً بحضرتك! بعتنالك الكتالوج الكامل والأسعار على الماسنجر حالاً ✨",
          "تشرفنا بتواصلك، راجع رسائل الصفحة أرسلنا لك كافة التفاصيل والعرض الحصري 🏡",
        ],
        privateDmReply:
          "أهلاً بك {{name}} 👋! شكراً لاهتمامك بعرض التجمع الخامس. المساحات تبدأ من 125م بمقدم 10% وتقسيط 8 سنوات. اترك رقم الواتساب الآن وسيرسل لك مستشارنا البروشور PDF فوراً!",
        autoSaveLead: true,
        active: true,
        triggeredCount: 642,
        leadsCaptured: 489,
        recentLogs: [
          {
            id: "log_1",
            commenterName: "محمد سامي",
            commentText: "لو سمحت بكام المتر وإيه نظام التقسيط؟",
            publicReplySent: "تم إرسال كافة الأسعار ونظام التقسيط في رسالة خاصة يا فندم، تفقد صندوق الوارد الآن 📩",
            privateDmSent: "أهلاً بك محمد سامي 👋! شكراً لاهتمامك بعرض التجمع الخامس...",
            leadSaved: true,
            timestamp: "منذ 12 دقيقة",
          },
        ],
      },
      {
        id: "sns_2",
        userId: "usr_admin_1",
        name: "مستشعر ريلز إنستجرام — عروض الساعات الذكية",
        platform: "instagram",
        pageName: "@techzone.eg",
        postTarget: "all_posts",
        postTitle: "جميع منشورات وريلز الحساب",
        keywords: ["سعر", "طلب", "شحن", "عرض"],
        matchAllComments: false,
        publicReplies: [
          "بعتنالك السعر وكود الخصم في الـ DM حالاً 🔥📩",
          "شيك على الرسائل الخاصة بعتنالك لينك الطلب المباشر والشحن المجاني ⚡",
        ],
        privateDmReply:
          "أهلاً {{name}} 🔥! سعر الساعة الذكية في العرض 1,650 ج.م شاملة الشحن المجاني لباب البيت + ضمان سنة. تحب نأكد طلبك الآن؟",
        autoSaveLead: true,
        active: true,
        triggeredCount: 1290,
        leadsCaptured: 930,
        recentLogs: [],
      },
    ],
    socialAccounts: [
      {
        id: "soc_1",
        userId: "usr_admin_1",
        platform: "facebook",
        name: "صفحة الراية العقارية الرسمية",
        handle: "fb.com/alraya.realestate",
        followersCount: 84500,
        linkedBotId: "bot_realestate_1",
        connected: true,
        engagement7d: "+24.8%",
      },
      {
        id: "soc_2",
        userId: "usr_admin_1",
        platform: "instagram",
        name: "متجر تك زون — TechZone",
        handle: "@techzone.eg",
        followersCount: 52300,
        linkedBotId: "bot_ecommerce_2",
        connected: true,
        engagement7d: "+31.4%",
      },
      {
        id: "soc_3",
        userId: "usr_admin_1",
        platform: "telegram",
        name: "بوت وقناة عروض العقارات VIP",
        handle: "@AlRayaDealsBot",
        followersCount: 19400,
        linkedBotId: "bot_realestate_1",
        connected: true,
        engagement7d: "+18.2%",
      },
    ],
    posts: [
      {
        id: "pst_1",
        userId: "usr_admin_1",
        platforms: ["facebook", "instagram", "telegram"],
        accountNames: ["صفحة الراية العقارية الرسمية", "@AlRayaDealsBot"],
        content:
          "فرصتك الاستثمارية الأقوى في قلب التجمع الخامس! امتلك شقتك الفندقية بمقدم 10% فقط وأقساط متساوية حتى 8 سنوات بدون فوائد. اكتب كلمة (تفاصيل) في التعليقات وسيصلك الكتالوج والأسعار فوراً على الخاص!",
        hashtags: "#عقارات_مصر #التجمع_الخامس #استثمار_عقاري #شقق_للبيع",
        mediaType: "image",
        mediaLabel: "تصميم واجهة كمبوند نيو كايرو جاردنز (1080x1080)",
        status: "published",
        scheduledFor: "2026-12-22 11:00",
        likesCount: 342,
        commentsCount: 128,
        createdAt: "2026-12-22T09:00:00Z",
      },
      {
        id: "pst_2",
        userId: "usr_admin_1",
        platforms: ["facebook", "instagram"],
        accountNames: ["متجر تك زون — TechZone"],
        content:
          "خصم 30% لفترة محدودة على أحدث ساعة ذكية مقاومة للماء مع شحن مجاني لجميع المحافظات وضمان استبدال 14 يوماً! اكتب (عرض) في كومنت وهيوصلك كود الخصم فوراً.",
        hashtags: "#عروض #ساعات_ذكية #تسوق_اونلاين #تك_زون",
        mediaType: "video",
        mediaLabel: "فيديو ريلز استعراض الساعة الذكية (9:16)",
        status: "scheduled",
        scheduledFor: "2026-12-23 20:00",
        likesCount: 0,
        commentsCount: 0,
        createdAt: "2026-12-22T12:00:00Z",
      },
    ],
    leads: [
      {
        id: "ld_1",
        userId: "usr_admin_1",
        name: "م. محمود عبد الرحمن",
        phoneOrHandle: "+201065543321",
        source: "بوت المبيعات العقارية الذكي",
        platform: "whatsapp",
        notes: "مهتم بشقة 165م التجمع الخامس — معاينة الجمعة",
        createdAt: "2026-12-22T11:40:00Z",
      },
      {
        id: "ld_2",
        userId: "usr_admin_1",
        name: "محمد سامي",
        phoneOrHandle: "fb.com/m.samy.92",
        source: "مستشعر عروض التجمع الخامس",
        platform: "facebook",
        notes: "سأل عن سعر المتر ونظام التقسيط في التعليقات",
        createdAt: "2026-12-22T11:50:00Z",
      },
    ],
  };
}

function normalizeDb(parsed: DatabaseSchema): DatabaseSchema {
  const defaults = createSeedDatabase().settings;
  parsed.settings = {
    ...defaults,
    ...parsed.settings,
    sectionsVisibility: {
      ...defaults.sectionsVisibility,
      ...(parsed.settings?.sectionsVisibility || {}),
    },
    enabledModules: {
      ...defaults.enabledModules,
      ...(parsed.settings?.enabledModules || {}),
    },
    currencyRates: {
      ...defaults.currencyRates,
      ...(parsed.settings?.currencyRates || {}),
    },
    featureCards:
      Array.isArray(parsed.settings?.featureCards) &&
      parsed.settings.featureCards.length > 0
        ? parsed.settings.featureCards
        : defaults.featureCards,
    academyCourses:
      Array.isArray(parsed.settings?.academyCourses) &&
      parsed.settings.academyCourses.length > 0
        ? parsed.settings.academyCourses
        : defaults.academyCourses,
    faqItems:
      Array.isArray(parsed.settings?.faqItems) &&
      parsed.settings.faqItems.length > 0
        ? parsed.settings.faqItems
        : defaults.faqItems,
  };
  if (parsed.settings.brandNameEn === "NexusTasks") {
    parsed.settings.brandNameAr = "ماركت فلو";
    parsed.settings.brandNameEn = "MarketFlow";
  }
  return parsed;
}

// --- Supabase (persistent) storage, server-side only via REST ---
// Whole app state lives in one row: marketflow_state(id='main', data jsonb).
// The service-role key must only ever be set as a server env var.
function supabaseConfig(): { url: string; key: string } | null {
  const url = (process.env.SUPABASE_URL || "").trim().replace(/\/+$/, "");
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  if (!url && !key) return null;
  if (!url || !key) {
    throw new Error(
      "Supabase config incomplete: set both SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY"
    );
  }
  return { url, key };
}

function supabaseHeaders(key: string): Record<string, string> {
  return {
    apikey: key,
    Authorization: `Bearer ${key}`,
    "Content-Type": "application/json",
  };
}

async function readDbFromSupabase(cfg: {
  url: string;
  key: string;
}): Promise<DatabaseSchema> {
  const res = await fetch(
    `${cfg.url}/rest/v1/marketflow_state?id=eq.main&select=data`,
    { headers: supabaseHeaders(cfg.key), cache: "no-store" }
  );
  if (!res.ok) {
    // Never silently reseed/overwrite on a failed read.
    throw new Error(`Supabase read failed: HTTP ${res.status}`);
  }
  const rows = (await res.json()) as Array<{ data: DatabaseSchema }>;
  if (!Array.isArray(rows) || rows.length === 0) {
    const seed = createSeedDatabase();
    await writeDbToSupabase(cfg, seed);
    return seed;
  }
  return normalizeDb(rows[0].data);
}

async function writeDbToSupabase(
  cfg: { url: string; key: string },
  db: DatabaseSchema
): Promise<void> {
  const res = await fetch(`${cfg.url}/rest/v1/marketflow_state`, {
    method: "POST",
    headers: {
      ...supabaseHeaders(cfg.key),
      Prefer: "resolution=merge-duplicates,return=minimal",
    },
    body: JSON.stringify([
      { id: "main", data: db, updated_at: new Date().toISOString() },
    ]),
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Supabase write failed: HTTP ${res.status}`);
  }
}

export async function readDb(): Promise<DatabaseSchema> {
  const cfg = supabaseConfig();
  if (cfg) return readDbFromSupabase(cfg);

  // Local file fallback (development only; ephemeral on serverless).
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    const seed = createSeedDatabase();
    fs.writeFileSync(DB_PATH, JSON.stringify(seed, null, 2), "utf-8");
    return seed;
  }
  const raw = fs.readFileSync(DB_PATH, "utf-8");
  // Throws on corrupt data instead of silently overwriting it with a seed.
  const parsed = JSON.parse(raw) as DatabaseSchema;
  return normalizeDb(parsed);
}

export async function writeDb(db: DatabaseSchema): Promise<void> {
  const cfg = supabaseConfig();
  if (cfg) return writeDbToSupabase(cfg, db);

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tempPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(db, null, 2), "utf-8");
  fs.renameSync(tempPath, DB_PATH);
}

export async function getCurrentUser(): Promise<User | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const db = await readDb();
  const userId = db.sessions[token];
  if (!userId) return null;
  return db.users.find((u) => u.id === userId) ?? null;
}

export function addDurationToDate(baseDateStr: string | null, duration: BillingDuration): string {
  const now = new Date();
  const base =
    baseDateStr && new Date(baseDateStr) > now ? new Date(baseDateStr) : now;
  const months = duration === "3m" ? 3 : duration === "6m" ? 6 : 12;
  base.setMonth(base.getMonth() + months);
  return base.toISOString().split("T")[0];
}

export function applyPlanLimitsToUser(
  user: User,
  plan: PlanTier,
  duration: BillingDuration,
  bonusPoints: number,
  db: DatabaseSchema
): User {
  const planCfg = db.settings.plans[plan];
  user.plan = plan;
  user.expiresAt = addDurationToDate(user.expiresAt, duration);
  user.points += bonusPoints > 0 ? bonusPoints : planCfg.points[duration];
  user.maxBots = planCfg.maxBots;
  user.maxChannels = planCfg.maxChannels;
  user.maxSensors = planCfg.maxSensors;
  return user;
}

export function ensureStarterDataForUser(userId: string, db: DatabaseSchema): void {
  const hasBots = db.bots.some((b) => b.userId === userId);
  if (hasBots) return;

  // Clone a starter bot, channel, template, and sensor for new accounts so their dashboard is immediately actionable
  const starterBotId = `bot_${Date.now()}`;
  db.bots.push({
    id: starterBotId,
    userId,
    name: "البوت الذكي الرئيسي (Global Bot)",
    description: "بوت الرد التلقائي والمبيعات بالذكاء الاصطناعي لواتساب وفيسبوك وتيليجرام.",
    platforms: ["whatsapp", "facebook", "telegram"],
    status: "active",
    operationMode: "hybrid",
    aiProvider: "gemini",
    aiModel: "gemini-3.5-flash-lite",
    persona: "sales",
    systemPrompt:
      "أنت مساعد مبيعات ذكي ومحترف. أجب على استفسارات العملاء من قاعدة المعرفة بلباقة ووضوح، واطلب رقم الهاتف لتأكيد الطلب أو الحجز.",
    temperature: 0.3,
    fallbackMessage: "سيقوم أحد ممثلي خدمة العملاء بالتواصل معك فوراً.",
    subscribersCount: 120,
    messagesHandled: 540,
    createdAt: new Date().toISOString(),
    knowledgeItems: [
      {
        id: `kb_${Date.now()}`,
        title: "معلومات الخدمات والأسعار الأساسية",
        type: "faq",
        content:
          "نقدم خدمات التسويق الرقمي وإدارة الحملات الإعلانية وبوتات الذكاء الاصطناعي على مدار 24 ساعة مع دعم فني متكامل وضمان جودة.",
        tags: ["خدمات", "أسعار", "دعم"],
        updatedAt: new Date().toISOString(),
      },
    ],
    flows: [
      {
        id: `flw_${Date.now()}`,
        name: "مسار الترحيب التلقائي",
        triggerType: "welcome",
        keywords: ["مرحبا", "تفاصيل", "سعر"],
        active: true,
        executionsCount: 45,
        steps: [
          {
            id: "s1",
            type: "buttons",
            content: "أهلاً بك! كيف يمكننا مساعدتك اليوم؟",
            options: ["الاستفسار عن الباقات", "حجز استشارة مجانية", "التحدث مع المبيعات"],
          },
          {
            id: "s2",
            type: "ai_handover",
            content: "تحويل المحادثة لمحرك الذكاء الاصطناعي للإجابة التفصيلية.",
          },
        ],
      },
    ],
  });

  db.whatsappChannels.push({
    id: `wa_${Date.now()}`,
    userId,
    name: "قناة واتساب الأعمال (وضع الاختبار)",
    phoneNumber: "+20 100 000 0000",
    phoneNumberId: "100200300400",
    wabaId: "900800700600",
    accessToken: "sandbox_demo_token",
    verifyToken: "verify_token_2027",
    mode: "sandbox",
    status: "connected",
    linkedBotId: starterBotId,
    qualityRating: "GREEN",
    dailyLimit: "1,000 محادثة / يوم",
    messagesSent: 120,
  });

  db.whatsappTemplates.push({
    id: `tpl_${Date.now()}`,
    userId,
    name: "welcome_offer_ar",
    category: "MARKETING",
    language: "ar",
    headerText: "عرض خاص لعملائنا الجدد",
    bodyText: "أهلاً {{1}} 👋، استمتع بخصم 25% على خدماتنا لفترة محدودة. اضغط بالأسفل لمعرفة التفاصيل!",
    footerText: "لإلغاء الاشتراك أرسل توقف",
    buttonText: "تصفح العرض الآن",
    buttonUrl: "https://nx.link/offer",
    status: "APPROVED",
  });

  db.sensors.push({
    id: `sns_${Date.now()}`,
    userId,
    name: "مستشعر الرد التلقائي على تعليقات الصفحة",
    platform: "facebook",
    pageName: "صفحة النشاط التجاري",
    postTarget: "all_posts",
    postTitle: "جميع منشورات الصفحة",
    keywords: ["سعر", "بكام", "تفاصيل", "مهتم"],
    matchAllComments: false,
    publicReplies: [
      "تم إرسال التفاصيل كاملة على الخاص يا فندم 📩",
      "أهلاً بحضرتك! راجع صندوق الرسائل أرسلنا لك العرض السعري ✨",
    ],
    privateDmReply: "أهلاً بك {{name}} 👋! إليك كافة تفاصيل العرض والأسعار، اترك رقم الواتساب لنتواصل معك فوراً.",
    autoSaveLead: true,
    active: true,
    triggeredCount: 28,
    leadsCaptured: 19,
    recentLogs: [],
  });
}
