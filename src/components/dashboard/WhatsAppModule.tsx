"use client";

import React, { useEffect, useState } from "react";
import { usePreferences } from "@/components/providers/AppPreferencesProvider";
import { WhatsAppIcon, CheckIcon } from "@/components/ui/Icons";
import type {
  Bot,
  WhatsAppCampaign,
  WhatsAppChannel,
  WhatsAppTemplate,
} from "@/types/platform";

interface WhatsAppModuleProps {
  channels: WhatsAppChannel[];
  templates: WhatsAppTemplate[];
  campaigns: WhatsAppCampaign[];
  bots: Bot[];
  points: number;
  maxChannels: number;
  onAction: (payload: Record<string, unknown>) => Promise<boolean>;
  onRefreshWorkspace: () => Promise<void>;
}

export function WhatsAppModule({
  channels,
  templates,
  campaigns,
  bots,
  points,
  maxChannels,
  onAction,
  onRefreshWorkspace,
}: WhatsAppModuleProps) {
  const { t } = usePreferences();
  const [tab, setTab] = useState<
    "qr_link" | "campaigns" | "channels" | "templates" | "checker"
  >("qr_link");

  // Real QR Linking State
  const [qrLabel, setQrLabel] = useState("واتساب المبيعات المباشر (موبايلي)");
  const [qrBotId, setQrBotId] = useState(bots[0]?.id || "");
  const [activeQrChannelId, setActiveQrChannelId] = useState<string>(
    channels.find((c) => c.mode === "qr_baileys")?.id || ""
  );
  const [qrStatus, setQrStatus] = useState<string>("disconnected");
  const [qrImage, setQrImage] = useState<string | null>(null);
  const [qrPhone, setQrPhone] = useState<string | null>(null);
  const [qrError, setQrError] = useState<string | null>(null);
  const [qrStarting, setQrStarting] = useState(false);

  // Poll QR status every 2.5s while starting or qr_ready
  useEffect(() => {
    if (!activeQrChannelId) return;
    let cancelled = false;

    async function poll() {
      try {
        const res = await fetch(
          `/api/whatsapp-qr?channelId=${encodeURIComponent(activeQrChannelId)}`
        );
        if (!res.ok || cancelled) return;
        const data = await res.json();
        if (cancelled) return;
        setQrStatus(data.status || "disconnected");
        setQrImage(data.qrDataUrl || null);
        setQrPhone(data.connectedPhone || null);
        setQrError(data.lastError || null);

        if (data.status === "connected") {
          onRefreshWorkspace();
        }
      } catch {
        // ignore transient poll errors
      }
    }

    poll();
    const timer = setInterval(poll, 2500);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [activeQrChannelId, onRefreshWorkspace]);

  async function handleStartRealQr(forceNew = false) {
    setQrStarting(true);
    setQrError(null);
    try {
      const res = await fetch("/api/whatsapp-qr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "start_qr",
          channelId: forceNew ? activeQrChannelId : "",
          name: qrLabel,
          linkedBotId: qrBotId || null,
          forceNew,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setQrError(data.error || "تعذر بدء جلسة QR");
      } else {
        setActiveQrChannelId(data.channelId);
        setQrStatus(data.status);
        setQrImage(data.qrDataUrl || null);
        await onRefreshWorkspace();
      }
    } catch {
      setQrError("تعذر الاتصال بخدمة واتساب QR");
    } finally {
      setQrStarting(false);
    }
  }

  async function handleDisconnectQr(chId: string) {
    await fetch("/api/whatsapp-qr", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "disconnect_qr", channelId: chId }),
    });
    setQrStatus("disconnected");
    setQrImage(null);
    await onRefreshWorkspace();
  }

  // Campaign Form
  const [cmpName, setCmpName] = useState("");
  const [cmpChannelId, setCmpChannelId] = useState(channels[0]?.id || "");
  const [cmpTemplateId, setCmpTemplateId] = useState("");
  const [cmpCustomMsg, setCmpCustomMsg] = useState("");
  const [cmpNumbers, setCmpNumbers] = useState("");
  const [cmpRate, setCmpRate] = useState(30);
  const [cmpTrackingUrl, setCmpTrackingUrl] = useState("https://nx.link/offer");
  const [cmpSchedule, setCmpSchedule] = useState("");

  // Official Meta Cloud API Channel Form
  const [chName, setChName] = useState("");
  const [chMode, setChMode] = useState<"live_meta" | "sandbox">("live_meta");
  const [chPhone, setChPhone] = useState("");
  const [chPhoneId, setChPhoneId] = useState("");
  const [chWabaId, setChWabaId] = useState("");
  const [chToken, setChToken] = useState("");
  const [chVerifyToken, setChVerifyToken] = useState("nexus_webhook_verify_2027");
  const [chBotId, setChBotId] = useState(bots[0]?.id || "");

  // Template Form
  const [tplName, setTplName] = useState("");
  const [tplCategory, setTplCategory] = useState<"MARKETING" | "UTILITY">("MARKETING");
  const [tplHeader, setTplHeader] = useState("عرض حصري لعملائنا المميزين");
  const [tplBody, setTplBody] = useState(
    "مرحباً {{1}} 👋\nاستفد الآن من خصم 30% لفترة محدودة على باقاتنا السنوية!"
  );
  const [tplFooter, setTplFooter] = useState("لإلغاء الاشتراك أرسل توقف");
  const [tplBtnText, setTplBtnText] = useState("احصل على العرض الآن");
  const [tplBtnUrl, setTplBtnUrl] = useState("https://nx.link/offer");

  // Real WhatsApp Number Exist Checker
  const qrChannels = channels.filter((c) => c.mode === "qr_baileys");
  const [checkerChannelId, setCheckerChannelId] = useState(
    qrChannels[0]?.id || ""
  );
  const [checkerInput, setCheckerInput] = useState(
    "+201013828689\n+201098765432"
  );
  const [checkerLoading, setCheckerLoading] = useState(false);
  const [checkerResults, setCheckerResults] = useState<
    { number: string; valid: boolean; modeLabel: string }[]
  >([]);

  const webhookUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/api/webhooks/meta`
      : "https://your-domain.com/api/webhooks/meta";

  async function handleLaunchCampaign(e: React.FormEvent) {
    e.preventDefault();
    if (!cmpName.trim()) return;
    const ok = await onAction({
      action: "launch_wa_campaign",
      name: cmpName,
      channelId: cmpChannelId || channels[0]?.id,
      templateId: cmpTemplateId || null,
      customMessage: cmpCustomMsg,
      recipientsRaw: cmpNumbers,
      ratePerMinute: cmpRate,
      trackingUrl: cmpTrackingUrl,
      scheduledAt: cmpSchedule || null,
    });
    if (ok) {
      setCmpName("");
    }
  }

  async function handleCreateChannel(e: React.FormEvent) {
    e.preventDefault();
    const ok = await onAction({
      action: "create_wa_channel",
      name: chName,
      phoneNumber: chPhone,
      mode: chMode,
      phoneNumberId: chPhoneId,
      wabaId: chWabaId,
      accessToken: chToken,
      verifyToken: chVerifyToken,
      linkedBotId: chBotId || null,
    });
    if (ok) {
      setChName("");
      setChPhone("");
      setChPhoneId("");
      setChToken("");
    }
  }

  async function handleCreateTemplate(e: React.FormEvent) {
    e.preventDefault();
    if (!tplName.trim() || !tplBody.trim()) return;
    const ok = await onAction({
      action: "create_wa_template",
      name: tplName,
      category: tplCategory,
      headerText: tplHeader,
      bodyText: tplBody,
      footerText: tplFooter,
      buttonText: tplBtnText,
      buttonUrl: tplBtnUrl,
    });
    if (ok) setTplName("");
  }

  async function runNumberExistChecker() {
    const lines = checkerInput
      .split(/[\n,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (lines.length === 0) return;

    const targetQrId = checkerChannelId || qrChannels[0]?.id;
    if (targetQrId) {
      setCheckerLoading(true);
      try {
        const res = await fetch("/api/whatsapp-qr", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "check_real_numbers",
            channelId: targetQrId,
            numbers: lines,
          }),
        });
        const data = await res.json();
        if (res.ok && Array.isArray(data.results)) {
          setCheckerResults(
            data.results.map((r: { number: string; exists: boolean }) => ({
              number: r.number,
              valid: r.exists,
              modeLabel: "تم الفحص فعلياً على خوادم واتساب Live",
            }))
          );
          setCheckerLoading(false);
          return;
        }
      } catch {
        // fallback below
      }
      setCheckerLoading(false);
    }

    // Format fallback if no live QR session is connected yet
    setCheckerResults(
      lines.map((num) => {
        const digits = num.replace(/[^\d]/g, "");
        return {
          number: num,
          valid: digits.length >= 10 && digits.length <= 15,
          modeLabel: "فحص صيغة دولية (اربط QR للفحص الحقيقي على خوادم واتساب)",
        };
      })
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold flex items-center gap-2.5">
            <WhatsAppIcon className="w-7 h-7 text-emerald-500" />
            <span>
              {t(
                "منظومة واتساب الحقيقية (ربط QR الفوري + Meta Cloud API)",
                "Live WhatsApp Suite (Instant QR Pairing + Meta Cloud API)"
              )}
            </span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {t(
              `القنوات المربوطة: ${channels.length} / ${maxChannels} • رصيد النقاط: ${points.toLocaleString()} نقطة`,
              `Connected Channels: ${channels.length} / ${maxChannels} • Points: ${points.toLocaleString()}`
            )}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            {
              id: "qr_link" as const,
              ar: "📱 ربط رقمك بمسح QR (فوري)",
              en: "📱 Scan QR (Instant Live)",
            },
            {
              id: "channels" as const,
              ar: "🔗 Meta Cloud API الرسمي",
              en: "🔗 Official Meta Cloud API",
            },
            {
              id: "campaigns" as const,
              ar: "🚀 إرسال حملة حقيقية",
              en: "🚀 Send Live Campaign",
            },
            {
              id: "templates" as const,
              ar: "📝 القوالب",
              en: "📝 Templates",
            },
            {
              id: "checker" as const,
              ar: "✅ فاحص الأرقام الفعلي",
              en: "✅ Real Number Checker",
            },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                tab === item.id
                  ? "bg-emerald-600 text-white shadow-md shadow-emerald-500/20"
                  : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
              }`}
            >
              {t(item.ar, item.en)}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 0: INSTANT REAL WHATSAPP QR PAIRING */}
      {tab === "qr_link" ? (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 p-6 rounded-3xl border border-emerald-500/40 bg-white dark:bg-slate-900 space-y-4 h-fit shadow-sm">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold bg-emerald-500/15 text-emerald-500">
              ⚡ {t("يعمل فوراً بدون حساب مطور Meta وبدون دومين خارجي!", "Works right now on localhost — zero Meta setup required!")}
            </div>
            <h3 className="font-extrabold text-lg">
              {t(
                "اربط رقم واتساب الحقيقي من موبايلك في 10 ثوانٍ",
                "Link Your Real WhatsApp Phone via QR Code"
              )}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {t(
                "بمجرد مسح الـ QR من تطبيق واتساب في هاتفك (الأجهزة المرتبطة ← ربط جهاز)، سيقوم البوت الذكي بالرد الفعلي على أي شخص يراسلك، ويمكنك إرسال حملات حقيقية وفحص الأرقام مباشرة!",
                "Open WhatsApp on your phone -> Linked Devices -> Link a Device -> Scan the QR code. Your AI RAG Bot will immediately reply to real incoming messages and send real campaigns!"
              )}
            </p>

            <div>
              <label className="block text-xs font-bold mb-1">
                {t("اسم القناة التعريفي", "Channel Label")}
              </label>
              <input
                type="text"
                value={qrLabel}
                onChange={(e) => setQrLabel(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl text-sm border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">
                {t("البوت الذكي المسؤول عن الرد التلقائي على الرسائل الواردة:", "Global AI Bot for Auto-Replies:")}
              </label>
              <select
                value={qrBotId}
                onChange={(e) => setQrBotId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl text-xs font-bold border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              >
                <option value="">
                  {t("بدون رد تلقائي (استقبال وإرسال يدوي وحملات فقط)", "No Auto-Reply (Campaigns & Inbox Only)")}
                </option>
                {bots.map((b) => (
                  <option key={b.id} value={b.id}>
                    🤖 {b.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              disabled={qrStarting}
              onClick={() => handleStartRealQr(false)}
              className="w-full py-3 rounded-xl font-extrabold text-sm bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/25 hover:opacity-95 cursor-pointer disabled:opacity-50"
            >
              {qrStarting
                ? t("جاري الاتصال بخوادم واتساب وتوليد الـ QR...", "Connecting to WhatsApp servers...")
                : t("📱 توليد كود QR لربط رقمي الحقيقي الآن", "📱 Generate Live WhatsApp QR Code")}
            </button>
          </div>

          <div className="lg:col-span-7 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col items-center justify-center min-h-[360px] text-center space-y-4">
            {qrError ? (
              <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-bold max-w-md">
                {qrError}
              </div>
            ) : null}

            {qrStatus === "connected" ? (
              <div className="space-y-3 max-w-md">
                <div className="w-16 h-16 mx-auto rounded-full bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
                  <CheckIcon className="w-9 h-9" />
                </div>
                <h4 className="text-xl font-extrabold text-emerald-500">
                  {t("تم ربط رقم واتساب فعلياً بنجاح! 🎉", "Real WhatsApp Connected Live! 🎉")}
                </h4>
                <p className="text-sm font-mono font-bold">
                  {qrPhone || t("جلسة نشطة ومربوطة", "Active Session")}
                </p>
                <p className="text-xs text-slate-500 leading-relaxed">
                  {t(
                    "جرب الآن: أرسل أي رسالة من هاتف آخر إلى هذا الرقم، وستجد البوت الذكي يرد عليها تلقائياً وتظهر المحادثة حية داخل (صندوق الوارد الموحد)!",
                    "Try it now: send a message from another phone to this number and watch your AI Bot reply on real WhatsApp!"
                  )}
                </p>
                <div className="flex justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setTab("campaigns")}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white cursor-pointer"
                  >
                    🚀 {t("إرسال رسالة / حملة حقيقية الآن", "Send Real Broadcast Now")}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDisconnectQr(activeQrChannelId)}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-500/15 text-rose-500 cursor-pointer"
                  >
                    {t("تسجيل خروج وفصل الرقم", "Logout WhatsApp")}
                  </button>
                </div>
              </div>
            ) : qrImage ? (
              <div className="space-y-3">
                <div className="text-sm font-extrabold text-emerald-500 animate-pulse">
                  {t("امسح هذا الكود الآن من تطبيق واتساب في موبايلك:", "Scan this QR code now with WhatsApp on your phone:")}
                </div>
                <div className="p-4 rounded-3xl bg-white shadow-xl inline-block border-4 border-emerald-500">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={qrImage}
                    alt="WhatsApp Live Pairing QR"
                    className="w-64 h-64 object-contain"
                  />
                </div>
                <div className="text-xs text-slate-500">
                  {t(
                    "واتساب ← القائمة (⋮) أو الإعدادات ← الأجهزة المرتبطة ← ربط جهاز",
                    "WhatsApp -> Settings -> Linked Devices -> Link a Device"
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleStartRealQr(true)}
                  className="text-xs font-bold text-cyan-500 hover:underline cursor-pointer"
                >
                  🔄 {t("تحديث كود QR", "Refresh QR Code")}
                </button>
              </div>
            ) : qrStatus === "starting" ? (
              <div className="text-sm font-bold text-emerald-500 animate-pulse">
                {t(
                  "جاري تهيئة جلسة تشفير واتساب وتوليد كود QR خلال ثوانٍ...",
                  "Initializing encrypted WhatsApp session & generating QR..."
                )}
              </div>
            ) : (
              <div className="space-y-2 max-w-sm text-slate-500">
                <WhatsAppIcon className="w-12 h-12 mx-auto text-emerald-500/60" />
                <div className="font-bold text-sm text-slate-700 dark:text-slate-200">
                  {t("اضغط على زر (توليد كود QR) على اليمين للبدء", "Click Generate Live WhatsApp QR Code to start")}
                </div>
                <p className="text-xs">
                  {t(
                    "يدعم واتساب العادي وواتساب الأعمال (WhatsApp Business) على أندرويد وآيفون.",
                    "Supports both personal WhatsApp and WhatsApp Business on iOS & Android."
                  )}
                </p>
              </div>
            )}
          </div>
        </div>
      ) : null}

      {/* TAB 1: MASS CAMPAIGNS (SUPPORTS REAL QR & REAL META CLOUD!) */}
      {tab === "campaigns" ? (
        <div className="grid lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleLaunchCampaign}
            className="lg:col-span-5 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3.5 h-fit"
          >
            <h3 className="font-extrabold text-base text-emerald-500">
              + {t("إطلاق حملة واتساب (ترسل فعلياً عند اختيار قناة QR أو Meta Live!)", "Launch Live WhatsApp Broadcast")}
            </h3>

            <div>
              <label className="block text-xs font-bold mb-1">
                {t("اسم الحملة", "Campaign Name")}
              </label>
              <input
                type="text"
                required
                value={cmpName}
                onChange={(e) => setCmpName(e.target.value)}
                placeholder={t("مثال: تجربة إرسال فعلي لرقمي", "e.g. Live Test Broadcast")}
                className="w-full px-3 py-2 rounded-xl text-sm border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">
                  {t("قناة الإرسال", "Sender Channel")}
                </label>
                <select
                  value={cmpChannelId}
                  onChange={(e) => setCmpChannelId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl text-xs font-bold border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                >
                  {channels.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} (
                      {c.mode === "qr_baileys"
                        ? "📱 مباشر QR"
                        : c.mode === "live_meta"
                          ? "☁️ Meta Live"
                          : "محاكاة"}
                      )
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">
                  {t("قالب أو رسالة حرة", "Template / Custom")}
                </label>
                <select
                  value={cmpTemplateId}
                  onChange={(e) => setCmpTemplateId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl text-xs font-bold border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                >
                  <option value="">{t("رسالة نصية مخصصة", "Custom Text Message")}</option>
                  {templates.map((tp) => (
                    <option key={tp.id} value={tp.id}>
                      {tp.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {!cmpTemplateId ? (
              <div>
                <label className="block text-xs font-bold mb-1">
                  {t("نص الرسالة التي ستصل لهاتف العميل", "Message Body")}
                </label>
                <textarea
                  rows={3}
                  required
                  value={cmpCustomMsg}
                  onChange={(e) => setCmpCustomMsg(e.target.value)}
                  placeholder={t(
                    "أهلاً بك! هذه رسالة حقيقية مرسلة من منصتنا التسويقية الذكية 🚀",
                    "Hello! Real WhatsApp message sent from NexusTasks 🚀"
                  )}
                  className="w-full px-3 py-2 rounded-xl text-sm border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                />
              </div>
            ) : null}

            <div>
              <label className="block text-xs font-bold mb-1">
                {t(
                  "الأرقام المستهدفة بكود الدولة (رقم في كل سطر، مثال: 201012345678)",
                  "Target Phone Numbers with Country Code (1 per line)"
                )}
              </label>
              <textarea
                rows={3}
                required
                value={cmpNumbers}
                onChange={(e) => setCmpNumbers(e.target.value)}
                placeholder={"201012345678\n966501234567"}
                className="w-full px-3 py-2 rounded-xl font-mono text-xs border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">
                  {t(`معدل الأمان (${cmpRate} رسالة/دقيقة)`, `Safe Rate (${cmpRate}/min)`)}
                </label>
                <input
                  type="number"
                  min={5}
                  max={300}
                  value={cmpRate}
                  onChange={(e) => setCmpRate(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl text-xs border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">
                  {t("جدولة لوقت لاحق (اختياري)", "Schedule (optional)")}
                </label>
                <input
                  type="datetime-local"
                  value={cmpSchedule}
                  onChange={(e) => setCmpSchedule(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl text-xs border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl font-bold text-sm bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/20 hover:opacity-95 cursor-pointer"
            >
              {t("إرسال الحملة الآن", "Send Campaign Now")}
            </button>
          </form>

          <div className="lg:col-span-7 space-y-4">
            {campaigns.map((c) => (
              <div
                key={c.id}
                className="p-5 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-extrabold text-base">{c.name}</h4>
                      {c.isLiveDelivery ? (
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-500 text-white">
                          LIVE REAL DELIVERY
                        </span>
                      ) : null}
                    </div>
                    <span className="text-xs text-slate-500 font-mono">
                      ⚡ {c.ratePerMinute} msg/min
                    </span>
                  </div>
                  <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-emerald-500/15 text-emerald-500">
                    {c.status === "completed" ? t("مكتملة", "Sent") : t("مجدولة", "Scheduled")}
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-2.5 text-center">
                  <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-950">
                    <div className="text-base font-extrabold">{c.recipientsCount}</div>
                    <div className="text-[11px] text-slate-500">{t("المستهدفون", "Targets")}</div>
                  </div>
                  <div className="p-2.5 rounded-2xl bg-emerald-500/10">
                    <div className="text-base font-extrabold text-emerald-500">{c.deliveredCount}</div>
                    <div className="text-[11px] text-slate-500">{t("تم الإرسال", "Delivered")}</div>
                  </div>
                  <div className="p-2.5 rounded-2xl bg-cyan-500/10">
                    <div className="text-base font-extrabold text-cyan-500">{c.readCount}</div>
                    <div className="text-[11px] text-slate-500">{t("القراءة", "Read")}</div>
                  </div>
                  <div className="p-2.5 rounded-2xl bg-rose-500/10">
                    <div className="text-base font-extrabold text-rose-500">{c.failedCount}</div>
                    <div className="text-[11px] text-slate-500">{t("فشل", "Failed")}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* TAB 2: META TEMPLATES */}
      {tab === "templates" ? (
        <div className="grid lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleCreateTemplate}
            className="lg:col-span-5 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3.5 h-fit"
          >
            <h3 className="font-extrabold text-base text-emerald-500">
              + {t("تصميم قالب رسالة واتساب تفاعلي", "Design WhatsApp Message Template")}
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={tplName}
                onChange={(e) => setTplName(e.target.value)}
                placeholder="vip_offer_ar"
                className="px-3 py-2 rounded-xl font-mono text-xs border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
              <select
                value={tplCategory}
                onChange={(e) =>
                  setTplCategory(e.target.value as "MARKETING" | "UTILITY")
                }
                className="px-3 py-2 rounded-xl text-xs font-bold border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              >
                <option value="MARKETING">MARKETING</option>
                <option value="UTILITY">UTILITY</option>
              </select>
            </div>
            <input
              type="text"
              value={tplHeader}
              onChange={(e) => setTplHeader(e.target.value)}
              placeholder={t("العنوان (Header)", "Header")}
              className="w-full px-3 py-2 rounded-xl text-sm border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            />
            <textarea
              rows={4}
              required
              value={tplBody}
              onChange={(e) => setTplBody(e.target.value)}
              className="w-full px-3 py-2 rounded-xl text-sm border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                value={tplBtnText}
                onChange={(e) => setTplBtnText(e.target.value)}
                placeholder={t("نص الزر", "Button label")}
                className="px-3 py-2 rounded-xl text-xs border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
              <input
                type="text"
                value={tplBtnUrl}
                onChange={(e) => setTplBtnUrl(e.target.value)}
                placeholder="https://..."
                className="px-3 py-2 rounded-xl font-mono text-xs border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl font-bold text-sm bg-emerald-600 text-white hover:bg-emerald-500 cursor-pointer"
            >
              {t("حفظ القالب", "Save Template")}
            </button>
          </form>

          <div className="lg:col-span-7 grid sm:grid-cols-2 gap-4 h-fit">
            {templates.map((tp) => (
              <div
                key={tp.id}
                className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-emerald-500">
                      {tp.name}
                    </span>
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500">
                      {tp.status}
                    </span>
                  </div>
                  {tp.headerText ? (
                    <div className="font-bold text-sm">{tp.headerText}</div>
                  ) : null}
                  <p className="text-xs text-slate-600 dark:text-slate-300 whitespace-pre-line">
                    {tp.bodyText}
                  </p>
                </div>
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-between text-xs">
                  <span className="text-cyan-500">{tp.buttonText || "—"}</span>
                  <button
                    type="button"
                    onClick={() =>
                      onAction({ action: "delete_wa_template", templateId: tp.id })
                    }
                    className="text-rose-500 font-bold cursor-pointer"
                  >
                    {t("حذف", "Delete")}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* TAB 3: OFFICIAL WHATSAPP META CLOUD API + WEBHOOK INFO */}
      {tab === "channels" ? (
        <div className="grid lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleCreateChannel}
            className="lg:col-span-5 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3.5 h-fit"
          >
            <h3 className="font-extrabold text-base text-emerald-500">
              ☁️ {t("ربط رقم WhatsApp Meta Cloud API الرسمي (يتحقق فعلياً من Meta!)", "Connect Official Meta Cloud API (Live Graph Verification!)")}
            </h3>

            {/* Ready Webhook Config Box for Meta Developer Console */}
            <div className="p-3.5 rounded-2xl bg-cyan-500/10 border border-cyan-500/25 text-xs space-y-1.5">
              <div className="font-extrabold text-cyan-600 dark:text-cyan-400">
                🔗 {t("بيانات الـ Webhook الجاهزة للصق في لوحة مطوري Meta:", "Webhook Endpoint for Meta Developer Dashboard:")}
              </div>
              <div className="font-mono text-[11px] break-all bg-white dark:bg-slate-950 p-2 rounded-lg border border-slate-200 dark:border-slate-800">
                Callback URL: {webhookUrl}
              </div>
              <div className="font-mono text-[11px] bg-white dark:bg-slate-950 p-2 rounded-lg border border-slate-200 dark:border-slate-800">
                Verify Token: {chVerifyToken}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">
                {t("وضع الاتصال", "Connection Type")}
              </label>
              <select
                value={chMode}
                onChange={(e) =>
                  setChMode(e.target.value as "live_meta" | "sandbox")
                }
                className="w-full px-3 py-2 rounded-xl text-xs font-bold border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              >
                <option value="live_meta">
                  ☁️ ربط رسمي حقيقي — Meta Graph API v21.0
                </option>
                <option value="sandbox">🧪 قناة محاكاة للتجربة</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">
                {t("اسم القناة (اختياري — يُسحب تلقائياً من Meta)", "Channel Label")}
              </label>
              <input
                type="text"
                value={chName}
                onChange={(e) => setChName(e.target.value)}
                placeholder="WhatsApp Cloud Official"
                className="w-full px-3 py-2 rounded-xl text-sm border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>

            {chMode === "live_meta" ? (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold mb-1">
                    Phone Number ID (من لوحة WhatsApp API Setup)
                  </label>
                  <input
                    type="text"
                    required
                    value={chPhoneId}
                    onChange={(e) => setChPhoneId(e.target.value)}
                    placeholder="109283746510293"
                    className="w-full px-3 py-2 rounded-xl font-mono text-xs border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">
                    WhatsApp Business Account ID (WABA ID)
                  </label>
                  <input
                    type="text"
                    value={chWabaId}
                    onChange={(e) => setChWabaId(e.target.value)}
                    placeholder="998172635481920"
                    className="w-full px-3 py-2 rounded-xl font-mono text-xs border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">
                    Permanent Access Token
                  </label>
                  <input
                    type="password"
                    required
                    value={chToken}
                    onChange={(e) => setChToken(e.target.value)}
                    placeholder="EAAGm0PX4ZCpsBA..."
                    className="w-full px-3 py-2 rounded-xl font-mono text-xs border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">
                    Webhook Verify Token
                  </label>
                  <input
                    type="text"
                    value={chVerifyToken}
                    onChange={(e) => setChVerifyToken(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl font-mono text-xs border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  />
                </div>
              </div>
            ) : (
              <input
                type="text"
                value={chPhone}
                onChange={(e) => setChPhone(e.target.value)}
                placeholder="+20 100 000 0000"
                className="w-full px-3 py-2 rounded-xl font-mono text-xs border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            )}

            <div>
              <label className="block text-xs font-bold mb-1">
                {t("البوت الذكي المربوط:", "Linked AI Bot:")}
              </label>
              <select
                value={chBotId}
                onChange={(e) => setChBotId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl text-xs font-bold border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              >
                <option value="">{t("بدون بوت تلقائي", "No Auto-Bot")}</option>
                {bots.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl font-bold text-sm bg-emerald-600 text-white hover:bg-emerald-500 cursor-pointer"
            >
              {chMode === "live_meta"
                ? t("التحقق من Meta API وربط الرقم فعلياً", "Verify with Meta & Connect Live")
                : t("إضافة قناة المحاكاة", "Add Sandbox Channel")}
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3.5">
            {channels.map((ch) => {
              const linkedBot = bots.find((b) => b.id === ch.linkedBotId);
              return (
                <div
                  key={ch.id}
                  className="p-5 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-2.5 h-2.5 rounded-full ${
                          ch.status === "connected"
                            ? "bg-emerald-500"
                            : "bg-amber-500"
                        }`}
                      />
                      <h4 className="font-extrabold text-base">{ch.name}</h4>
                      <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500">
                        {ch.mode === "qr_baileys"
                          ? "📱 LIVE QR"
                          : ch.mode === "live_meta"
                            ? "☁️ LIVE META API"
                            : "SANDBOX"}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 font-mono">
                      {ch.phoneNumber} • {ch.dailyLimit} •{" "}
                      {ch.messagesSent.toLocaleString()} {t("رسالة", "sent")}
                    </div>
                    <div className="text-xs text-cyan-500 font-semibold">
                      🤖 {linkedBot ? linkedBot.name : t("بدون بوت مربوط", "No linked bot")}
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    {ch.mode === "live_meta" && ch.wabaId ? (
                      <button
                        type="button"
                        onClick={() =>
                          onAction({
                            action: "sync_meta_templates",
                            channelId: ch.id,
                          })
                        }
                        className="px-3 py-1.5 rounded-xl text-xs font-bold bg-cyan-500/15 text-cyan-500 cursor-pointer"
                      >
                        🔄 {t("سحب قوالب Meta", "Sync Templates")}
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() =>
                        onAction({ action: "delete_wa_channel", channelId: ch.id })
                      }
                      className="text-xs font-bold text-rose-500 hover:underline cursor-pointer"
                    >
                      {t("حذف / فصل", "Remove")}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* TAB 4: REAL WHATSAPP NUMBER EXIST CHECKER */}
      {tab === "checker" ? (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
            <h3 className="font-extrabold text-base text-emerald-500">
              {t("فاحص وجود الأرقام فعلياً على واتساب (Real Exist Checker)", "Live WhatsApp Account Existence Checker")}
            </h3>
            {qrChannels.length > 0 ? (
              <div>
                <label className="block text-xs font-bold mb-1">
                  {t("الفحص عبر هاتفك المربوط بـ QR:", "Check via Linked QR Phone:")}
                </label>
                <select
                  value={checkerChannelId || qrChannels[0].id}
                  onChange={(e) => setCheckerChannelId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl text-xs font-bold border border-emerald-500/40 bg-emerald-500/5"
                >
                  {qrChannels.map((q) => (
                    <option key={q.id} value={q.id}>
                      📱 {q.name} ({q.phoneNumber})
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-600 dark:text-amber-400">
                {t(
                  "نصيحة: اربط رقمك من تبويب (ربط رقمك بمسح QR) ليفحص النظام الأرقام فعلياً على خوادم واتساب بدقة 100%!",
                  "Tip: Pair your phone in the Scan QR tab to check real WhatsApp registration on WhatsApp servers!"
                )}
              </div>
            )}

            <textarea
              rows={6}
              value={checkerInput}
              onChange={(e) => setCheckerInput(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl font-mono text-xs border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            />
            <button
              type="button"
              disabled={checkerLoading}
              onClick={runNumberExistChecker}
              className="w-full py-2.5 rounded-xl font-bold text-sm bg-emerald-600 text-white hover:bg-emerald-500 cursor-pointer"
            >
              {checkerLoading
                ? t("جاري الفحص الفعلي على خوادم واتساب...", "Checking WhatsApp servers...")
                : t("فحص الأرقام الآن", "Check Numbers Now")}
            </button>
          </div>

          <div className="lg:col-span-7 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
            <h4 className="font-bold text-sm">
              {t("نتائج الفحص:", "Results:")} ({checkerResults.length})
            </h4>
            <div className="space-y-2">
              {checkerResults.map((r, i) => (
                <div
                  key={i}
                  className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <span className="font-mono font-bold">{r.number}</span>
                  <span className="text-[11px] text-slate-400">{r.modeLabel}</span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full font-bold ${
                      r.valid
                        ? "bg-emerald-500/15 text-emerald-500"
                        : "bg-rose-500/15 text-rose-500"
                    }`}
                  >
                    {r.valid
                      ? t("✓ مسجل على واتساب", "✓ Active on WhatsApp")
                      : t("✕ غير موجود على واتساب", "✕ Not on WhatsApp")}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
