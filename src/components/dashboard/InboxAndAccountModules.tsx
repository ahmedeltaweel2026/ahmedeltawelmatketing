"use client";

import React, { useState } from "react";
import { usePreferences } from "@/components/providers/AppPreferencesProvider";
import {
  InboxIcon,
  SendIcon,
  TicketIcon,
  ShieldIcon,
  WhatsAppIcon,
  UsersIcon,
} from "@/components/ui/Icons";
import type {
  BillingDuration,
  Coupon,
  InboxConversation,
  PlanTier,
  PlatformSettings,
  User,
} from "@/types/platform";

/* ==================== 1. UNIFIED LIVE INBOX ==================== */
export function UnifiedInboxView({
  conversations,
  onAction,
}: {
  conversations: InboxConversation[];
  onAction: (payload: Record<string, unknown>) => Promise<boolean>;
}) {
  const { t } = usePreferences();
  const [selectedId, setSelectedId] = useState(conversations[0]?.id || "");
  const [replyText, setReplyText] = useState("");
  const [incomingSimText, setIncomingSimText] = useState("");

  const activeConv =
    conversations.find((c) => c.id === selectedId) || conversations[0];

  async function sendAgentReply(e: React.FormEvent) {
    e.preventDefault();
    if (!activeConv || !replyText.trim()) return;
    const ok = await onAction({
      action: "send_inbox_reply",
      conversationId: activeConv.id,
      text: replyText,
    });
    if (ok) setReplyText("");
  }

  async function simulateCustomerMessage() {
    const msg =
      incomingSimText.trim() ||
      "لو سمحت إيه مواعيد العمل وإزاي أحجز معاينة مجانية؟";
    if (!activeConv) return;
    const ok = await onAction({
      action: "send_inbox_reply",
      conversationId: activeConv.id,
      text: msg,
      asContactSimulation: true,
    });
    if (ok) setIncomingSimText("");
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-2xl font-extrabold flex items-center gap-2.5">
          <InboxIcon className="w-7 h-7 text-purple-500" />
          <span>
            {t(
              "صندوق الوارد الموحد (واتساب + ماسنجر + إنستجرام + تيليجرام)",
              "Unified Omni-Channel Live Inbox"
            )}
          </span>
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          {t(
            "تابع جميع محادثات العملاء، أو أوقف البوت مؤقتاً في أي محادثة للتدخل البشري المباشر.",
            "Monitor every customer conversation across channels with 1-click AI Bot / Human Agent handover."
          )}
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-5 h-[560px]">
        {/* Left Conversations List */}
        <div className="lg:col-span-4 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-y-auto p-3 space-y-2">
          {conversations.map((c) => {
            const isSel = activeConv?.id === c.id;
            return (
              <div
                key={c.id}
                onClick={() => setSelectedId(c.id)}
                className={`p-3.5 rounded-2xl border transition cursor-pointer space-y-1.5 ${
                  isSel
                    ? "border-cyan-500 bg-cyan-500/10"
                    : "border-transparent hover:bg-slate-100 dark:hover:bg-slate-800/70"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm">{c.contactName}</span>
                  <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800">
                    {c.platform}
                  </span>
                </div>
                <div className="text-xs text-slate-500 line-clamp-1">
                  {c.messages[c.messages.length - 1]?.text}
                </div>
                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-slate-400">{c.lastMessageAt}</span>
                  <span
                    className={`font-bold ${
                      c.botAutoReply ? "text-emerald-500" : "text-amber-500"
                    }`}
                  >
                    {c.botAutoReply
                      ? t("🤖 رد البوت مفعّل", "🤖 AI Auto")
                      : t("👤 موظف بشري", "👤 Human Mode")}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right Chat Thread */}
        {activeConv ? (
          <div className="lg:col-span-8 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-extrabold text-sm">
                  {activeConv.contactName}{" "}
                  <span className="text-xs font-mono text-slate-400">
                    ({activeConv.contactHandle})
                  </span>
                </div>
                <div className="text-[11px] text-slate-500">
                  {activeConv.channelName} • {activeConv.tags.join(" ، ")}
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  onAction({
                    action: "toggle_inbox_bot",
                    conversationId: activeConv.id,
                  })
                }
                className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                  activeConv.botAutoReply
                    ? "bg-emerald-500/15 text-emerald-500 border border-emerald-500/30"
                    : "bg-amber-500/15 text-amber-500 border border-amber-500/30"
                }`}
              >
                {activeConv.botAutoReply
                  ? t("🤖 الرد الذكي يعمل (اضغط للتدخل البشري)", "🤖 AI Auto-Reply ON (Click for Human)")
                  : t("👤 وضع الموظف البشري (اضغط لتشغيل البوت)", "👤 Human Takeover (Click for AI Bot)")}
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/70 dark:bg-slate-950/60">
              {activeConv.messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col ${
                    m.sender === "contact" ? "items-start" : "items-end"
                  }`}
                >
                  <div
                    className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm whitespace-pre-line leading-relaxed ${
                      m.sender === "contact"
                        ? "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                        : m.sender === "bot"
                          ? "bg-gradient-to-r from-cyan-600 to-blue-600 text-white"
                          : "bg-emerald-600 text-white"
                    }`}
                  >
                    {m.text}
                  </div>
                  <span className="text-[10px] text-slate-400 mt-1">
                    {m.sender === "contact"
                      ? activeConv.contactName
                      : m.sender === "bot"
                        ? `🤖 ${m.providerMeta || "AI Bot"}`
                        : "👤 موظف المبيعات"}{" "}
                    • {m.timestamp}
                  </span>
                </div>
              ))}
            </div>

            {/* Simulate incoming customer msg bar + agent reply bar */}
            <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2 bg-white dark:bg-slate-900">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={incomingSimText}
                  onChange={(e) => setIncomingSimText(e.target.value)}
                  placeholder={t(
                    "اختبار: حاكِ رسالة واردة من هذا العميل لترى رد البوت التلقائي...",
                    "Test: Simulate an incoming customer message..."
                  )}
                  className="flex-1 px-3 py-1.5 rounded-xl text-xs border border-dashed border-cyan-500/40 bg-cyan-500/5"
                />
                <button
                  type="button"
                  onClick={simulateCustomerMessage}
                  className="px-3 py-1.5 rounded-xl text-xs font-bold bg-cyan-500/15 text-cyan-600 dark:text-cyan-300 hover:bg-cyan-500/25 cursor-pointer"
                >
                  ⚡ {t("محاكاة رسالة عميل", "Simulate Incoming")}
                </button>
              </div>

              <form onSubmit={sendAgentReply} className="flex items-center gap-2">
                <input
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder={t("اكتب ردك المباشر كموظف مبيعات...", "Write a direct human agent reply...")}
                  className="flex-1 px-3.5 py-2.5 rounded-xl text-sm border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl font-bold text-sm bg-emerald-600 text-white hover:bg-emerald-500 flex items-center gap-1.5 cursor-pointer"
                >
                  <SendIcon className="w-4 h-4" />
                  <span>{t("إرسال", "Reply")}</span>
                </button>
              </form>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

/* ==================== 2. COUPON BILLING & API KEYS SETTINGS ==================== */
export function BillingAndSettingsView({
  user,
  settings,
  botsCount,
  channelsCount,
  sensorsCount,
  onAction,
}: {
  user: User;
  settings: PlatformSettings;
  botsCount: number;
  channelsCount: number;
  sensorsCount: number;
  onAction: (payload: Record<string, unknown>) => Promise<boolean>;
}) {
  const { t } = usePreferences();
  const [couponInput, setCouponInput] = useState("");
  const [name, setName] = useState(user.name);
  const [businessName, setBusinessName] = useState(user.businessName);
  const [phone, setPhone] = useState(user.phone);
  const [geminiKey, setGeminiKey] = useState(user.geminiApiKey || "");
  const [openaiKey, setOpenaiKey] = useState(user.openaiApiKey || "");

  async function handleRedeem(e: React.FormEvent) {
    e.preventDefault();
    if (!couponInput.trim()) return;
    const ok = await onAction({
      action: "redeem_coupon",
      code: couponInput,
    });
    if (ok) setCouponInput("");
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    await onAction({
      action: "update_profile",
      name,
      businessName,
      phone,
      geminiApiKey: geminiKey,
      openaiApiKey: openaiKey,
    });
  }

  return (
    <div className="grid lg:grid-cols-12 gap-6">
      {/* Subscription & Coupon Card */}
      <div className="lg:col-span-5 space-y-5">
        <div className="p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">
              {t("الباقة الحالية وصلاحية الاشتراك", "Active Membership")}
            </span>
            <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-gradient-to-r from-cyan-500 to-blue-600 text-white">
              {user.plan} Plan
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950">
              <div className="text-xl font-extrabold text-cyan-500">
                {user.points.toLocaleString()}
              </div>
              <div className="text-[11px] text-slate-500">
                {t("رصيد النقاط المتاح", "Available Points")}
              </div>
            </div>
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950">
              <div className="text-base font-extrabold text-emerald-500 font-mono">
                {user.expiresAt}
              </div>
              <div className="text-[11px] text-slate-500">
                {t("تاريخ انتهاء الصلاحية", "Expiry Date")}
              </div>
            </div>
          </div>

          <div className="space-y-2.5 text-xs pt-2">
            <div>
              <div className="flex justify-between mb-1 font-semibold">
                <span>Global AI Bots</span>
                <span>
                  {botsCount} / {user.maxBots}
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-cyan-500"
                  style={{
                    width: `${Math.min(100, (botsCount / Math.max(1, user.maxBots)) * 100)}%`,
                  }}
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between mb-1 font-semibold">
                <span>{t("قنوات واتساب", "WhatsApp Channels")}</span>
                <span>
                  {channelsCount} / {user.maxChannels}
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-emerald-500"
                  style={{
                    width: `${Math.min(100, (channelsCount / Math.max(1, user.maxChannels)) * 100)}%`,
                  }}
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between mb-1 font-semibold">
                <span>{t("مستشعرات التعليقات", "Comment Sensors")}</span>
                <span>
                  {sensorsCount} / {user.maxSensors}
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-blue-500"
                  style={{
                    width: `${Math.min(100, (sensorsCount / Math.max(1, user.maxSensors)) * 100)}%`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleRedeem}
          className="p-6 rounded-3xl border border-emerald-500/30 bg-emerald-500/5 space-y-3.5"
        >
          <h3 className="font-extrabold text-base text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
            <TicketIcon className="w-5 h-5" />
            <span>{t("شحن كود كوبون / ترقية وتجديد الباقة", "Redeem Activation / Upgrade Coupon")}</span>
          </h3>
          <input
            type="text"
            required
            value={couponInput}
            onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
            placeholder="VIP-POINTS-50K"
            className="w-full px-3.5 py-2.5 rounded-xl font-mono text-sm font-bold border border-emerald-500/40 bg-white dark:bg-slate-950"
          />
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl font-bold text-sm bg-emerald-600 text-white hover:bg-emerald-500 cursor-pointer"
          >
            {t("تفعيل الكوبون وإضافة النقاط فوراً", "Redeem Coupon Now")}
          </button>
          <a
            href={`https://wa.me/${settings.salesWhatsapp}?text=${encodeURIComponent(
              `مرحباً، أرغب في تجديد/ترقية حسابي (${user.email}) وشراء كود كوبون جديد.`
            )}`}
            target="_blank"
            rel="noreferrer"
            className="w-full py-2.5 rounded-xl font-bold text-xs border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center gap-1.5 hover:bg-emerald-500/10"
          >
            <WhatsAppIcon className="w-4 h-4" />
            <span>{t("طلب كود تجديد من المبيعات عبر واتساب", "Order Renewal Code via WhatsApp")}</span>
          </a>
        </form>
      </div>

      {/* Profile & Gemini/OpenAI API Keys */}
      <form
        onSubmit={handleSaveProfile}
        className="lg:col-span-7 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4 h-fit"
      >
        <h3 className="font-extrabold text-lg">
          {t("إعدادات النشاط ومفاتيح الذكاء الاصطناعي (Gemini / OpenAI)", "Workspace Profile & AI Provider API Keys")}
        </h3>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold mb-1">
              {t("الاسم", "Full Name")}
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl text-sm border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">
              {t("اسم النشاط التجاري", "Business Name")}
            </label>
            <input
              type="text"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl text-sm border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold mb-1">
            {t("رقم الهاتف / الواتساب", "Phone / WhatsApp")}
          </label>
          <input
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl text-sm font-mono border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          />
        </div>

        <div className="p-4 rounded-2xl bg-cyan-500/5 border border-cyan-500/25 space-y-3">
          <div className="text-xs font-extrabold text-cyan-500">
            🔑 {t("ربط مفاتيح الذكاء الاصطناعي السحابية المباشرة (اختياري):", "Live Cloud AI API Keys (Optional — uses built-in RAG engine if blank):")}
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">
              Google Gemini API Key (`@google/genai` — `gemini-3.5-flash-lite` / `gemini-4-hydrogen`)
            </label>
            <input
              type="password"
              value={geminiKey}
              onChange={(e) => setGeminiKey(e.target.value)}
              placeholder="AIzaSy..."
              className="w-full px-3.5 py-2 rounded-xl font-mono text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">
              OpenAI API Key (`gpt-4o-mini`)
            </label>
            <input
              type="password"
              value={openaiKey}
              onChange={(e) => setOpenaiKey(e.target.value)}
              placeholder="sk-..."
              className="w-full px-3.5 py-2 rounded-xl font-mono text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
        </div>

        <button
          type="submit"
          className="px-6 py-2.5 rounded-xl font-bold text-sm bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow cursor-pointer"
        >
          {t("حفظ الإعدادات ومفاتيح الـ API", "Save Profile & API Keys")}
        </button>
      </form>
    </div>
  );
}

/* ==================== 3. SUPER ADMIN PANEL ==================== */
export function SuperAdminView({
  users,
  coupons,
  settings,
  onAction,
}: {
  users: User[];
  coupons: Coupon[];
  settings: PlatformSettings;
  onAction: (payload: Record<string, unknown>) => Promise<boolean>;
}) {
  const { t } = usePreferences();

  // Coupon Generator State
  const [cpnCode, setCpnCode] = useState("");
  const [cpnPlan, setCpnPlan] = useState<PlanTier>("Basic");
  const [cpnDuration, setCpnDuration] = useState<BillingDuration>("6m");
  const [cpnPoints, setCpnPoints] = useState(80000);
  const [cpnMaxUses, setCpnMaxUses] = useState(1);
  const [cpnNote, setCpnNote] = useState("");

  // Platform Settings State
  const [brandAr, setBrandAr] = useState(settings.brandNameAr);
  const [brandEn, setBrandEn] = useState(settings.brandNameEn);
  const [salesWa, setSalesWa] = useState(settings.salesWhatsapp);
  const [egpRate, setEgpRate] = useState(settings.currencyRates.EGP);
  const [metaAppId, setMetaAppId] = useState(settings.metaAppId || "");
  const [metaAppSecret, setMetaAppSecret] = useState(settings.metaAppSecret || "");
  const [metaVerifyToken, setMetaVerifyToken] = useState(
    settings.metaWebhookVerifyToken || "nexus_webhook_verify_2027"
  );
  const [publicBaseUrl, setPublicBaseUrl] = useState(
    settings.publicBaseUrl || ""
  );

  async function handleGenerateCoupon(e: React.FormEvent) {
    e.preventDefault();
    const ok = await onAction({
      action: "admin_create_coupon",
      code: cpnCode,
      plan: cpnPlan,
      duration: cpnDuration,
      bonusPoints: cpnPoints,
      maxUses: cpnMaxUses,
      note: cpnNote,
    });
    if (ok) {
      setCpnCode("");
      setCpnNote("");
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-extrabold flex items-center gap-2.5">
          <ShieldIcon className="w-7 h-7 text-amber-500" />
          <span>
            {t(
              "لوحة تحكم الإدارة العليا (Super Admin — الكوبونات والمشتركون والأسعار)",
              "Super Admin Control Center"
            )}
          </span>
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          {t(
            "أنشئ أكواد التفعيل لإرسالها لعملائك عبر واتساب، وعدّل رقم مبيعات المنصة وأسعار الصرف وأرصدة المشتركين.",
            "Generate activation coupons for WhatsApp sales, manage subscriber tiers/points, and configure platform branding."
          )}
        </p>
      </div>

      {/* Row 1: Coupon Generator + Active Coupons */}
      <div className="grid lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleGenerateCoupon}
          className="lg:col-span-5 p-6 rounded-3xl border border-amber-500/30 bg-white dark:bg-slate-900 space-y-3.5 h-fit"
        >
          <h3 className="font-extrabold text-base text-amber-500 flex items-center gap-2">
            <TicketIcon className="w-5 h-5" />
            <span>{t("توليد كود كوبون تفعيل جديد", "Generate New Activation Coupon")}</span>
          </h3>

          <div>
            <label className="block text-xs font-bold mb-1">
              {t("كود الكوبون (اتركه فارغاً للتوليد التلقائي)", "Custom Code (leave blank to auto-generate)")}
            </label>
            <input
              type="text"
              value={cpnCode}
              onChange={(e) => setCpnCode(e.target.value.toUpperCase())}
              placeholder="CLIENT-VIP-2027"
              className="w-full px-3 py-2 rounded-xl font-mono text-sm border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold mb-1">
                {t("الباقة", "Package Tier")}
              </label>
              <select
                value={cpnPlan}
                onChange={(e) => {
                  const p = e.target.value as PlanTier;
                  setCpnPlan(p);
                  setCpnPoints(settings.plans[p].points[cpnDuration]);
                }}
                className="w-full px-3 py-2 rounded-xl text-xs font-bold border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              >
                <option value="Lite">Lite (1 Bot)</option>
                <option value="Basic">Basic (3 Bots)</option>
                <option value="Personal">Personal (5 Bots)</option>
                <option value="Company">Company (10 Bots)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">
                {t("مدة الصلاحية", "Validity Duration")}
              </label>
              <select
                value={cpnDuration}
                onChange={(e) => {
                  const d = e.target.value as BillingDuration;
                  setCpnDuration(d);
                  setCpnPoints(settings.plans[cpnPlan].points[d]);
                }}
                className="w-full px-3 py-2 rounded-xl text-xs font-bold border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              >
                <option value="3m">{t("3 شهور", "3 Months")}</option>
                <option value="6m">{t("6 شهور", "6 Months")}</option>
                <option value="1y">{t("سنة كاملة", "1 Year")}</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold mb-1">
                {t("النقاط الممنوحة", "Points Granted")}
              </label>
              <input
                type="number"
                value={cpnPoints}
                onChange={(e) => setCpnPoints(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl text-xs font-mono border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">
                {t("عدد مرات الاستخدام", "Max Redemptions")}
              </label>
              <input
                type="number"
                min={1}
                value={cpnMaxUses}
                onChange={(e) => setCpnMaxUses(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl text-xs font-mono border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">
              {t("ملاحظة (اسم العميل / رقم الدفع)", "Admin Note")}
            </label>
            <input
              type="text"
              value={cpnNote}
              onChange={(e) => setCpnNote(e.target.value)}
              placeholder={t("مثال: اشتراك فودافون كاش — شركة النور", "Vodafone Cash - ElNoor Co.")}
              className="w-full px-3 py-2 rounded-xl text-xs border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            />
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl font-bold text-sm bg-amber-500 text-slate-950 hover:bg-amber-400 cursor-pointer"
          >
            + {t("توليد وحفظ الكوبون الآن", "Create Activation Coupon")}
          </button>
        </form>

        <div className="lg:col-span-7 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
          <h3 className="font-extrabold text-base">
            {t("أكواد الكوبونات الفعالة", "Generated Activation Coupons")} ({coupons.length})
          </h3>
          <div className="space-y-2.5 max-h-[390px] overflow-y-auto">
            {coupons.map((c) => {
              const shareText = `مرحباً بك! إليك كود تفعيل اشتراكك في منصة ${settings.brandNameAr}:\nالكود: ${c.code}\nالباقة: ${c.plan} (${c.duration})\nالنقاط: ${c.bonusPoints.toLocaleString()} نقطة`;
              return (
                <div
                  key={c.id}
                  className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-extrabold text-sm text-amber-500">
                        {c.code}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-500 font-bold">
                        {c.plan} • {c.duration}
                      </span>
                      <span className="text-slate-500">
                        ({c.usedCount}/{c.maxUses} {t("مستخدم", "used")})
                      </span>
                    </div>
                    <div className="text-slate-500 mt-0.5">
                      +{c.bonusPoints.toLocaleString()} pts {c.note ? `• ${c.note}` : ""}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => navigator.clipboard?.writeText(c.code)}
                      className="px-2.5 py-1 rounded-lg bg-slate-200 dark:bg-slate-800 font-bold cursor-pointer"
                    >
                      {t("نسخ", "Copy")}
                    </button>
                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-500 font-bold"
                    >
                      {t("إرسال واتساب", "Send WA")}
                    </a>
                    <button
                      type="button"
                      onClick={() =>
                        onAction({ action: "admin_delete_coupon", couponId: c.id })
                      }
                      className="text-rose-500 font-bold hover:underline cursor-pointer"
                    >
                      {t("حذف", "Delete")}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Row 2: Subscribers Management & Platform Settings */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
          <h3 className="font-extrabold text-base flex items-center gap-2">
            <UsersIcon className="w-5 h-5 text-cyan-500" />
            <span>{t("إدارة المشتركين وشحن النقاط المباشر", "Subscribers & Points Management")}</span>
          </h3>
          <div className="space-y-3">
            {users.map((u) => (
              <div
                key={u.id}
                className="p-4 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div>
                  <div className="font-bold text-sm">
                    {u.name}{" "}
                    <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-500 font-extrabold">
                      {u.plan}
                    </span>
                  </div>
                  <div className="text-slate-500 font-mono">
                    {u.email} • {u.points.toLocaleString()} pts • Exp: {u.expiresAt}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onAction({
                        action: "admin_update_user",
                        targetUserId: u.id,
                        addPoints: 50000,
                      })
                    }
                    className="px-2.5 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-500 font-bold cursor-pointer"
                  >
                    +50K {t("نقطة", "Pts")}
                  </button>
                  <select
                    value={u.plan}
                    onChange={(e) =>
                      onAction({
                        action: "admin_update_user",
                        targetUserId: u.id,
                        plan: e.target.value,
                      })
                    }
                    className="px-2.5 py-1.5 rounded-xl font-bold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  >
                    <option value="Lite">Lite</option>
                    <option value="Basic">Basic</option>
                    <option value="Personal">Personal</option>
                    <option value="Company">Company</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onAction({
              action: "admin_update_settings",
              brandNameAr: brandAr,
              brandNameEn: brandEn,
              salesWhatsapp: salesWa,
              egpRate,
              metaAppId,
              metaAppSecret,
              metaWebhookVerifyToken: metaVerifyToken,
              publicBaseUrl,
            });
          }}
          className="lg:col-span-5 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3.5 h-fit"
        >
          <h3 className="font-extrabold text-base">
            ⚙️ {t("إعدادات الهوية وربط تطبيق Meta الرسمي", "Branding & Meta Developer App Config")}
          </h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold mb-1">
                {t("اسم المنصة (عربي)", "Brand Name (AR)")}
              </label>
              <input
                type="text"
                value={brandAr}
                onChange={(e) => setBrandAr(e.target.value)}
                className="w-full px-3 py-2 rounded-xl text-sm border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">
                {t("اسم المنصة (EN)", "Brand Name (EN)")}
              </label>
              <input
                type="text"
                value={brandEn}
                onChange={(e) => setBrandEn(e.target.value)}
                className="w-full px-3 py-2 rounded-xl text-sm border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold mb-1">
                {t("رقم واتساب المبيعات", "Sales WhatsApp")}
              </label>
              <input
                type="text"
                value={salesWa}
                onChange={(e) => setSalesWa(e.target.value)}
                placeholder="201013828689"
                className="w-full px-3 py-2 rounded-xl font-mono text-xs border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">
                {t("سعر الدولار (EGP)", "USD -> EGP Rate")}
              </label>
              <input
                type="number"
                step="0.05"
                value={egpRate}
                onChange={(e) => setEgpRate(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl font-mono text-xs border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-blue-500/5 border border-blue-500/25 space-y-2.5">
            <div className="text-xs font-extrabold text-blue-500">
              📘 إعدادات تطبيق Meta for Developers (لتفعيل زر الدخول بفيسبوك والـ Webhooks):
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={metaAppId}
                onChange={(e) => setMetaAppId(e.target.value)}
                placeholder="Meta App ID"
                className="px-2.5 py-2 rounded-xl font-mono text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                type="password"
                value={metaAppSecret}
                onChange={(e) => setMetaAppSecret(e.target.value)}
                placeholder="Meta App Secret"
                className="px-2.5 py-2 rounded-xl font-mono text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <input
              type="text"
              value={metaVerifyToken}
              onChange={(e) => setMetaVerifyToken(e.target.value)}
              placeholder="Webhook Verify Token"
              className="w-full px-2.5 py-2 rounded-xl font-mono text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <input
              type="url"
              value={publicBaseUrl}
              onChange={(e) => setPublicBaseUrl(e.target.value)}
              placeholder="Public HTTPS Domain (e.g. https://myapp.vercel.app)"
              className="w-full px-2.5 py-2 rounded-xl font-mono text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl font-bold text-sm bg-cyan-600 text-white hover:bg-cyan-500 cursor-pointer"
          >
            {t("حفظ الإعدادات ومفاتيح Meta", "Save Platform & Meta Settings")}
          </button>
        </form>
      </div>
    </div>
  );
}
