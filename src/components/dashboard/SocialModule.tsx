"use client";

import React, { useEffect, useState } from "react";
import { usePreferences } from "@/components/providers/AppPreferencesProvider";
import {
  RadarIcon,
  CalendarSendIcon,
  SparklesIcon,
} from "@/components/ui/Icons";
import type {
  Bot,
  CapturedLead,
  CommentSensor,
  ScheduledPost,
  SocialAccount,
} from "@/types/platform";

interface SocialModuleProps {
  sensors: CommentSensor[];
  posts: ScheduledPost[];
  accounts: SocialAccount[];
  leads: CapturedLead[];
  bots: Bot[];
  maxSensors: number;
  metaAppIdConfigured: boolean;
  onAction: (payload: Record<string, unknown>) => Promise<boolean>;
}

export function SocialModule({
  sensors,
  posts,
  accounts,
  leads,
  bots,
  maxSensors,
  metaAppIdConfigured,
  onAction,
}: SocialModuleProps) {
  const { t } = usePreferences();
  const [tab, setTab] = useState<"connect" | "sensors" | "poster">("connect");

  // Real Meta Token Sync & Telegram Bot Connect
  const [metaAccessToken, setMetaAccessToken] = useState("");
  const [metaBotId, setMetaBotId] = useState(bots[0]?.id || "");
  const [tgBotToken, setTgBotToken] = useState("");
  const [tgLinkedBotId, setTgLinkedBotId] = useState(bots[0]?.id || "");
  const [autoLivePoll, setAutoLivePoll] = useState(false);

  // Background 20-second real poller when user toggles Auto-Sync ON!
  useEffect(() => {
    if (!autoLivePoll) return;
    const timer = setInterval(() => {
      onAction({ action: "poll_live_social_and_telegram" });
    }, 20000);
    return () => clearInterval(timer);
  }, [autoLivePoll, onAction]);

  // New Sensor Form
  const fbAndIgAccounts = accounts.filter(
    (a) => a.platform === "facebook" || a.platform === "instagram"
  );
  const [snsName, setSnsName] = useState("");
  const [snsTargetAccId, setSnsTargetAccId] = useState(
    fbAndIgAccounts[0]?.id || ""
  );
  const [snsKeywords, setSnsKeywords] = useState("سعر, بكام, تفاصيل, عرض");
  const [snsMatchAll, setSnsMatchAll] = useState(false);
  const [snsPublicReplies, setSnsPublicReplies] = useState(
    "تم إرسال كافة الأسعار والتفاصيل على الخاص يا فندم 📩\nبعتنالك العرض الكامل في رسائل الصفحة حالاً ✨"
  );
  const [snsPrivateDm, setSnsPrivateDm] = useState(
    "أهلاً بك {{name}} 👋! شكراً لتعليقك، إليك تفاصيل العرض الكاملة. اترك رقم الواتساب الآن ليتواصل معك فريق المبيعات فوراً!"
  );

  // Sensor Test Simulator
  const [testSensorId, setTestSensorId] = useState<string>(sensors[0]?.id || "");
  const [testCommenter, setTestCommenter] = useState("أستاذ كريم طارق");
  const [testCommentText, setTestCommentText] = useState("لو سمحت بكام العرض وإيه التفاصيل؟");

  // AI Social Poster Form
  const [aiTopic, setAiTopic] = useState("");
  const [aiTone, setAiTone] = useState<"sales" | "engaging" | "professional">("sales");
  const [aiTriggerKw, setAiTriggerKw] = useState("تفاصيل");
  const [aiGenerating, setAiGenerating] = useState(false);

  const [postContent, setPostContent] = useState("");
  const [postHashtags, setPostHashtags] = useState("#تسويق_رقمي #عروض");
  const [selectedAccountIds, setSelectedAccountIds] = useState<string[]>(
    accounts.filter((a) => a.mode === "live_meta").map((a) => a.id)
  );
  const [postImageUrl, setPostImageUrl] = useState("");
  const [postTgChatId, setPostTgChatId] = useState("");
  const [postSchedule, setPostSchedule] = useState("");

  async function handleSyncMetaPages(e: React.FormEvent) {
    e.preventDefault();
    if (!metaAccessToken.trim()) return;
    const ok = await onAction({
      action: "sync_meta_pages_by_token",
      accessToken: metaAccessToken,
      linkedBotId: metaBotId || null,
    });
    if (ok) setMetaAccessToken("");
  }

  async function handleConnectTelegram(e: React.FormEvent) {
    e.preventDefault();
    if (!tgBotToken.trim()) return;
    const ok = await onAction({
      action: "connect_telegram_bot",
      botToken: tgBotToken,
      linkedBotId: tgLinkedBotId || null,
    });
    if (ok) setTgBotToken("");
  }

  async function handleCreateSensor(e: React.FormEvent) {
    e.preventDefault();
    if (!snsName.trim()) return;
    const targetAcc = accounts.find((a) => a.id === snsTargetAccId);
    const ok = await onAction({
      action: "create_sensor",
      name: snsName,
      targetAccountId: targetAcc?.id,
      platform: targetAcc?.platform || "facebook",
      pageName: targetAcc?.name || "الصفحة الرئيسية",
      keywords: snsKeywords,
      matchAllComments: snsMatchAll,
      publicReplies: snsPublicReplies,
      privateDmReply: snsPrivateDm,
      autoSaveLead: true,
    });
    if (ok) setSnsName("");
  }

  async function handleGenerateAiCopy() {
    if (!aiTopic.trim() || aiGenerating) return;
    setAiGenerating(true);
    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "generate_post_copy",
          topic: aiTopic,
          tone: aiTone,
          triggerKeyword: aiTriggerKw,
        }),
      });
      const data = await res.json();
      if (data.content) {
        setPostContent(data.content);
        if (data.hashtags) setPostHashtags(data.hashtags);
      }
    } finally {
      setAiGenerating(false);
    }
  }

  async function handleSavePost(publishNow: boolean) {
    if (!postContent.trim()) return;
    const ok = await onAction({
      action: "create_post",
      targetAccountIds: selectedAccountIds,
      content: postContent,
      hashtags: postHashtags,
      imageUrl: postImageUrl,
      telegramChatId: postTgChatId,
      publishNow,
      scheduledFor: postSchedule || "2026-12-26 19:00",
    });
    if (ok) {
      setPostContent("");
      setAiTopic("");
    }
  }

  function exportLeadsCsv() {
    const header = "Name,Handle_or_Phone,Platform,Source,Notes,Date\n";
    const rows = leads
      .map(
        (l) =>
          `"${l.name}","${l.phoneOrHandle}","${l.platform}","${l.source}","${l.notes.replace(/"/g, '""')}","${l.createdAt}"`
      )
      .join("\n");
    const blob = new Blob(["\uFEFF" + header + rows], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `captured-leads-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold flex items-center gap-2.5">
            <RadarIcon className="w-7 h-7 text-blue-500" />
            <span>
              {t(
                "الربط الفعلي لفيسبوك وإنستجرام وتيليجرام ومستشعر التعليقات",
                "Live Facebook, Instagram & Telegram Suite"
              )}
            </span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {t(
              `اربط صفحاتك الحقيقية عبر Meta OAuth أو Access Token، وانشر ورد على التعليقات والرسائل الخاصة فعلياً.`,
              `Connect real Facebook Pages, Instagram Business, and Telegram Bots for live publishing & comment auto-DMs.`
            )}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            {
              id: "connect" as const,
              ar: "🔗 ربط الحسابات الحقيقية (FB / IG / TG)",
              en: "🔗 Connect Live Accounts",
            },
            {
              id: "sensors" as const,
              ar: `🔔 مستشعرات التعليقات (${sensors.length})`,
              en: `🔔 Comment Sensors (${sensors.length})`,
            },
            {
              id: "poster" as const,
              ar: "✨ النشر الفعلي والجدولة",
              en: "✨ Live AI Poster",
            },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                tab === item.id
                  ? "bg-blue-600 text-white shadow-md shadow-blue-500/20"
                  : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
              }`}
            >
              {t(item.ar, item.en)}
            </button>
          ))}
        </div>
      </div>

      {/* LIVE POLLING TOOLBAR (WORKS EVEN ON LOCALHOST WITHOUT WEBHOOKS!) */}
      <div className="p-4 rounded-2xl border border-cyan-500/30 bg-cyan-500/5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="text-xs space-y-0.5">
          <div className="font-extrabold text-cyan-600 dark:text-cyan-400">
            ⚡ {t("محرك المزامنة والرد الفعلي المباشر (يعمل حتى على جهازك المحلي بدون دومين!)", "Live Graph & Telegram Sync Engine (Works right on localhost!)")}
          </div>
          <p className="text-slate-500 dark:text-slate-400">
            {t(
              "يفحص أحدث تعليقات صفحات فيسبوك وإنستجرام المربوطة ويرد عليها علناً + يرسل رسالة خاصة حقيقية، ويستقبل رسائل بوت تيليجرام ويرد بالذكاء الاصطناعي.",
              "Scans real FB/IG post comments to send public replies + Private Reply DMs, and answers live Telegram bot chats."
            )}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() =>
              onAction({ action: "poll_live_social_and_telegram" })
            }
            className="px-3.5 py-2 rounded-xl text-xs font-extrabold bg-cyan-600 text-white hover:bg-cyan-500 cursor-pointer"
          >
            🔄 {t("فحص والرد الفعلي الآن", "Sync & Reply Now")}
          </button>
          <button
            type="button"
            onClick={() => setAutoLivePoll((v) => !v)}
            className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
              autoLivePoll
                ? "bg-emerald-500 text-white border-emerald-500"
                : "bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700"
            }`}
          >
            {autoLivePoll
              ? t("🟢 المراقبة التلقائية تعمل (كل 20ث)", "🟢 Auto-Watch ON (20s)")
              : t("تشغيل المراقبة التلقائية", "Enable Auto-Watch")}
          </button>
        </div>
      </div>

      {/* TAB 0: REAL FACEBOOK, INSTAGRAM & TELEGRAM CONNECTION */}
      {tab === "connect" ? (
        <div className="space-y-6">
          <div className="grid lg:grid-cols-2 gap-6">
            {/* Card 1: Facebook Pages + Instagram Business */}
            <div className="p-6 rounded-3xl border border-blue-500/35 bg-white dark:bg-slate-900 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-base text-blue-500">
                  📘📸 {t("ربط صفحات فيسبوك وحسابات إنستجرام الأعمال", "Connect Real Facebook Pages & Instagram Business")}
                </h3>
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-blue-500/15 text-blue-500">
                  Meta Graph v21.0
                </span>
              </div>

              {/* Method A: 1-Click OAuth Redirect */}
              <div className="p-4 rounded-2xl bg-blue-500/5 border border-blue-500/20 space-y-2.5">
                <div className="text-xs font-extrabold">
                  {t("الطريقة 1: تسجيل الدخول الرسمي بحساب فيسبوك (OAuth 2.0)", "Method 1: Official Facebook Login OAuth 2.0")}
                </div>
                <p className="text-[11px] text-slate-500">
                  {metaAppIdConfigured
                    ? t(
                        "تطبيق Meta مُعد وجاهز! اضغط بالأسفل لاختيار صفحاتك وحسابات إنستجرام المربوطة بها تلقائياً.",
                        "Meta App ID is configured! Click below to authorize your Pages & Instagram accounts."
                      )
                    : t(
                        "لتفعيل زر الدخول المباشر، أضف Meta App ID و App Secret في تبويب (لوحة الإدارة العليا) — أو استخدم الطريقة 2 بالأسفل للربط الفوري الآن في 30 ثانية!",
                        "Add Meta App ID & Secret in Super Admin to enable OAuth redirect, OR use Method 2 below right now in 30 seconds!"
                      )}
                </p>
                <a
                  href="/api/oauth/meta/start"
                  className="inline-flex items-center justify-center w-full py-2.5 rounded-xl font-bold text-xs bg-[#1877F2] text-white hover:opacity-95 transition"
                >
                  f {t("تسجيل الدخول عبر فيسبوك وسحب الصفحات وإنستجرام", "Continue with Facebook & Import Pages + IG")}
                </a>
              </div>

              {/* Method B: Instant Access Token Import (Works in 30s on localhost!) */}
              <form onSubmit={handleSyncMetaPages} className="space-y-3 pt-1">
                <div className="text-xs font-extrabold text-cyan-500">
                  {t(
                    "الطريقة 2 (الأسرع للتجربة الآن على جهازك): الصق User / Page Access Token",
                    "Method 2 (Instant on localhost): Paste Meta User or Page Access Token"
                  )}
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  {t(
                    "افتح Meta Graph API Explorer، اختر صلاحيات (pages_show_list, pages_manage_posts, pages_read_engagement, pages_messaging, instagram_basic, instagram_content_publish, instagram_manage_comments) والصق التوكن هنا ليسحب النظام كل صفحاتك وحسابات إنستجرام المربوطة بها فوراً!",
                    "Generate a token in Meta Graph API Explorer with pages & instagram permissions and paste it here to import all your real Pages & IG Business accounts automatically!"
                  )}
                </p>
                <input
                  type="password"
                  required
                  value={metaAccessToken}
                  onChange={(e) => setMetaAccessToken(e.target.value)}
                  placeholder="EAAGm0PX4ZCpsBA..."
                  className="w-full px-3.5 py-2.5 rounded-xl font-mono text-xs border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                />
                <select
                  value={metaBotId}
                  onChange={(e) => setMetaBotId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl text-xs font-bold border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                >
                  {bots.map((b) => (
                    <option key={b.id} value={b.id}>
                      🤖 ربط الرسائل الخاصة ببوت: {b.name}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl font-bold text-xs bg-blue-600 text-white hover:bg-blue-500 cursor-pointer"
                >
                  🔄 {t("سحب وربط صفحات فيسبوك وإنستجرام الفعلية الآن", "Fetch & Connect Real FB Pages + Instagram Now")}
                </button>
              </form>
            </div>

            {/* Card 2: Real Telegram Bot in 15 Seconds */}
            <div className="p-6 rounded-3xl border border-sky-500/35 bg-white dark:bg-slate-900 flex flex-col justify-between space-y-4">
              <form onSubmit={handleConnectTelegram} className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-extrabold text-base text-sky-500">
                    ✈️ {t("ربط بوت تيليجرام حقيقي في 15 ثانية (@BotFather)", "Connect Real Telegram Bot (@BotFather)")}
                  </h3>
                  <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500">
                    Instant Live
                  </span>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">
                  {t(
                    "انسخ التوكن من @BotFather في تيليجرام والصقه هنا. بمجرد الربط وتفعيل (المراقبة التلقائية) بالأعلى، أرسل أي رسالة لبوتك من موبايلك وسيرد عليك البوت الذكي من قاعدة المعرفة فوراً!",
                    "Paste your @BotFather token below. Turn on Auto-Watch above and message your bot from your phone to watch real AI RAG replies!"
                  )}
                </p>

                <div>
                  <label className="block text-xs font-bold mb-1">
                    Telegram Bot HTTP API Token
                  </label>
                  <input
                    type="password"
                    required
                    value={tgBotToken}
                    onChange={(e) => setTgBotToken(e.target.value)}
                    placeholder="7123456789:AAH..."
                    className="w-full px-3.5 py-2.5 rounded-xl font-mono text-xs border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">
                    {t("البوت الذكي المسؤول عن الرد:", "Linked Global AI Bot:")}
                  </label>
                  <select
                    value={tgLinkedBotId}
                    onChange={(e) => setTgLinkedBotId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl text-xs font-bold border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  >
                    {bots.map((b) => (
                      <option key={b.id} value={b.id}>
                        🤖 {b.name}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl font-bold text-xs bg-sky-500 text-white hover:bg-sky-400 cursor-pointer"
                >
                  ✈️ {t("التحقق من التوكن وربط بوت تيليجرام فعلياً", "Verify & Connect Live Telegram Bot")}
                </button>
              </form>

              {/* Export Leads Box */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <div className="text-xs font-extrabold">
                    {t("العملاء الملتقطون:", "Captured Leads:")} {leads.length}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {t("من التعليقات والرسائل الحقيقية", "From real comments & chats")}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={exportLeadsCsv}
                  className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-emerald-500/15 text-emerald-500 cursor-pointer"
                >
                  ⬇ CSV
                </button>
              </div>
            </div>
          </div>

          {/* Connected Social Accounts List */}
          <div className="p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
            <h3 className="font-extrabold text-base">
              {t("الصفحات والحسابات المربوطة حالياً", "Connected Pages & Accounts")} ({accounts.length})
            </h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {accounts.map((a) => {
                const isLive =
                  a.mode === "live_meta" || a.mode === "live_telegram";
                return (
                  <div
                    key={a.id}
                    className={`p-4 rounded-2xl border flex flex-col justify-between gap-2.5 ${
                      isLive
                        ? "border-emerald-500/40 bg-emerald-500/5"
                        : "border-slate-200 dark:border-slate-800"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-blue-500/15 text-blue-500">
                          {a.platform}
                        </span>
                        <span
                          className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                            isLive
                              ? "bg-emerald-500 text-white"
                              : "bg-slate-200 dark:bg-slate-800 text-slate-500"
                          }`}
                        >
                          {isLive ? "🟢 LIVE API" : "DEMO"}
                        </span>
                      </div>
                      <div className="font-extrabold text-sm mt-2">{a.name}</div>
                      <div className="text-xs text-slate-500 font-mono">
                        {a.handle} • {a.followersCount.toLocaleString()} متابع
                      </div>
                    </div>
                    <div className="flex justify-between items-center pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                      <span className="text-emerald-500 font-bold">
                        {a.engagement7d}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onAction({
                            action: "delete_social_account",
                            accountId: a.id,
                          })
                        }
                        className="text-rose-500 font-bold hover:underline cursor-pointer"
                      >
                        {t("فصل", "Remove")}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}

      {/* TAB 1: COMMENT SENSORS */}
      {tab === "sensors" ? (
        <div className="grid lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleCreateSensor}
            className="lg:col-span-5 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3.5 h-fit"
          >
            <h3 className="font-extrabold text-base text-blue-500">
              + {t("إنشاء مستشعر تعليقات (يرد علناً + خاص فعلياً على الصفحات الحية!)", "Create Live Comment Sensor")}
            </h3>
            <div>
              <label className="block text-xs font-bold mb-1">
                {t("اسم المستشعر", "Sensor Name")}
              </label>
              <input
                type="text"
                required
                value={snsName}
                onChange={(e) => setSnsName(e.target.value)}
                placeholder={t("مثال: مستشعر الرد على الأسعار", "e.g. Pricing Inquiry Sensor")}
                className="w-full px-3 py-2 rounded-xl text-sm border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">
                {t("اختر الصفحة / حساب إنستجرام المربوط:", "Select Connected FB Page / IG Account:")}
              </label>
              <select
                value={snsTargetAccId}
                onChange={(e) => setSnsTargetAccId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl text-xs font-bold border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              >
                {fbAndIgAccounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.platform.toUpperCase()} — {acc.name} (
                    {acc.mode === "live_meta" ? "🟢 LIVE" : "DEMO"})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">
                {t("الكلمات المفتاحية (بفواصل)", "Trigger Keywords")}
              </label>
              <input
                type="text"
                value={snsKeywords}
                onChange={(e) => setSnsKeywords(e.target.value)}
                className="w-full px-3 py-2 rounded-xl text-xs border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
              <label className="flex items-center gap-2 text-xs mt-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={snsMatchAll}
                  onChange={(e) => setSnsMatchAll(e.target.checked)}
                  className="accent-blue-500"
                />
                <span>{t("الرد على جميع التعليقات بدون شرط كلمة مفتاحية", "Reply to ALL comments")}</span>
              </label>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">
                {t("الردود العامة المتنوعة تحت التعليق (سطر لكل رد)", "Public Comment Replies (1 per line)")}
              </label>
              <textarea
                rows={3}
                value={snsPublicReplies}
                onChange={(e) => setSnsPublicReplies(e.target.value)}
                className="w-full px-3 py-2 rounded-xl text-xs border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">
                {t("الرسالة الخاصة التلقائية (Meta Private Reply — تدعم {{name}})", "Instant Private DM (supports {{name}})")}
              </label>
              <textarea
                rows={3}
                value={snsPrivateDm}
                onChange={(e) => setSnsPrivateDm(e.target.value)}
                className="w-full px-3 py-2 rounded-xl text-xs border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl font-bold text-sm bg-blue-600 text-white hover:bg-blue-500 cursor-pointer"
            >
              {t("حفظ وتفعيل المستشعر", "Activate Comment Sensor")}
            </button>
          </form>

          <div className="lg:col-span-7 space-y-4">
            {sensors.length > 0 ? (
              <div className="p-4 rounded-3xl border border-blue-500/30 bg-blue-500/5 space-y-2.5">
                <div className="font-extrabold text-xs text-blue-500">
                  🧪 {t("اختبار محاكاة سريع (أو اضغط «فحص والرد الفعلي الآن» بالأعلى لفحص تعليقات فيسبوك وإنستجرام الحقيقية!)", "Quick Simulation Tester (or use Sync & Reply Now above for live FB/IG comments!)")}
                </div>
                <div className="grid sm:grid-cols-3 gap-2">
                  <select
                    value={testSensorId || sensors[0].id}
                    onChange={(e) => setTestSensorId(e.target.value)}
                    className="px-2.5 py-1.5 rounded-xl text-xs font-bold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  >
                    {sensors.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={testCommenter}
                    onChange={(e) => setTestCommenter(e.target.value)}
                    className="px-2.5 py-1.5 rounded-xl text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                  <input
                    type="text"
                    value={testCommentText}
                    onChange={(e) => setTestCommentText(e.target.value)}
                    className="px-2.5 py-1.5 rounded-xl text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onAction({
                      action: "simulate_sensor_comment",
                      sensorId: testSensorId || sensors[0].id,
                      commenterName: testCommenter,
                      commentText: testCommentText,
                    })
                  }
                  className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-blue-600 text-white cursor-pointer"
                >
                  ⚡ {t("تجربة محاكاة", "Simulate")}
                </button>
              </div>
            ) : null}

            {sensors.map((s) => (
              <div
                key={s.id}
                className="p-5 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-blue-500/15 text-blue-500 me-2">
                      {s.platform}
                    </span>
                    <span className="font-extrabold text-sm">{s.name}</span>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {s.pageName} • {s.matchAllComments ? "جميع التعليقات" : s.keywords.join(" ، ")}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onAction({ action: "toggle_sensor", sensorId: s.id })
                      }
                      className="text-xs font-bold text-emerald-500 cursor-pointer"
                    >
                      {s.active ? t("نشط", "Active") : t("متوقف", "Paused")}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onAction({ action: "delete_sensor", sensorId: s.id })
                      }
                      className="text-xs font-bold text-rose-500 cursor-pointer"
                    >
                      {t("حذف", "Delete")}
                    </button>
                  </div>
                </div>
                {s.recentLogs[0] ? (
                  <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-950 text-xs space-y-1">
                    <div className="font-bold text-emerald-500">
                      ✓ {s.recentLogs[0].commenterName} ({s.recentLogs[0].timestamp})
                    </div>
                    <div>«{s.recentLogs[0].commentText}» → {s.recentLogs[0].publicReplySent}</div>
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* TAB 2: REAL AI SOCIAL POSTER */}
      {tab === "poster" ? (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4 h-fit">
            <h3 className="font-extrabold text-base flex items-center gap-2 text-cyan-500">
              <CalendarSendIcon className="w-5 h-5" />
              <span>{t("النشر الفعلي المباشر على صفحاتك المربوطة", "Publish Live to Connected Pages & Channels")}</span>
            </h3>

            {/* AI Copywriter */}
            <div className="p-3.5 rounded-2xl bg-cyan-500/10 border border-cyan-500/25 space-y-2">
              <div className="text-xs font-extrabold text-cyan-500 flex items-center gap-1.5">
                <SparklesIcon className="w-4 h-4" />
                <span>{t("توليد المنشور بالذكاء الاصطناعي:", "AI Post Copywriter:")}</span>
              </div>
              <input
                type="text"
                value={aiTopic}
                onChange={(e) => setAiTopic(e.target.value)}
                placeholder={t("موضوع الإعلان...", "Offer topic...")}
                className="w-full px-3 py-2 rounded-xl text-xs border border-cyan-500/30 bg-white dark:bg-slate-950"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={aiTone}
                  onChange={(e) =>
                    setAiTone(e.target.value as "sales" | "engaging" | "professional")
                  }
                  className="px-2.5 py-1.5 rounded-xl text-xs font-bold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value="sales">{t("بيعي مقنع", "Sales")}</option>
                  <option value="engaging">{t("تفاعلي", "Engaging")}</option>
                  <option value="professional">{t("رسمي", "Formal")}</option>
                </select>
                <input
                  type="text"
                  value={aiTriggerKw}
                  onChange={(e) => setAiTriggerKw(e.target.value)}
                  placeholder="تفاصيل"
                  className="px-2.5 py-1.5 rounded-xl text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <button
                type="button"
                disabled={aiGenerating}
                onClick={handleGenerateAiCopy}
                className="w-full py-2 rounded-xl text-xs font-extrabold bg-gradient-to-r from-cyan-500 to-blue-600 text-white cursor-pointer"
              >
                {aiGenerating ? t("جاري التوليد...", "Generating...") : t("✨ توليد بالذكاء الاصطناعي", "✨ Generate with AI")}
              </button>
            </div>

            {/* Select Target Connected Accounts */}
            <div>
              <label className="block text-xs font-bold mb-1.5">
                {t("اختر الحسابات المراد النشر الفعلي عليها:", "Target Connected Accounts:")}
              </label>
              <div className="space-y-1.5 max-h-36 overflow-y-auto">
                {accounts.map((acc) => {
                  const checked = selectedAccountIds.includes(acc.id);
                  const isLive =
                    acc.mode === "live_meta" || acc.mode === "live_telegram";
                  return (
                    <label
                      key={acc.id}
                      className="flex items-center justify-between p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-xs cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setSelectedAccountIds((prev) =>
                              checked
                                ? prev.filter((x) => x !== acc.id)
                                : [...prev, acc.id]
                            )
                          }
                          className="accent-cyan-500"
                        />
                        <span className="font-bold">
                          {acc.platform.toUpperCase()} — {acc.name}
                        </span>
                      </div>
                      <span
                        className={`text-[10px] font-extrabold ${
                          isLive ? "text-emerald-500" : "text-slate-400"
                        }`}
                      >
                        {isLive ? "🟢 LIVE" : "DEMO"}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            <textarea
              rows={4}
              value={postContent}
              onChange={(e) => setPostContent(e.target.value)}
              placeholder={t("نص المنشور...", "Post text...")}
              className="w-full px-3 py-2 rounded-xl text-sm border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            />

            <input
              type="text"
              value={postHashtags}
              onChange={(e) => setPostHashtags(e.target.value)}
              placeholder="#هاشتاجات"
              className="w-full px-3 py-2 rounded-xl text-xs border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            />

            <div>
              <label className="block text-xs font-bold mb-1">
                {t("رابط صورة مباشر HTTPS (إلزامي لإنستجرام، واختياري لفيسبوك وتيليجرام)", "Direct HTTPS Image URL (Required for IG Graph API)")}
              </label>
              <input
                type="url"
                value={postImageUrl}
                onChange={(e) => setPostImageUrl(e.target.value)}
                placeholder="https://images.unsplash.com/..."
                className="w-full px-3 py-2 rounded-xl font-mono text-xs border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">
                {t("معرف قناة تيليجرام عند النشر على تيليجرام (مثال: @mychannel)", "Telegram Channel @username / chat_id (if posting to TG)")}
              </label>
              <input
                type="text"
                value={postTgChatId}
                onChange={(e) => setPostTgChatId(e.target.value)}
                placeholder="@my_channel"
                className="w-full px-3 py-2 rounded-xl font-mono text-xs border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleSavePost(true)}
                className="py-2.5 rounded-xl font-bold text-xs bg-emerald-600 text-white hover:bg-emerald-500 cursor-pointer"
              >
                🚀 {t("انشر الآن فعلياً", "Publish Live Now")}
              </button>
              <button
                type="button"
                onClick={() => handleSavePost(false)}
                className="py-2.5 rounded-xl font-bold text-xs bg-blue-600 text-white hover:bg-blue-500 cursor-pointer"
              >
                📅 {t("جدولة المنشور", "Schedule")}
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            {posts.map((p) => (
              <div
                key={p.id}
                className="p-5 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <div className="flex gap-1.5">
                    {p.platforms.map((pl) => (
                      <span
                        key={pl}
                        className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-blue-500/15 text-blue-500"
                      >
                        {pl}
                      </span>
                    ))}
                    {p.externalPostIds && p.externalPostIds.length > 0 ? (
                      <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-emerald-500 text-white">
                        LIVE GRAPH ID: {p.externalPostIds.join(", ")}
                      </span>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    onClick={() => onAction({ action: "delete_post", postId: p.id })}
                    className="text-xs font-bold text-rose-500 cursor-pointer"
                  >
                    {t("حذف", "Delete")}
                  </button>
                </div>
                <p className="text-sm whitespace-pre-line">{p.content}</p>
                {p.hashtags ? (
                  <div className="text-xs text-cyan-500">{p.hashtags}</div>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
