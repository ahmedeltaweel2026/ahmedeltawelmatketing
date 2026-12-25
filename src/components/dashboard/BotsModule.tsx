"use client";

import React, { useState } from "react";
import { usePreferences } from "@/components/providers/AppPreferencesProvider";
import {
  BotIcon,
  SparklesIcon,
  SendIcon,
} from "@/components/ui/Icons";
import type { Bot, PlatformChannel } from "@/types/platform";

interface BotsModuleProps {
  bots: Bot[];
  maxBots: number;
  onAction: (payload: Record<string, unknown>) => Promise<boolean>;
}

interface SimChatMessage {
  id: string;
  role: "user" | "bot";
  text: string;
  providerUsed?: string;
  latencyMs?: number;
  chunks?: { id: string; title: string; snippet: string }[];
  matchedFlowName?: string;
}

export function BotsModule({ bots, maxBots, onAction }: BotsModuleProps) {
  const { t } = usePreferences();
  const [selectedBotId, setSelectedBotId] = useState<string>(bots[0]?.id || "");
  const [subTab, setSubTab] = useState<"simulator" | "ai" | "kb" | "flows">("simulator");
  const [showNewBotModal, setShowNewBotModal] = useState(false);

  // New Bot Form
  const [newBotName, setNewBotName] = useState("");
  const [newBotDesc, setNewBotDesc] = useState("");
  const [newBotPlatforms, setNewBotPlatforms] = useState<PlatformChannel[]>([
    "whatsapp",
    "facebook",
    "telegram",
  ]);

  // Knowledge Base Form
  const [kbTitle, setKbTitle] = useState("");
  const [kbType, setKbType] = useState<"faq" | "document" | "catalog">("faq");
  const [kbTags, setKbTags] = useState("");
  const [kbContent, setKbContent] = useState("");

  // Flow Form
  const [flowName, setFlowName] = useState("");
  const [flowKeywords, setFlowKeywords] = useState("سعر, تفاصيل, عرض");
  const [flowWelcome, setFlowWelcome] = useState("أهلاً بك! اختر القسم المطلوب لنخدمك فوراً:");
  const [flowOptions, setFlowOptions] = useState("الأسعار والباقات, حجز موعد, التحدث مع المبيعات");
  const [flowHandover, setFlowHandover] = useState(true);

  // Simulator State
  const [simInput, setSimInput] = useState("");
  const [simLoading, setSimLoading] = useState(false);
  const [simMessages, setSimMessages] = useState<SimChatMessage[]>([
    {
      id: "init",
      role: "bot",
      text: "أهلاً بك في محاكي الاختبار المباشر (AI Sandbox)! اكتب أي سؤال كما يسأل العميل على واتساب أو ماسنجر لترى الرد وسرعة الاستجابة والمصادر المسترجعة من قاعدة المعرفة.",
      providerUsed: "AI Simulator Ready",
      latencyMs: 15,
    },
  ]);

  const activeBot = bots.find((b) => b.id === selectedBotId) || bots[0];

  // Editable AI config state synced when bot changes
  const [editMode, setEditMode] = useState<Bot["operationMode"]>(
    activeBot?.operationMode || "hybrid"
  );
  const [editProvider, setEditProvider] = useState<Bot["aiProvider"]>(
    activeBot?.aiProvider || "gemini"
  );
  const [editModel, setEditModel] = useState<string>(
    activeBot?.aiModel || "gemini-3.5-flash-lite"
  );
  const [editPersona, setEditPersona] = useState<Bot["persona"]>(
    activeBot?.persona || "sales"
  );
  const [editPrompt, setEditPrompt] = useState<string>(
    activeBot?.systemPrompt || ""
  );
  const [editTemp, setEditTemp] = useState<number>(
    activeBot?.temperature ?? 0.3
  );
  const [editFallback, setEditFallback] = useState<string>(
    activeBot?.fallbackMessage || ""
  );

  function selectBot(bot: Bot) {
    setSelectedBotId(bot.id);
    setEditMode(bot.operationMode);
    setEditProvider(bot.aiProvider);
    setEditModel(bot.aiModel);
    setEditPersona(bot.persona);
    setEditPrompt(bot.systemPrompt);
    setEditTemp(bot.temperature);
    setEditFallback(bot.fallbackMessage);
  }

  function togglePlatformSelection(p: PlatformChannel) {
    setNewBotPlatforms((prev) =>
      prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]
    );
  }

  async function handleCreateBot(e: React.FormEvent) {
    e.preventDefault();
    if (!newBotName.trim()) return;
    const ok = await onAction({
      action: "create_bot",
      name: newBotName,
      description: newBotDesc,
      platforms: newBotPlatforms,
    });
    if (ok) {
      setNewBotName("");
      setNewBotDesc("");
      setShowNewBotModal(false);
    }
  }

  async function handleSaveAiSettings(e: React.FormEvent) {
    e.preventDefault();
    if (!activeBot) return;
    await onAction({
      action: "update_bot_ai",
      botId: activeBot.id,
      operationMode: editMode,
      aiProvider: editProvider,
      aiModel: editModel,
      persona: editPersona,
      systemPrompt: editPrompt,
      temperature: editTemp,
      fallbackMessage: editFallback,
    });
  }

  async function handleAddKnowledge(e: React.FormEvent) {
    e.preventDefault();
    if (!activeBot || !kbTitle.trim() || !kbContent.trim()) return;
    const ok = await onAction({
      action: "add_knowledge_item",
      botId: activeBot.id,
      title: kbTitle,
      type: kbType,
      tags: kbTags,
      content: kbContent,
    });
    if (ok) {
      setKbTitle("");
      setKbTags("");
      setKbContent("");
    }
  }

  async function handleAddFlow(e: React.FormEvent) {
    e.preventDefault();
    if (!activeBot || !flowName.trim()) return;
    const ok = await onAction({
      action: "add_bot_flow",
      botId: activeBot.id,
      name: flowName,
      keywords: flowKeywords,
      welcomeMessage: flowWelcome,
      options: flowOptions,
      enableAiHandover: flowHandover,
    });
    if (ok) {
      setFlowName("");
    }
  }

  async function sendSimulationMessage(customText?: string) {
    const text = (customText ?? simInput).trim();
    if (!text || !activeBot || simLoading) return;

    const userMsg: SimChatMessage = {
      id: `u_${Date.now()}`,
      role: "user",
      text,
    };
    setSimMessages((prev) => [...prev, userMsg]);
    if (!customText) setSimInput("");
    setSimLoading(true);

    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "simulate_bot_chat",
          botId: activeBot.id,
          message: text,
        }),
      });
      const data = await res.json();
      setSimMessages((prev) => [
        ...prev,
        {
          id: `b_${Date.now()}`,
          role: "bot",
          text: data.reply || data.error || "تعذر الحصول على رد",
          providerUsed: data.providerUsed,
          latencyMs: data.latencyMs,
          chunks: data.retrievedChunks,
          matchedFlowName: data.matchedFlowName,
        },
      ]);
    } catch {
      setSimMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: "bot",
          text: "حدث خطأ في الاتصال بمحاكي الذكاء الاصطناعي.",
        },
      ]);
    } finally {
      setSimLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold flex items-center gap-2.5">
            <BotIcon className="w-7 h-7 text-cyan-500" />
            <span>
              {t(
                "البوتات الموحدة والذكاء الاصطناعي (Global AI Bots)",
                "Global AI Bots & RAG Automation"
              )}
            </span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {t(
              `البوتات النشطة: ${bots.length} من أصل ${maxBots} مسموح بها في باقتك — كل بوت يربط واتساب وفيسبوك وتيليجرام وإنستجرام بقاعدة معرفة واحدة.`,
              `Active Bots: ${bots.length} / ${maxBots} allowed in your tier — connect WA, FB, TG, and IG to one RAG brain.`
            )}
          </p>
        </div>

        <button
          onClick={() => setShowNewBotModal((v) => !v)}
          className="px-4 py-2.5 rounded-xl font-bold text-sm text-white bg-gradient-to-r from-cyan-500 to-blue-600 shadow-lg shadow-cyan-500/20 hover:opacity-95 transition cursor-pointer"
        >
          + {t("إنشاء جلوبال بوت جديد", "Create New Global Bot")}
        </button>
      </div>

      {/* Create Bot Drawer/Card */}
      {showNewBotModal ? (
        <form
          onSubmit={handleCreateBot}
          className="p-5 rounded-2xl border border-cyan-500/40 bg-white dark:bg-slate-900 shadow-lg space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-base text-cyan-500">
              {t("إعداد جلوبال بوت جديد متعدد المنصات", "Configure New Multi-Channel Global Bot")}
            </h3>
            <button
              type="button"
              onClick={() => setShowNewBotModal(false)}
              className="text-xs text-slate-400 hover:text-rose-500 cursor-pointer"
            >
              {t("إغلاق ✕", "Close ✕")}
            </button>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1">
                {t("اسم البوت", "Bot Name")}
              </label>
              <input
                type="text"
                required
                value={newBotName}
                onChange={(e) => setNewBotName(e.target.value)}
                placeholder={t("مثال: بوت مبيعات العيادة الطبية", "e.g. Medical Clinic Sales Bot")}
                className="w-full px-3.5 py-2 rounded-xl text-sm border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">
                {t("وصف الوظيفة", "Description")}
              </label>
              <input
                type="text"
                value={newBotDesc}
                onChange={(e) => setNewBotDesc(e.target.value)}
                placeholder={t("حجز الكشوفات والرد على الأسعار والمواعيد", "Answers pricing and books appointments")}
                className="w-full px-3.5 py-2 rounded-xl text-sm border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold mb-2">
              {t("المنصات المتصلة بهذا البوت:", "Connected Platforms:")}
            </label>
            <div className="flex flex-wrap gap-2">
              {(["whatsapp", "facebook", "telegram", "instagram"] as PlatformChannel[]).map(
                (p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => togglePlatformSelection(p)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                      newBotPlatforms.includes(p)
                        ? "border-cyan-500 bg-cyan-500/15 text-cyan-500"
                        : "border-slate-300 dark:border-slate-700 text-slate-500"
                    }`}
                  >
                    {p.toUpperCase()}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-sm font-bold bg-cyan-600 text-white hover:bg-cyan-500 cursor-pointer"
            >
              {t("حفظ وتفعيل البوت", "Save & Activate Bot")}
            </button>
          </div>
        </form>
      ) : null}

      {/* Bots Selector Row */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {bots.map((bot) => {
          const isSelected = activeBot?.id === bot.id;
          return (
            <div
              key={bot.id}
              onClick={() => selectBot(bot)}
              className={`p-4 rounded-2xl border transition cursor-pointer flex flex-col justify-between gap-3 ${
                isSelected
                  ? "border-cyan-500 bg-cyan-500/5 dark:bg-cyan-500/10 shadow-md"
                  : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700"
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-bold text-sm leading-snug">{bot.name}</h3>
                  <span
                    className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full shrink-0 ${
                      bot.status === "active"
                        ? "bg-emerald-500/15 text-emerald-500"
                        : "bg-amber-500/15 text-amber-500"
                    }`}
                  >
                    {bot.status === "active" ? t("نشط", "Active") : t("متوقف", "Paused")}
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                  {bot.description}
                </p>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="flex flex-wrap gap-1.5">
                  {bot.platforms.map((pl) => (
                    <span
                      key={pl}
                      className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                    >
                      {pl}
                    </span>
                  ))}
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-500">
                    {bot.knowledgeItems.length} RAG Docs
                  </span>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>
                    {bot.subscribersCount.toLocaleString()} {t("مشترك", "subs")} •{" "}
                    {bot.messagesHandled.toLocaleString()} {t("رد ذكي", "replies")}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onAction({ action: "toggle_bot_status", botId: bot.id });
                      }}
                      className="text-xs font-bold text-amber-500 hover:underline cursor-pointer"
                    >
                      {bot.status === "active" ? t("إيقاف", "Pause") : t("تشغيل", "Resume")}
                    </button>
                    {bots.length > 1 ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onAction({ action: "delete_bot", botId: bot.id });
                        }}
                        className="text-xs font-bold text-rose-500 hover:underline cursor-pointer"
                      >
                        {t("حذف", "Delete")}
                      </button>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Active Bot Workspace Tabs */}
      {activeBot ? (
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-sm">
          <div className="flex flex-wrap items-center gap-2 p-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50">
            {[
              {
                id: "simulator" as const,
                labelAr: "🧪 محاكي الاختبار المباشر (AI Sandbox)",
                labelEn: "🧪 Live AI Simulator",
              },
              {
                id: "kb" as const,
                labelAr: `📚 قاعدة المعرفة RAG (${activeBot.knowledgeItems.length})`,
                labelEn: `📚 RAG Knowledge Base (${activeBot.knowledgeItems.length})`,
              },
              {
                id: "flows" as const,
                labelAr: `🔀 مسارات المحادثة (${activeBot.flows.length})`,
                labelEn: `🔀 ChatFlows (${activeBot.flows.length})`,
              },
              {
                id: "ai" as const,
                labelAr: "⚙️ إعدادات المحرك والشخصية",
                labelEn: "⚙️ AI Engine & Persona",
              },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setSubTab(tab.id)}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                  subTab === tab.id
                    ? "bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800"
                }`}
              >
                {t(tab.labelAr, tab.labelEn)}
              </button>
            ))}
          </div>

          <div className="p-6">
            {/* SUBTAB 1: LIVE AI SIMULATOR */}
            {subTab === "simulator" ? (
              <div className="grid lg:grid-cols-12 gap-6">
                <div className="lg:col-span-8 flex flex-col h-[460px] rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                      <span className="font-bold text-sm">{activeBot.name}</span>
                    </div>
                    <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-500">
                      Mode: {activeBot.operationMode.toUpperCase()} • {activeBot.aiProvider.toUpperCase()}
                    </span>
                  </div>

                  <div className="flex-1 overflow-y-auto p-4 space-y-3">
                    {simMessages.map((m) => (
                      <div
                        key={m.id}
                        className={`flex flex-col ${
                          m.role === "user" ? "items-end" : "items-start"
                        }`}
                      >
                        <div
                          className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm whitespace-pre-line leading-relaxed ${
                            m.role === "user"
                              ? "bg-gradient-to-r from-cyan-500 to-blue-600 text-white"
                              : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100"
                          }`}
                        >
                          {m.text}
                        </div>

                        {m.role === "bot" && (m.providerUsed || m.chunks?.length) ? (
                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px] text-slate-500">
                            {m.providerUsed ? (
                              <span className="px-2 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800 font-semibold">
                                ⚡ {m.providerUsed} ({m.latencyMs}ms)
                              </span>
                            ) : null}
                            {m.chunks?.map((c) => (
                              <span
                                key={c.id}
                                className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 font-semibold"
                              >
                                📄 RAG: {c.title}
                              </span>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    ))}
                    {simLoading ? (
                      <div className="text-xs text-cyan-500 font-semibold animate-pulse">
                        {t("جاري البحث في قاعدة المعرفة وتوليد الرد الذكي...", "Searching RAG knowledge & generating reply...")}
                      </div>
                    ) : null}
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      sendSimulationMessage();
                    }}
                    className="p-3 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-2"
                  >
                    <input
                      type="text"
                      value={simInput}
                      onChange={(e) => setSimInput(e.target.value)}
                      placeholder={t(
                        "اكتب رسالة العميل هنا لاختبار رد البوت...",
                        "Type a customer question to test the bot..."
                      )}
                      className="flex-1 px-3.5 py-2.5 rounded-xl text-sm border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:border-cyan-500"
                    />
                    <button
                      type="submit"
                      disabled={simLoading}
                      className="px-4 py-2.5 rounded-xl font-bold text-sm bg-cyan-600 text-white hover:bg-cyan-500 transition flex items-center gap-1.5 cursor-pointer"
                    >
                      <SendIcon className="w-4 h-4" />
                      <span>{t("إرسال", "Send")}</span>
                    </button>
                  </form>
                </div>

                <div className="lg:col-span-4 space-y-4">
                  <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 space-y-3">
                    <h4 className="font-bold text-sm flex items-center gap-1.5">
                      <SparklesIcon className="w-4 h-4 text-cyan-500" />
                      <span>{t("أسئلة اختبار سريعة بنقرة واحدة:", "1-Click Test Prompts:")}</span>
                    </h4>
                    <div className="space-y-2">
                      {[
                        "بكام أسعار الشقق الـ 3 غرف في التجمع الخامس ونظام التقسيط؟",
                        "إيه تفاصيل المكاتب الإدارية في العاصمة الإدارية؟",
                        "مواعيد العمل وإزاي أحجز معاينة مجانية؟",
                        "الشحن للقاهرة بياخد وقت قد إيه وبكام؟",
                      ].map((q, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => sendSimulationMessage(q)}
                          className="w-full text-start p-2.5 rounded-xl text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-cyan-500 transition cursor-pointer"
                        >
                          «{q}»
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 text-xs space-y-1.5 leading-relaxed">
                    <div className="font-extrabold text-cyan-600 dark:text-cyan-400">
                      {t("كيف يعمل محرك RAG؟", "How RAG Grounding Works")}
                    </div>
                    <p className="text-slate-600 dark:text-slate-300">
                      {t(
                        "يستخرج النظام أقرب فقرات من تبويب (قاعدة المعرفة) الخاصة بهذا البوت ويمررها لمحرك Gemini 3.5 Flash-Lite لمنع أي إجابات عشوائية.",
                        "The engine retrieves matching chunks from this bot's Knowledge Base and grounds Gemini 3.5 Flash-Lite so replies stay 100% accurate."
                      )}
                    </p>
                  </div>
                </div>
              </div>
            ) : null}

            {/* SUBTAB 2: RAG KNOWLEDGE BASE */}
            {subTab === "kb" ? (
              <div className="grid lg:grid-cols-12 gap-6">
                <form
                  onSubmit={handleAddKnowledge}
                  className="lg:col-span-5 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 space-y-3.5 h-fit"
                >
                  <h4 className="font-extrabold text-sm text-cyan-500">
                    + {t("إضافة مستند أو سؤال وجواب لقاعدة المعرفة", "Add Document / FAQ to RAG Knowledge Base")}
                  </h4>
                  <div>
                    <label className="block text-xs font-bold mb-1">
                      {t("عنوان المعلومة / المنتج", "Document / FAQ Title")}
                    </label>
                    <input
                      type="text"
                      required
                      value={kbTitle}
                      onChange={(e) => setKbTitle(e.target.value)}
                      placeholder={t("مثال: أسعار باقات التشطيب الفندقي", "e.g. VIP Finishing Packages Pricing")}
                      className="w-full px-3 py-2 rounded-xl text-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-xs font-bold mb-1">
                        {t("النوع", "Type")}
                      </label>
                      <select
                        value={kbType}
                        onChange={(e) =>
                          setKbType(e.target.value as "faq" | "document" | "catalog")
                        }
                        className="w-full px-3 py-2 rounded-xl text-xs font-bold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                      >
                        <option value="faq">{t("سؤال وجواب (FAQ)", "FAQ")}</option>
                        <option value="catalog">{t("كتالوج أسعار", "Price Catalog")}</option>
                        <option value="document">{t("سياسات / وثيقة", "Policy Doc")}</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1">
                        {t("كلمات دلالية (بفواصل)", "Tags (comma-separated)")}
                      </label>
                      <input
                        type="text"
                        value={kbTags}
                        onChange={(e) => setKbTags(e.target.value)}
                        placeholder="تشطيب, أسعار, خصم"
                        className="w-full px-3 py-2 rounded-xl text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">
                      {t("المحتوى التفصيلي الذي سيتعلمه البوت", "Knowledge Content")}
                    </label>
                    <textarea
                      rows={4}
                      required
                      value={kbContent}
                      onChange={(e) => setKbContent(e.target.value)}
                      placeholder={t(
                        "اكتب الأسعار والتفاصيل والشروط التي تريد من البوت الإجابة بها بدقة...",
                        "Paste full product details, prices, FAQs, or policies..."
                      )}
                      className="w-full px-3 py-2 rounded-xl text-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl font-bold text-sm bg-cyan-600 text-white hover:bg-cyan-500 transition cursor-pointer"
                  >
                    {t("حفظ وفهرسة في قاعدة المعرفة", "Index into RAG Knowledge Base")}
                  </button>
                </form>

                <div className="lg:col-span-7 space-y-3">
                  {activeBot.knowledgeItems.length === 0 ? (
                    <div className="p-8 text-center text-sm text-slate-500 border border-dashed border-slate-300 dark:border-slate-800 rounded-2xl">
                      {t("لا توجد مستندات بعد. أضف أول معلومة على اليمين وجربها في المحاكي!", "No RAG items yet. Add your first FAQ or product catalog!")}
                    </div>
                  ) : (
                    activeBot.knowledgeItems.map((item) => (
                      <div
                        key={item.id}
                        className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-500">
                              {item.type}
                            </span>
                            <h5 className="font-bold text-sm">{item.title}</h5>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              onAction({
                                action: "delete_knowledge_item",
                                botId: activeBot.id,
                                itemId: item.id,
                              })
                            }
                            className="text-xs font-bold text-rose-500 hover:underline cursor-pointer"
                          >
                            {t("حذف", "Delete")}
                          </button>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          {item.content}
                        </p>
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {item.tags.map((tg, i) => (
                            <span
                              key={i}
                              className="text-[10px] px-2 py-0.5 rounded-full bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                            >
                              #{tg}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ) : null}

            {/* SUBTAB 3: CHATFLOW BUILDER */}
            {subTab === "flows" ? (
              <div className="grid lg:grid-cols-12 gap-6">
                <form
                  onSubmit={handleAddFlow}
                  className="lg:col-span-5 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 space-y-3.5 h-fit"
                >
                  <h4 className="font-extrabold text-sm text-cyan-500">
                    + {t("إنشاء مسار محادثة تفاعلي (ChatFlow)", "Create Interactive ChatFlow")}
                  </h4>
                  <div>
                    <label className="block text-xs font-bold mb-1">
                      {t("اسم المسار", "Flow Name")}
                    </label>
                    <input
                      type="text"
                      required
                      value={flowName}
                      onChange={(e) => setFlowName(e.target.value)}
                      placeholder={t("مثال: مسار حجز استشارة مجانية", "e.g. Free Consultation Funnel")}
                      className="w-full px-3 py-2 rounded-xl text-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">
                      {t("الكلمات المفتاحية للتفعيل (مفصولة بفاصلة)", "Trigger Keywords (comma-separated)")}
                    </label>
                    <input
                      type="text"
                      required
                      value={flowKeywords}
                      onChange={(e) => setFlowKeywords(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl text-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">
                      {t("رسالة الترحيب / السؤال الأول", "Bot Welcome / Prompt Message")}
                    </label>
                    <textarea
                      rows={2}
                      required
                      value={flowWelcome}
                      onChange={(e) => setFlowWelcome(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl text-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">
                      {t("أزرار الاختيار السريع للعميل (بفواصل)", "Interactive Quick-Reply Buttons")}
                    </label>
                    <input
                      type="text"
                      value={flowOptions}
                      onChange={(e) => setFlowOptions(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </div>
                  <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={flowHandover}
                      onChange={(e) => setFlowHandover(e.target.checked)}
                      className="accent-cyan-500"
                    />
                    <span>
                      {t("تحويل المحادثة تلقائياً لمحرك الذكاء الاصطناعي بعد الاختيار", "Auto-handover to AI RAG Engine after selection")}
                    </span>
                  </label>
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl font-bold text-sm bg-cyan-600 text-white hover:bg-cyan-500 cursor-pointer"
                  >
                    {t("إضافة المسار للبوت", "Save ChatFlow")}
                  </button>
                </form>

                <div className="lg:col-span-7 space-y-3">
                  {activeBot.flows.length === 0 ? (
                    <div className="p-8 text-center text-sm text-slate-500 border border-dashed border-slate-300 dark:border-slate-800 rounded-2xl">
                      {t("لا توجد مسارات مخصصة بعد — البوت يعمل حالياً بالذكاء الاصطناعي المباشر.", "No custom flows yet — bot responds directly via AI.")}
                    </div>
                  ) : (
                    activeBot.flows.map((flw) => (
                      <div
                        key={flw.id}
                        className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <h5 className="font-bold text-sm">{flw.name}</h5>
                            <span className="text-[11px] text-slate-500">
                              {t("الكلمات المحفزة:", "Triggers:")}{" "}
                              <strong className="text-cyan-500">
                                {flw.keywords.join(" ، ")}
                              </strong>{" "}
                              • {flw.executionsCount} {t("تفعيل", "runs")}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                onAction({
                                  action: "toggle_bot_flow",
                                  botId: activeBot.id,
                                  flowId: flw.id,
                                })
                              }
                              className={`text-xs font-bold px-2.5 py-1 rounded-lg cursor-pointer ${
                                flw.active
                                  ? "bg-emerald-500/15 text-emerald-500"
                                  : "bg-slate-200 dark:bg-slate-800 text-slate-500"
                              }`}
                            >
                              {flw.active ? t("مفعّل", "Active") : t("معطّل", "Off")}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onAction({
                                  action: "delete_bot_flow",
                                  botId: activeBot.id,
                                  flowId: flw.id,
                                })
                              }
                              className="text-xs font-bold text-rose-500 hover:underline cursor-pointer"
                            >
                              {t("حذف", "Delete")}
                            </button>
                          </div>
                        </div>

                        <div className="space-y-2 ps-3 border-s-2 border-cyan-500/40">
                          {flw.steps.map((st, idx) => (
                            <div
                              key={st.id}
                              className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs"
                            >
                              <span className="font-extrabold text-cyan-500">
                                #{idx + 1} ({st.type}):{" "}
                              </span>
                              <span>{st.content}</span>
                              {st.options ? (
                                <div className="flex flex-wrap gap-1.5 mt-1.5">
                                  {st.options.map((op, oIdx) => (
                                    <span
                                      key={oIdx}
                                      className="px-2 py-0.5 rounded-lg bg-cyan-500/10 text-cyan-600 dark:text-cyan-300 border border-cyan-500/20 font-semibold"
                                    >
                                      {op}
                                    </span>
                                  ))}
                                </div>
                              ) : null}
                            </div>
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ) : null}

            {/* SUBTAB 4: AI ENGINE & PERSONA SETTINGS */}
            {subTab === "ai" ? (
              <form onSubmit={handleSaveAiSettings} className="max-w-3xl space-y-4">
                <div className="grid sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold mb-1">
                      {t("وضع التشغيل (Operation Mode)", "Operation Mode")}
                    </label>
                    <select
                      value={editMode}
                      onChange={(e) =>
                        setEditMode(e.target.value as Bot["operationMode"])
                      }
                      className="w-full px-3 py-2.5 rounded-xl text-xs font-bold border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                    >
                      <option value="hybrid">
                        {t("هجين (مسارات + ذكاء اصطناعي)", "Hybrid (Flows + AI RAG)")}
                      </option>
                      <option value="full_ai">
                        {t("ذكاء اصطناعي كامل (Full AI)", "Full AI Mode")}
                      </option>
                      <option value="flows_only">
                        {t("مسارات الأزرار فقط (Flows Only)", "ChatFlows Only")}
                      </option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold mb-1">
                      {t("مزود الذكاء الاصطناعي", "AI Provider")}
                    </label>
                    <select
                      value={editProvider}
                      onChange={(e) =>
                        setEditProvider(e.target.value as Bot["aiProvider"])
                      }
                      className="w-full px-3 py-2.5 rounded-xl text-xs font-bold border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                    >
                      <option value="gemini">Google Gemini (Interactions SDK)</option>
                      <option value="openai">OpenAI ChatGPT</option>
                      <option value="local_ollama">SuperBot Local AI (RAG)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold mb-1">
                      {t("النموذج (Model)", "AI Model")}
                    </label>
                    <select
                      value={editModel}
                      onChange={(e) => setEditModel(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl text-xs font-bold border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                    >
                      <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite (فائق السرعة)</option>
                      <option value="gemini-4-hydrogen">gemini-4-hydrogen (متوازن وقوي)</option>
                      <option value="gemini-4-argon">gemini-4-argon (استدلال متقدم)</option>
                    </select>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold mb-1">
                      {t("شخصية البوت (Persona Preset)", "Bot Persona")}
                    </label>
                    <select
                      value={editPersona}
                      onChange={(e) =>
                        setEditPersona(e.target.value as Bot["persona"])
                      }
                      className="w-full px-3 py-2.5 rounded-xl text-xs font-bold border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                    >
                      <option value="sales">{t("مبيعات وإقناع وإغلاق صفقات", "Sales & Persuasion Closer")}</option>
                      <option value="friendly">{t("ودود وبشري قريب للعميل", "Friendly & Warm Human")}</option>
                      <option value="formal">{t("رسمي واحترافي للشركات", "Professional & Formal")}</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold mb-1">
                      {t(`درجة الإبداع (Temperature: ${editTemp})`, `Temperature: ${editTemp}`)}
                    </label>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.1"
                      value={editTemp}
                      onChange={(e) => setEditTemp(Number(e.target.value))}
                      className="w-full accent-cyan-500 mt-2"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">
                    {t("التوجيه الأساسي للنظام (System Prompt)", "System Prompt Instructions")}
                  </label>
                  <textarea
                    rows={3}
                    value={editPrompt}
                    onChange={(e) => setEditPrompt(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">
                    {t("رسالة التحويل للدعم البشري (Fallback Handover)", "Human Handover Fallback Message")}
                  </label>
                  <input
                    type="text"
                    value={editFallback}
                    onChange={(e) => setEditFallback(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  />
                </div>

                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl font-bold text-sm bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow cursor-pointer"
                >
                  {t("حفظ إعدادات الذكاء الاصطناعي", "Save AI Engine Settings")}
                </button>
              </form>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
