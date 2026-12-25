"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePreferences } from "@/components/providers/AppPreferencesProvider";
import {
  BotIcon,
  WhatsAppIcon,
  RadarIcon,
  SparklesIcon,
  InboxIcon,
  CheckIcon,
  SunIcon,
  MoonIcon,
  TicketIcon,
} from "@/components/ui/Icons";
import type {
  BillingDuration,
  CmsFeatureCard,
  CurrencyCode,
  PlanTier,
  PlatformSettings,
} from "@/types/platform";

const DEFAULT_RATES: Record<CurrencyCode, number> = {
  USD: 1,
  EGP: 49.25,
  SAR: 3.75,
  AED: 3.67,
  EUR: 0.92,
};

const TIERS_ORDER: PlanTier[] = ["Lite", "Basic", "Personal", "Company"];

function renderFeatureIcon(key: CmsFeatureCard["iconKey"]) {
  if (key === "whatsapp") return <WhatsAppIcon className="w-6 h-6 text-emerald-500" />;
  if (key === "radar") return <RadarIcon className="w-6 h-6 text-blue-500" />;
  if (key === "inbox") return <InboxIcon className="w-6 h-6 text-purple-500" />;
  if (key === "sparkles") return <SparklesIcon className="w-6 h-6 text-amber-500" />;
  return <BotIcon className="w-6 h-6 text-cyan-500" />;
}

export default function LandingPage() {
  const { lang, theme, toggleLang, toggleTheme, t } = usePreferences();
  const [settings, setSettings] = useState<PlatformSettings | null>(null);
  const [loggedInUser, setLoggedInUser] = useState<{
    name: string;
    role: string;
  } | null>(null);

  const [duration, setDuration] = useState<BillingDuration>("1y");
  const [currency, setCurrency] = useState<CurrencyCode>("EGP");
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    fetch("/api/public")
      .then((r) => r.json())
      .then((data) => {
        if (data.settings) {
          setSettings(data.settings);
          const name =
            lang === "ar"
              ? data.settings.brandNameAr
              : data.settings.brandNameEn;
          if (name) document.title = `${name} | AI Marketing Cloud`;
        }
        if (data.currentUser) setLoggedInUser(data.currentUser);
      })
      .catch(() => {});
  }, [lang]);

  const brandName = settings
    ? lang === "ar"
      ? settings.brandNameAr
      : settings.brandNameEn
    : t("ماركت فلو", "MarketFlow");

  const heroTitle = settings
    ? lang === "ar"
      ? settings.heroTitleAr
      : settings.heroTitleEn
    : t(
        "أفضل حلول التسويق والأتمتة الذكية لتنمية مبيعاتك 24/7",
        "The Smartest AI Marketing & Bots to Scale Sales 24/7"
      );

  const heroSubtitle = settings
    ? lang === "ar"
      ? settings.heroSubtitleAr
      : settings.heroSubtitleEn
    : t(
        "اربط واتساب الرسمي وفيسبوك وإنستجرام وتيليجرام ببوت ذكاء اصطناعي واحد يفهم ملفات شركتك، يرد على التعليقات والرسائل الخاصة لحظياً، ويطلق حملات جماعية بتتبع دقيق.",
        "Connect WhatsApp, Facebook, Instagram, and Telegram to a single AI Global Bot."
      );

  const salesWa = settings?.salesWhatsapp || "201013828689";
  const supportWa = settings?.supportWhatsapp || salesWa;
  const rates = settings?.currencyRates || DEFAULT_RATES;
  const vis = settings?.sectionsVisibility || {
    features: true,
    academy: true,
    pricing: true,
    faq: true,
  };

  const featureCards = settings?.featureCards || [];
  const academyCourses = settings?.academyCourses || [];
  const faqItems = settings?.faqItems || [];

  const formatPrice = (usdAmount: number) => {
    const val = Math.round(usdAmount * (rates[currency] || 1));
    return val.toLocaleString("en-US");
  };

  const durationLabel = (d: BillingDuration) => {
    if (d === "3m") return t("3 شهور", "3 Months");
    if (d === "6m") return t("6 شهور", "6 Months");
    return t("سنة كاملة", "1 Year");
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors">
      {/* Sticky Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/85 dark:bg-slate-950/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white shadow-lg shadow-cyan-500/25">
              <BotIcon className="w-6 h-6" />
            </div>
            <div>
              <span className="font-extrabold text-xl tracking-tight bg-gradient-to-r from-cyan-500 to-blue-500 bg-clip-text text-transparent">
                {brandName}
              </span>
              <span className="block text-[11px] text-slate-500 dark:text-slate-400 -mt-1">
                {settings
                  ? lang === "ar"
                    ? settings.taglineAr.slice(0, 32)
                    : settings.taglineEn.slice(0, 32)
                  : "AI Marketing Cloud"}
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-slate-600 dark:text-slate-300">
            {vis.features ? (
              <a href="#features" className="hover:text-cyan-500 transition-colors">
                {t("الأدوات والمميزات", "Features")}
              </a>
            ) : null}
            {vis.academy ? (
              <a href="#academy" className="hover:text-cyan-500 transition-colors">
                {t("الأكاديمية والشروحات", "Academy")}
              </a>
            ) : null}
            {vis.pricing ? (
              <a href="#pricing" className="hover:text-cyan-500 transition-colors">
                {t("خطة الأسعار", "Pricing")}
              </a>
            ) : null}
            {vis.faq ? (
              <a href="#faq" className="hover:text-cyan-500 transition-colors">
                {t("سؤال وجواب", "FAQ")}
              </a>
            ) : null}
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              onClick={toggleLang}
              className="px-3 py-1.5 rounded-lg text-xs font-bold border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors cursor-pointer"
            >
              {lang === "ar" ? "EN" : "عربي"}
            </button>
            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors cursor-pointer"
            >
              {theme === "dark" ? (
                <SunIcon className="w-4 h-4 text-amber-400" />
              ) : (
                <MoonIcon className="w-4 h-4 text-slate-700" />
              )}
            </button>

            {loggedInUser ? (
              <Link
                href="/dashboard"
                className="px-4 py-2 rounded-xl text-sm font-bold bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-md shadow-cyan-500/20 hover:opacity-95 transition"
              >
                {t("لوحة التحكم", "Dashboard")}
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="px-3.5 py-2 rounded-xl text-sm font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900 transition"
                >
                  {t("تسجيل دخول", "Sign In")}
                </Link>
                <Link
                  href="/register"
                  className="px-4 py-2 rounded-xl text-sm font-bold bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-md shadow-cyan-500/20 hover:opacity-95 transition"
                >
                  {t("تفعيل كوبون", "Activate Coupon")}
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-14 pb-20 lg:pt-20 lg:pb-28">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-cyan-500/15 via-blue-600/5 to-transparent" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border border-cyan-500/25">
              <SparklesIcon className="w-4 h-4" />
              <span>
                {settings
                  ? lang === "ar"
                    ? settings.taglineAr
                    : settings.taglineEn
                  : t("منصة الأتمتة والتسويق الذكي", "Smart AI Marketing Hub")}
              </span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold leading-tight tracking-tight">
              {heroTitle}
            </h1>

            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
              {heroSubtitle}
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              {vis.pricing ? (
                <a
                  href="#pricing"
                  className="px-6 py-3.5 rounded-2xl font-bold text-white bg-gradient-to-r from-cyan-500 to-blue-600 shadow-lg shadow-cyan-500/25 hover:scale-[1.01] transition"
                >
                  {t("اشترك الآن واستعرض الباقات", "View Plans & Subscribe")}
                </a>
              ) : null}
              <Link
                href="/login"
                className="px-6 py-3.5 rounded-2xl font-bold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-cyan-500 transition"
              >
                {t("تجربة لوحة التحكم مباشرة", "Try Live Dashboard")}
              </Link>
              <a
                href={`https://wa.me/${salesWa}?text=${encodeURIComponent(`مرحباً، أريد الاستفسار عن باقات منصة ${brandName}`)}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-2xl font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 hover:bg-emerald-500/20 transition"
              >
                <WhatsAppIcon className="w-5 h-5" />
                <span>{t("تواصل واتساب", "WhatsApp Sales")}</span>
              </a>
            </div>
          </div>

          {/* Live Visual Preview Card */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 shadow-2xl p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2.5">
                  <span className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="font-bold text-sm">
                    {brandName} — Global AI Bot
                  </span>
                </div>
                <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-cyan-500/10 text-cyan-500">
                  Gemini + RAG Active
                </span>
              </div>

              <div className="space-y-3 text-sm">
                <div className="p-3 rounded-2xl bg-slate-100 dark:bg-slate-800/80">
                  <div className="text-[11px] font-bold text-blue-500 mb-1">
                    {t("تعليق جديد على إعلان فيسبوك • منذ ثانيتين", "New Facebook Ad Comment • 2s ago")}
                  </div>
                  <p className="text-slate-700 dark:text-slate-200">
                    {t("«لو سمحت بكام الباقة وإيه تفاصيل الاشتراك؟»", '"How much is the plan and how to subscribe?"')}
                  </p>
                </div>

                <div className="p-3 rounded-2xl bg-cyan-500/10 border border-cyan-500/20">
                  <div className="text-[11px] font-bold text-cyan-600 dark:text-cyan-400 mb-1">
                    {t("مستشعر التعليقات ← رد عام + رسالة خاصة تلقائية", "Comment Sensor -> Public Reply + Instant DM")}
                  </div>
                  <p className="text-slate-700 dark:text-slate-200">
                    {t(
                      "تم الرد على التعليق وحفظ العميل وإرسال الأسعار الكاملة على الرسائل الخاصة تلقائياً!",
                      "Replied publicly, saved lead, and sent full pricing via Messenger automatically!"
                    )}
                  </p>
                </div>

                <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20">
                  <div className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 mb-1">
                    {t("حملة واتساب مباشر • نسبة الوصول 98%", "Live WhatsApp Campaign • 98% Delivery")}
                  </div>
                  <div className="w-full bg-slate-200 dark:bg-slate-800 h-2 rounded-full overflow-hidden mt-1.5">
                    <div className="bg-emerald-500 h-full w-[96%]" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Modules Section (CMS Controlled) */}
      {vis.features && featureCards.length > 0 ? (
        <section
          id="features"
          className="py-16 bg-white dark:bg-slate-900/50 border-y border-slate-200/70 dark:border-slate-800/70"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
            <div className="text-center max-w-3xl mx-auto space-y-3">
              <h2 className="text-3xl sm:text-4xl font-extrabold">
                {t("كل أدوات الأتمتة والمبيعات في لوحة تحكم واحدة", "All AI Bots, WhatsApp & Social Tools in One Hub")}
              </h2>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              {featureCards.map((card) => (
                <div
                  key={card.id}
                  className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 hover:border-cyan-500/50 transition space-y-3"
                >
                  <div className="w-12 h-12 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center shadow-sm">
                    {renderFeatureIcon(card.iconKey)}
                  </div>
                  <h3 className="font-bold text-lg">
                    {lang === "ar" ? card.titleAr : card.titleEn}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {lang === "ar" ? card.descAr : card.descEn}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* Academy Preview Section (CMS Controlled) */}
      {vis.academy && academyCourses.length > 0 ? (
        <section id="academy" className="py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <span className="text-xs font-bold text-cyan-500 uppercase tracking-wider">
                  {t("أكاديمية التدريب العملي", "Step-by-Step Academy")}
                </span>
                <h2 className="text-3xl font-extrabold mt-1">
                  {t("شروحات قصيرة وعملية", "Short Actionable Tutorials")}
                </h2>
              </div>
              {settings?.youtubeUrl ? (
                <a
                  href={settings.youtubeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm font-bold text-cyan-500 hover:underline"
                >
                  {t("قناة الشروحات على يوتيوب ←", "Watch on YouTube ->")}
                </a>
              ) : null}
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {academyCourses.map((item) => (
                <a
                  key={item.id}
                  href={item.videoUrl || "#"}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden group hover:border-cyan-500/50 transition block"
                >
                  <div className="h-36 bg-gradient-to-br from-slate-900 via-cyan-950 to-blue-950 p-4 flex flex-col justify-between relative">
                    <span className="self-start text-[11px] font-bold px-2.5 py-1 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-400/20">
                      {lang === "ar" ? item.badgeAr : item.badgeEn}
                    </span>
                    <div className="flex items-center justify-between text-white">
                      <span className="text-xs font-mono bg-black/40 px-2 py-0.5 rounded">
                        {item.duration}
                      </span>
                      <span className="w-9 h-9 rounded-full bg-cyan-500 text-white flex items-center justify-center shadow-lg group-hover:scale-110 transition">
                        ▶
                      </span>
                    </div>
                  </div>
                  <div className="p-4">
                    <h4 className="font-bold text-sm leading-snug">
                      {lang === "ar" ? item.titleAr : item.titleEn}
                    </h4>
                  </div>
                </a>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* Interactive Pricing Matrix (CMS Controlled) */}
      {vis.pricing ? (
        <section
          id="pricing"
          className="py-20 bg-white dark:bg-slate-900/50 border-t border-slate-200/70 dark:border-slate-800/70"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="text-center max-w-2xl mx-auto space-y-3">
              <h2 className="text-3xl sm:text-4xl font-extrabold">
                {t("خطة الأسعار والباقات المرنة", "Flexible Subscription Plans")}
              </h2>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <div className="inline-flex p-1.5 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                {(["3m", "6m", "1y"] as BillingDuration[]).map((d) => (
                  <button
                    key={d}
                    onClick={() => setDuration(d)}
                    className={`px-4 py-2 rounded-xl text-sm font-bold transition cursor-pointer ${
                      duration === d
                        ? "bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow"
                        : "text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    {durationLabel(d)}
                  </button>
                ))}
              </div>

              <div className="inline-flex p-1.5 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                {(["EGP", "SAR", "AED", "USD", "EUR"] as CurrencyCode[]).map((cur) => (
                  <button
                    key={cur}
                    onClick={() => setCurrency(cur)}
                    className={`px-3 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                      currency === cur
                        ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow"
                        : "text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    {cur}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              {TIERS_ORDER.map((tierName) => {
                const plan = settings?.plans?.[tierName];
                const usdPrice = plan
                  ? plan[duration]
                  : tierName === "Lite"
                    ? 100
                    : tierName === "Basic"
                      ? 200
                      : tierName === "Personal"
                        ? 265
                        : 535;
                const pts = plan ? plan.points[duration] : 80000;
                const botsCount = plan ? plan.maxBots : 3;
                const isPopular = tierName === "Basic";
                const displayPrice = formatPrice(usdPrice);

                const waMessage = `مرحباً، أود شراء عضوية باقة (${tierName}) لمدة (${durationLabel(
                  duration
                )}) بسعر (${displayPrice} ${currency}) في منصة ${brandName}.`;

                return (
                  <div
                    key={tierName}
                    className={`relative rounded-3xl p-6 flex flex-col justify-between border transition ${
                      isPopular
                        ? "border-cyan-500 bg-gradient-to-b from-cyan-500/10 via-white to-white dark:from-cyan-500/15 dark:via-slate-900 dark:to-slate-900 shadow-xl shadow-cyan-500/10"
                        : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
                    }`}
                  >
                    {isPopular ? (
                      <span className="absolute -top-3.5 inset-x-0 mx-auto w-fit px-3.5 py-1 rounded-full text-xs font-extrabold bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow">
                        {t("الأكثر طلباً", "Most Popular")}
                      </span>
                    ) : null}

                    <div className="space-y-5">
                      <div>
                        <h3 className="text-xl font-extrabold">{tierName}</h3>
                        <div className="mt-3 flex items-baseline gap-1.5">
                          <span className="text-3xl font-extrabold tracking-tight">
                            {displayPrice}
                          </span>
                          <span className="text-sm font-bold text-cyan-500">
                            {currency}
                          </span>
                          <span className="text-xs text-slate-500">
                            / {durationLabel(duration)}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-2">
                        <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 text-center">
                          <div className="text-sm font-extrabold text-cyan-500">
                            {(pts / 1000).toFixed(0)}K
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {t("نقطة حملات", "Points")}
                          </div>
                        </div>
                        <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 text-center">
                          <div className="text-sm font-extrabold text-emerald-500">
                            {botsCount} Bots
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            Global AI Bots
                          </div>
                        </div>
                      </div>

                      <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-100 dark:border-slate-800">
                        {(plan
                          ? lang === "ar"
                            ? plan.featuresAr
                            : plan.featuresEn
                          : []
                        ).map((feat, fIdx) => (
                          <li key={fIdx} className="flex items-start gap-2">
                            <span className="mt-0.5 w-4 h-4 rounded-full bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
                              <CheckIcon className="w-3 h-3" />
                            </span>
                            <span className="text-xs leading-relaxed">{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-6 mt-6 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                      <a
                        href={`https://wa.me/${salesWa}?text=${encodeURIComponent(waMessage)}`}
                        target="_blank"
                        rel="noreferrer"
                        className={`w-full py-3 px-4 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition ${
                          isPopular
                            ? "bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-lg shadow-cyan-500/20"
                            : "bg-slate-900 dark:bg-white text-white dark:text-slate-900"
                        }`}
                      >
                        <WhatsAppIcon className="w-4 h-4" />
                        <span>{t("اشترك عبر واتساب", "Order via WhatsApp")}</span>
                      </a>
                      <Link
                        href="/register"
                        className="w-full py-2 px-3 rounded-xl font-semibold text-xs text-center flex items-center justify-center gap-1.5 text-slate-500 dark:text-slate-400 hover:text-cyan-500"
                      >
                        <TicketIcon className="w-3.5 h-3.5" />
                        <span>{t("معك كود كوبون؟ فعّل حسابك هنا", "Have a coupon? Activate")}</span>
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      ) : null}

      {/* FAQ Section (CMS Controlled) */}
      {vis.faq && faqItems.length > 0 ? (
        <section id="faq" className="py-16">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="text-center space-y-2">
              <h2 className="text-3xl font-extrabold">
                {t("سؤال وجواب حول المنصة", "Frequently Asked Questions")}
              </h2>
            </div>

            <div className="space-y-3">
              {faqItems.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
                  >
                    <button
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="w-full px-5 py-4 text-start font-bold flex items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition cursor-pointer"
                    >
                      <span>{lang === "ar" ? item.qAr : item.qEn}</span>
                      <span className="text-cyan-500 text-lg font-extrabold">
                        {isOpen ? "−" : "+"}
                      </span>
                    </button>
                    {isOpen ? (
                      <div className="px-5 pb-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed border-t border-slate-100 dark:border-slate-800 pt-3">
                        {lang === "ar" ? item.aAr : item.aEn}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      ) : null}

      {/* Dynamic Footer with Contact Phone, Email & Social Links */}
      <footer className="mt-auto py-8 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-extrabold text-slate-800 dark:text-slate-100">
              {brandName}
            </span>
            <span>
              — {settings ? (lang === "ar" ? settings.footerTextAr : settings.footerTextEn) : "© 2026"}
            </span>
            {settings?.contactPhone ? (
              <span className="font-mono">📞 {settings.contactPhone}</span>
            ) : null}
            {settings?.contactEmail ? (
              <span className="font-mono">✉️ {settings.contactEmail}</span>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-4 font-semibold">
            {settings?.facebookUrl ? (
              <a href={settings.facebookUrl} target="_blank" rel="noreferrer" className="hover:text-blue-500">
                Facebook
              </a>
            ) : null}
            {settings?.instagramUrl ? (
              <a href={settings.instagramUrl} target="_blank" rel="noreferrer" className="hover:text-pink-500">
                Instagram
              </a>
            ) : null}
            {settings?.youtubeUrl ? (
              <a href={settings.youtubeUrl} target="_blank" rel="noreferrer" className="hover:text-rose-500">
                YouTube
              </a>
            ) : null}
            {settings?.telegramUrl ? (
              <a href={settings.telegramUrl} target="_blank" rel="noreferrer" className="hover:text-sky-500">
                Telegram
              </a>
            ) : null}
            <a
              href={`https://wa.me/${supportWa}`}
              target="_blank"
              rel="noreferrer"
              className="text-emerald-500 hover:underline"
            >
              {t("الدعم عبر واتساب", "WhatsApp Support")}
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
