"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { usePreferences } from "@/components/providers/AppPreferencesProvider";
import {
  BotIcon,
  WhatsAppIcon,
  RadarIcon,
  InboxIcon,
  DashboardGridIcon,
  SettingsIcon,
  ShieldIcon,
  SunIcon,
  MoonIcon,
  TicketIcon,
  SparklesIcon,
} from "@/components/ui/Icons";
import { BotsModule } from "@/components/dashboard/BotsModule";
import { WhatsAppModule } from "@/components/dashboard/WhatsAppModule";
import { SocialModule } from "@/components/dashboard/SocialModule";
import {
  UnifiedInboxView,
  BillingAndSettingsView,
} from "@/components/dashboard/InboxAndAccountModules";
import { SuperAdminCmsView } from "@/components/dashboard/SuperAdminCmsView";
import type {
  Bot,
  CapturedLead,
  CommentSensor,
  Coupon,
  InboxConversation,
  PlatformSettings,
  ScheduledPost,
  SocialAccount,
  User,
  WhatsAppCampaign,
  WhatsAppChannel,
  WhatsAppTemplate,
} from "@/types/platform";

interface WorkspaceData {
  user: User;
  settings: PlatformSettings;
  bots: Bot[];
  whatsappChannels: WhatsAppChannel[];
  whatsappTemplates: WhatsAppTemplate[];
  whatsappCampaigns: WhatsAppCampaign[];
  conversations: InboxConversation[];
  sensors: CommentSensor[];
  socialAccounts: SocialAccount[];
  posts: ScheduledPost[];
  leads: CapturedLead[];
  adminData: {
    users: User[];
    coupons: Coupon[];
  } | null;
}

type NavSection =
  | "overview"
  | "bots"
  | "whatsapp"
  | "social"
  | "inbox"
  | "billing"
  | "admin";

export default function DashboardPage() {
  const router = useRouter();
  const { lang, theme, toggleLang, toggleTheme, t } = usePreferences();

  const [data, setData] = useState<WorkspaceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [section, setSection] = useState<NavSection>("overview");
  const [toast, setToast] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const showToast = useCallback((type: "ok" | "err", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const fetchWorkspace = useCallback(async () => {
    try {
      const res = await fetch("/api/workspace");
      if (res.status === 401) {
        router.replace("/login");
        return;
      }
      const json = await res.json();
      if (json) setData(json);
    } catch {
      // ignore transient refresh error
    }
  }, [router]);

  useEffect(() => {
    fetchWorkspace().finally(() => setLoading(false));
  }, [fetchWorkspace]);

  // Auto-refresh inbox every 8s when viewing Unified Inbox so live WhatsApp QR / Meta / Telegram messages appear automatically
  useEffect(() => {
    if (section !== "inbox") return;
    const timer = setInterval(fetchWorkspace, 8000);
    return () => clearInterval(timer);
  }, [section, fetchWorkspace]);

  const dispatchWorkspaceAction = useCallback(
    async (payload: Record<string, unknown>): Promise<boolean> => {
      try {
        const res = await fetch("/api/workspace", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const json = await res.json();
        if (!res.ok) {
          showToast("err", json.error || "تعذر تنفيذ العملية");
          return false;
        }
        setData(json);
        showToast(
          "ok",
          json.metaMessage ||
            t("تم حفظ وتنفيذ العملية بنجاح ✓", "Action saved successfully ✓")
        );
        return true;
      } catch {
        showToast("err", t("تعذر الاتصال بالخادم", "Network error"));
        return false;
      }
    },
    [showToast, t]
  );

  async function handleLogout() {
    await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "logout" }),
    });
    router.replace("/login");
  }

  if (loading || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="flex items-center gap-3 text-sm font-bold text-cyan-500 animate-pulse">
          <BotIcon className="w-6 h-6" />
          <span>{t("جاري تحميل لوحة التحكم الذكية...", "Loading Smart Marketing Workspace...")}</span>
        </div>
      </div>
    );
  }

  const { user, settings } = data;
  const brandName =
    lang === "ar" ? settings.brandNameAr : settings.brandNameEn;

  const totalAiReplies = data.bots.reduce((acc, b) => acc + b.messagesHandled, 0);
  const totalWaSent = data.whatsappChannels.reduce(
    (acc, c) => acc + c.messagesSent,
    0
  );
  const totalSensorTriggers = data.sensors.reduce(
    (acc, s) => acc + s.triggeredCount,
    0
  );
  const unreadInbox = data.conversations.reduce(
    (acc, c) => acc + c.unreadCount,
    0
  );

  const navItems: {
    id: NavSection;
    labelAr: string;
    labelEn: string;
    icon: React.ReactNode;
    badge?: string | number;
    adminOnly?: boolean;
  }[] = [
    {
      id: "overview",
      labelAr: "الرئيسية والإحصائيات",
      labelEn: "Overview",
      icon: <DashboardGridIcon className="w-5 h-5" />,
    },
    {
      id: "bots",
      labelAr: "البوتات الذكية و RAG",
      labelEn: "AI Bots & RAG",
      icon: <BotIcon className="w-5 h-5" />,
      badge: data.bots.length,
    },
    {
      id: "whatsapp",
      labelAr: "واتساب الرسمي والحملات",
      labelEn: "WhatsApp Cloud",
      icon: <WhatsAppIcon className="w-5 h-5" />,
      badge: data.whatsappCampaigns.length,
    },
    {
      id: "social",
      labelAr: "السوشيال ومستشعر التعليقات",
      labelEn: "Social & Sensors",
      icon: <RadarIcon className="w-5 h-5" />,
      badge: data.sensors.length,
    },
    {
      id: "inbox",
      labelAr: "صندوق الوارد الموحد",
      labelEn: "Unified Inbox",
      icon: <InboxIcon className="w-5 h-5" />,
      badge: unreadInbox > 0 ? unreadInbox : undefined,
    },
    {
      id: "billing",
      labelAr: "الباقة والكوبون والـ API",
      labelEn: "Plan, Coupons & API",
      icon: <SettingsIcon className="w-5 h-5" />,
    },
    {
      id: "admin",
      labelAr: "لوحة الإدارة والكوبونات",
      labelEn: "Super Admin",
      icon: <ShieldIcon className="w-5 h-5 text-amber-400" />,
      adminOnly: true,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-100/80 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Toast Notification */}
      {toast ? (
        <div
          className={`fixed bottom-5 end-5 z-50 px-4 py-3 rounded-2xl shadow-2xl text-xs font-extrabold border transition ${
            toast.type === "ok"
              ? "bg-emerald-600 text-white border-emerald-400"
              : "bg-rose-600 text-white border-rose-400"
          }`}
        >
          {toast.text}
        </div>
      ) : null}

      {/* Sidebar */}
      <aside className="lg:w-68 shrink-0 border-b lg:border-b-0 lg:border-e border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between">
        <div className="p-4 space-y-5">
          {/* Logo */}
          <div className="flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white shadow-md shadow-cyan-500/20">
                <BotIcon className="w-5 h-5" />
              </div>
              <div>
                <span className="font-extrabold text-lg block leading-tight">
                  {brandName}
                </span>
                <span className="text-[11px] text-cyan-500 font-bold">
                  {user.plan} Workspace
                </span>
              </div>
            </Link>
          </div>

          {/* Active Business Pill */}
          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 space-y-1">
            <div className="text-[11px] text-slate-400">
              {t("النشاط التجاري النشط", "Active Business")}
            </div>
            <div className="font-extrabold text-xs truncate">
              {user.businessName}
            </div>
            <div className="flex items-center justify-between text-[11px] pt-1">
              <span className="font-bold text-cyan-500">
                {user.points.toLocaleString()} {t("نقطة", "pts")}
              </span>
              <span className="font-mono text-slate-400">{user.expiresAt}</span>
            </div>
          </div>

          {/* Navigation Menu */}
          <nav className="flex lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            {navItems
              .filter((item) => {
                if (item.adminOnly && user.role !== "admin") return false;
                if (user.role !== "admin" && settings.enabledModules) {
                  if (item.id === "bots" && !settings.enabledModules.bots) return false;
                  if (item.id === "whatsapp" && !settings.enabledModules.whatsapp) return false;
                  if (item.id === "social" && !settings.enabledModules.social) return false;
                  if (item.id === "inbox" && !settings.enabledModules.inbox) return false;
                }
                return true;
              })
              .map((item) => {
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setSection(item.id)}
                    className={`flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-extrabold whitespace-nowrap transition cursor-pointer ${
                      active
                        ? "bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-md shadow-cyan-500/20"
                        : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      {item.icon}
                      <span>{lang === "ar" ? item.labelAr : item.labelEn}</span>
                    </div>
                    {item.badge !== undefined ? (
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-mono ${
                          active
                            ? "bg-white/20 text-white"
                            : "bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                        }`}
                      >
                        {item.badge}
                      </span>
                    ) : null}
                  </button>
                );
              })}
          </nav>
        </div>

        {/* Bottom Sidebar Footer */}
        <div className="hidden lg:block p-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
          <button
            onClick={() => setSection("billing")}
            className="w-full py-2 px-3 rounded-xl text-xs font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 flex items-center justify-center gap-1.5 hover:bg-emerald-500/20 transition cursor-pointer"
          >
            <TicketIcon className="w-4 h-4" />
            <span>{t("شحن كوبون / ترقية الباقة", "Redeem Coupon")}</span>
          </button>
          <button
            onClick={handleLogout}
            className="w-full py-2 px-3 rounded-xl text-xs font-bold text-rose-500 hover:bg-rose-500/10 transition cursor-pointer"
          >
            {t("تسجيل الخروج", "Sign Out")}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="h-16 px-4 sm:px-7 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="text-sm font-extrabold">
              {t("مرحباً،", "Welcome,")} {user.name}
            </span>
            {user.role === "admin" ? (
              <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-500 border border-amber-500/30">
                <ShieldIcon className="w-3.5 h-3.5" />
                Super Admin
              </span>
            ) : null}
          </div>

          <div className="flex items-center gap-2.5">
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-xs font-extrabold text-cyan-600 dark:text-cyan-400">
              <span>⚡ {user.points.toLocaleString()}</span>
              <span>{t("نقطة", "Points")}</span>
            </div>

            <button
              onClick={toggleLang}
              className="px-2.5 py-1.5 rounded-lg text-xs font-bold border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              {lang === "ar" ? "EN" : "عربي"}
            </button>

            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              {theme === "dark" ? (
                <SunIcon className="w-4 h-4 text-amber-400" />
              ) : (
                <MoonIcon className="w-4 h-4 text-slate-700" />
              )}
            </button>

            <Link
              href="/"
              className="hidden md:inline-block px-3 py-1.5 rounded-lg text-xs font-bold border border-slate-200 dark:border-slate-800 hover:border-cyan-500 transition"
            >
              {t("عرض الموقع الخارجي", "View Public Site")}
            </Link>

            <button
              onClick={handleLogout}
              className="lg:hidden px-2.5 py-1.5 rounded-lg text-xs font-bold text-rose-500 border border-rose-500/30 cursor-pointer"
            >
              {t("خروج", "Exit")}
            </button>
          </div>
        </header>

        {/* Active View Canvas */}
        <main className="flex-1 p-4 sm:p-7 max-w-7xl w-full mx-auto">
          {section === "overview" ? (
            <div className="space-y-7">
              {/* Hero Welcome Banner */}
              <div className="p-6 rounded-3xl bg-gradient-to-r from-slate-900 via-cyan-950 to-blue-950 text-white flex flex-col md:flex-row md:items-center justify-between gap-5 shadow-xl">
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-cyan-300">
                    <SparklesIcon className="w-4 h-4" />
                    <span>
                      {t(
                        `باقة ${user.plan} نشطة حتى ${user.expiresAt}`,
                        `${user.plan} Package Active until ${user.expiresAt}`
                      )}
                    </span>
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold">
                    {t(
                      "مركز القيادة الموحد للبوتات الذكية والواتساب والسوشيال",
                      "Unified Command Center for AI Bots, WhatsApp & Social"
                    )}
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
                    {t(
                      "اختبر بوتاتك في محاكي الـ RAG المباشر، أطلق حملات WhatsApp Cloud API بتتبع النقرات، وحوّل تعليقات فيسبوك وإنستجرام إلى عملاء فعليين.",
                      "Test RAG AI bots in the live sandbox, launch official WhatsApp broadcasts, and turn social comments into qualified leads."
                    )}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2.5 shrink-0">
                  <button
                    onClick={() => setSection("bots")}
                    className="px-4 py-2.5 rounded-xl font-bold text-xs bg-cyan-500 text-slate-950 hover:bg-cyan-400 transition cursor-pointer"
                  >
                    🧪 {t("فتح محاكي البوت الذكي", "Open AI Bot Simulator")}
                  </button>
                  <button
                    onClick={() => setSection("whatsapp")}
                    className="px-4 py-2.5 rounded-xl font-bold text-xs bg-emerald-500 text-slate-950 hover:bg-emerald-400 transition cursor-pointer"
                  >
                    🚀 {t("حملة واتساب جديدة", "New WhatsApp Campaign")}
                  </button>
                </div>
              </div>

              {/* KPI Metric Cards */}
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div
                  onClick={() => setSection("bots")}
                  className="p-5 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-cyan-500 transition cursor-pointer space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-500">
                      {t("البوتات الذكية (Global Bots)", "Global AI Bots")}
                    </span>
                    <BotIcon className="w-5 h-5 text-cyan-500" />
                  </div>
                  <div className="text-3xl font-extrabold">
                    {data.bots.length}{" "}
                    <span className="text-sm font-normal text-slate-400">
                      / {user.maxBots}
                    </span>
                  </div>
                  <div className="text-xs text-cyan-500 font-semibold">
                    {totalAiReplies.toLocaleString()}{" "}
                    {t("رد تلقائي بالذكاء الاصطناعي", "AI RAG replies")}
                  </div>
                </div>

                <div
                  onClick={() => setSection("whatsapp")}
                  className="p-5 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-emerald-500 transition cursor-pointer space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-500">
                      {t("رسائل وحملات واتساب", "WhatsApp Cloud Sent")}
                    </span>
                    <WhatsAppIcon className="w-5 h-5 text-emerald-500" />
                  </div>
                  <div className="text-3xl font-extrabold">
                    {totalWaSent.toLocaleString()}
                  </div>
                  <div className="text-xs text-emerald-500 font-semibold">
                    {data.whatsappChannels.length}{" "}
                    {t("قنوات متصلة • جودة GREEN", "Channels • GREEN Quality")}
                  </div>
                </div>

                <div
                  onClick={() => setSection("social")}
                  className="p-5 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-500 transition cursor-pointer space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-500">
                      {t("تفاعلات مستشعر التعليقات", "Comment Sensor Triggers")}
                    </span>
                    <RadarIcon className="w-5 h-5 text-blue-500" />
                  </div>
                  <div className="text-3xl font-extrabold">
                    {totalSensorTriggers.toLocaleString()}
                  </div>
                  <div className="text-xs text-blue-500 font-semibold">
                    {data.leads.length}{" "}
                    {t("عميل محتمل محفوظ في القائمة", "Leads auto-saved")}
                  </div>
                </div>

                <div
                  onClick={() => setSection("inbox")}
                  className="p-5 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-purple-500 transition cursor-pointer space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-500">
                      {t("صندوق الوارد الموحد", "Unified Live Inbox")}
                    </span>
                    <InboxIcon className="w-5 h-5 text-purple-500" />
                  </div>
                  <div className="text-3xl font-extrabold">
                    {data.conversations.length}
                  </div>
                  <div className="text-xs text-purple-500 font-semibold">
                    {t("محادثات نشطة مع تحكم بشري فوري", "Active threads with takeover")}
                  </div>
                </div>
              </div>

              {/* Quick Workflows Grid */}
              <div className="grid md:grid-cols-3 gap-5">
                <div className="p-5 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
                  <div className="text-xs font-extrabold text-cyan-500">
                    1. {t("الذكاء الاصطناعي وقاعدة المعرفة", "AI Bots & RAG Brain")}
                  </div>
                  <h3 className="font-bold text-base">
                    {t("درّب البوت على أسعارك واختبره في ثوانٍ", "Train Your Bot on Your Prices & Test Live")}
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    {t(
                      "أضف الأسئلة الشائعة وكتالوج المنتجات إلى قاعدة المعرفة، واختر شخصية البوت (مبيعات / رسمي / ودود) وجرّب الرد الفوري.",
                      "Upload your product catalog & FAQs, pick a sales persona, and test real-time RAG grounding."
                    )}
                  </p>
                  <button
                    onClick={() => setSection("bots")}
                    className="text-xs font-extrabold text-cyan-500 hover:underline cursor-pointer"
                  >
                    {t("إدارة البوتات وقاعدة المعرفة ←", "Manage AI Bots ->")}
                  </button>
                </div>

                <div className="p-5 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
                  <div className="text-xs font-extrabold text-blue-500">
                    2. {t("أتمتة السوشيال ميديا", "Social Media Automation")}
                  </div>
                  <h3 className="font-bold text-base">
                    {t("انشر بالذكاء الاصطناعي والتقط كل تعليق تلقائياً", "Publish with AI & Capture Every Comment")}
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    {t(
                      "ولّد منشورات بيعية تطلب من المتابعين كتابة كلمة مفتاحية، ودع مستشعر التعليقات يرد علناً ويرسل العرض على الخاص فوراً.",
                      "Generate posts with trigger keywords and let Comment Sensors reply publicly and DM leads automatically."
                    )}
                  </p>
                  <button
                    onClick={() => setSection("social")}
                    className="text-xs font-extrabold text-blue-500 hover:underline cursor-pointer"
                  >
                    {t("فتح المستشعرات والناشر الذكي ←", "Open Sensors & AI Poster ->")}
                  </button>
                </div>

                <div className="p-5 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
                  <div className="text-xs font-extrabold text-amber-500">
                    3. {t("نظام الاشتراكات والكوبونات", "Coupons & Membership System")}
                  </div>
                  <h3 className="font-bold text-base">
                    {user.role === "admin"
                      ? t("ولّد أكواد الكوبونات وأدر المشتركين", "Generate Coupons & Manage Subscribers")
                      : t("اشحن كود الكوبون أو اربط مفتاح Gemini", "Redeem Coupon or Add Gemini API Key")}
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    {user.role === "admin"
                      ? t(
                          "من لوحة الإدارة العليا يمكنك إصدار أكواد التفعيل لعملائك وإرسالها عبر واتساب، وتحديث رقم المبيعات وأسعار الصرف.",
                          "Issue new activation coupons, share via WhatsApp in one click, and manage user limits."
                        )
                      : t(
                          "فعّل أكواد الترقية لزيادة عدد البوتات والنقاط، أو أضف مفتاح Google Gemini السحابي الخاص بك.",
                          "Upgrade your tier instantly with a coupon or configure your personal Gemini API key."
                        )}
                  </p>
                  <button
                    onClick={() =>
                      setSection(user.role === "admin" ? "admin" : "billing")
                    }
                    className="text-xs font-extrabold text-amber-500 hover:underline cursor-pointer"
                  >
                    {user.role === "admin"
                      ? t("فتح لوحة تحكم الإدارة العليا ←", "Open Super Admin Panel ->")
                      : t("فتح إعدادات الباقة والـ API ←", "Open Plan & API Settings ->")}
                  </button>
                </div>
              </div>
            </div>
          ) : null}

          {section === "bots" ? (
            <BotsModule
              bots={data.bots}
              maxBots={user.maxBots}
              onAction={dispatchWorkspaceAction}
            />
          ) : null}

          {section === "whatsapp" ? (
            <WhatsAppModule
              channels={data.whatsappChannels}
              templates={data.whatsappTemplates}
              campaigns={data.whatsappCampaigns}
              bots={data.bots}
              points={user.points}
              maxChannels={user.maxChannels}
              onAction={dispatchWorkspaceAction}
              onRefreshWorkspace={fetchWorkspace}
            />
          ) : null}

          {section === "social" ? (
            <SocialModule
              sensors={data.sensors}
              posts={data.posts}
              accounts={data.socialAccounts}
              leads={data.leads}
              bots={data.bots}
              maxSensors={user.maxSensors}
              metaAppIdConfigured={Boolean(settings.metaAppId)}
              onAction={dispatchWorkspaceAction}
            />
          ) : null}

          {section === "inbox" ? (
            <UnifiedInboxView
              conversations={data.conversations}
              onAction={dispatchWorkspaceAction}
            />
          ) : null}

          {section === "billing" ? (
            <BillingAndSettingsView
              user={user}
              settings={settings}
              botsCount={data.bots.length}
              channelsCount={data.whatsappChannels.length}
              sensorsCount={data.sensors.length}
              onAction={dispatchWorkspaceAction}
            />
          ) : null}

          {section === "admin" && user.role === "admin" && data.adminData ? (
            <SuperAdminCmsView
              users={data.adminData.users}
              coupons={data.adminData.coupons}
              settings={settings}
              onAction={dispatchWorkspaceAction}
            />
          ) : null}
        </main>
      </div>
    </div>
  );
}
