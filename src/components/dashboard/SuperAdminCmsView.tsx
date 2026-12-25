"use client";

import React, { useState } from "react";
import { usePreferences } from "@/components/providers/AppPreferencesProvider";
import {
  ShieldIcon,
  TicketIcon,
  UsersIcon,
} from "@/components/ui/Icons";
import type {
  BillingDuration,
  CmsAcademyCourse,
  CmsFaqItem,
  CmsFeatureCard,
  Coupon,
  CurrencyCode,
  PlanTier,
  PlatformSettings,
  User,
} from "@/types/platform";

interface SuperAdminCmsViewProps {
  users: User[];
  coupons: Coupon[];
  settings: PlatformSettings;
  onAction: (payload: Record<string, unknown>) => Promise<boolean>;
}

const TIERS: PlanTier[] = ["Lite", "Basic", "Personal", "Company"];

export function SuperAdminCmsView({
  users,
  coupons,
  settings,
  onAction,
}: SuperAdminCmsViewProps) {
  const { t } = usePreferences();
  const [adminTab, setAdminTab] = useState<
    "brand" | "sections" | "cms" | "pricing" | "coupons"
  >("brand");

  // 1. Brand, Info, Phones & Links
  const [brandAr, setBrandAr] = useState(settings.brandNameAr);
  const [brandEn, setBrandEn] = useState(settings.brandNameEn);
  const [taglineAr, setTaglineAr] = useState(settings.taglineAr);
  const [taglineEn, setTaglineEn] = useState(settings.taglineEn);
  const [heroTitleAr, setHeroTitleAr] = useState(settings.heroTitleAr);
  const [heroTitleEn, setHeroTitleEn] = useState(settings.heroTitleEn);
  const [heroSubtitleAr, setHeroSubtitleAr] = useState(settings.heroSubtitleAr);
  const [heroSubtitleEn, setHeroSubtitleEn] = useState(settings.heroSubtitleEn);
  const [footerTextAr, setFooterTextAr] = useState(settings.footerTextAr);
  const [footerTextEn, setFooterTextEn] = useState(settings.footerTextEn);

  const [salesWa, setSalesWa] = useState(settings.salesWhatsapp);
  const [supportWa, setSupportWa] = useState(settings.supportWhatsapp || "");
  const [contactPhone, setContactPhone] = useState(settings.contactPhone || "");
  const [contactEmail, setContactEmail] = useState(settings.contactEmail || "");
  const [youtubeUrl, setYoutubeUrl] = useState(settings.youtubeUrl || "");
  const [facebookUrl, setFacebookUrl] = useState(settings.facebookUrl || "");
  const [instagramUrl, setInstagramUrl] = useState(settings.instagramUrl || "");
  const [telegramUrl, setTelegramUrl] = useState(settings.telegramUrl || "");

  // 2. Sections Visibility & Enabled Modules
  const [sectionsVis, setSectionsVis] = useState(settings.sectionsVisibility);
  const [enabledMods, setEnabledMods] = useState(settings.enabledModules);

  // 3. CMS Lists (Features, Academy, FAQ)
  const [features, setFeatures] = useState<CmsFeatureCard[]>(
    settings.featureCards || []
  );
  const [courses, setCourses] = useState<CmsAcademyCourse[]>(
    settings.academyCourses || []
  );
  const [faqs, setFaqs] = useState<CmsFaqItem[]>(settings.faqItems || []);

  // 4. Plans & Currency Rates
  const [rates, setRates] = useState<Record<CurrencyCode, number>>(
    settings.currencyRates
  );
  const [plans, setPlans] = useState(settings.plans);

  // 5. Coupons & Meta API
  const [cpnCode, setCpnCode] = useState("");
  const [cpnPlan, setCpnPlan] = useState<PlanTier>("Basic");
  const [cpnDuration, setCpnDuration] = useState<BillingDuration>("6m");
  const [cpnPoints, setCpnPoints] = useState(80000);
  const [cpnMaxUses, setCpnMaxUses] = useState(1);
  const [cpnNote, setCpnNote] = useState("");

  const [metaAppId, setMetaAppId] = useState(settings.metaAppId || "");
  const [metaAppSecret, setMetaAppSecret] = useState(settings.metaAppSecret || "");
  const [metaVerifyToken, setMetaVerifyToken] = useState(
    settings.metaWebhookVerifyToken || "nexus_webhook_verify_2027"
  );
  const [publicBaseUrl, setPublicBaseUrl] = useState(settings.publicBaseUrl || "");

  async function saveBrandAndContact(e: React.FormEvent) {
    e.preventDefault();
    await onAction({
      action: "admin_update_settings",
      brandNameAr: brandAr,
      brandNameEn: brandEn,
      taglineAr,
      taglineEn,
      heroTitleAr,
      heroTitleEn,
      heroSubtitleAr,
      heroSubtitleEn,
      footerTextAr,
      footerTextEn,
      salesWhatsapp: salesWa,
      supportWhatsapp: supportWa,
      contactPhone,
      contactEmail,
      youtubeUrl,
      facebookUrl,
      instagramUrl,
      telegramUrl,
    });
  }

  async function saveSectionsAndModules() {
    await onAction({
      action: "admin_update_settings",
      sectionsVisibility: sectionsVis,
      enabledModules: enabledMods,
    });
  }

  async function saveCmsContent() {
    await onAction({
      action: "admin_update_settings",
      featureCards: features,
      academyCourses: courses,
      faqItems: faqs,
    });
  }

  async function savePlansAndRates() {
    await onAction({
      action: "admin_update_settings",
      currencyRates: rates,
      plans,
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold flex items-center gap-2.5">
            <ShieldIcon className="w-7 h-7 text-amber-500" />
            <span>
              {t(
                "لوحة الإدارة الشاملة (CMS والتحكم الكامل بالمنصة)",
                "Comprehensive Super Admin & CMS Control Center"
              )}
            </span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {t(
              "تحكم كامل في اسم الموقع، الهوية، أرقام الهاتف، الروابط، الأقسام، الأدوات، الدروس، الأسئلة الشائعة، الباقات، والكوبونات.",
              "Full control over site brand, contact numbers, links, sections, active tools, courses, FAQs, pricing plans, and coupons."
            )}
          </p>
        </div>
      </div>

      {/* Admin Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: "brand" as const, ar: "🏷️ الهوية وأرقام الهاتف والروابط", en: "🏷️ Brand, Phones & Links" },
          { id: "sections" as const, ar: "🧩 التحكم بالأقسام والأدوات", en: "🧩 Sections & Tools" },
          { id: "cms" as const, ar: "📝 إدارة المحتوى (المميزات والأكاديمية وFAQ)", en: "📝 CMS Content" },
          { id: "pricing" as const, ar: "💰 الباقات والأسعار والعملات", en: "💰 Plans & Currencies" },
          { id: "coupons" as const, ar: "🎟️ الكوبونات والمشتركون وMeta", en: "🎟️ Coupons, Users & Meta" },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => setAdminTab(item.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
              adminTab === item.id
                ? "bg-amber-500 text-slate-950 shadow-md"
                : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
            }`}
          >
            {t(item.ar, item.en)}
          </button>
        ))}
      </div>

      {/* TAB 1: BRAND, PHONES, LINKS */}
      {adminTab === "brand" ? (
        <form
          onSubmit={saveBrandAndContact}
          className="p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-5"
        >
          <h3 className="font-extrabold text-base text-amber-500">
            {t("1. اسم الموقع والواجهة الرئيسية", "1. Brand Name & Hero Copy")}
          </h3>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1">اسم الموقع (بالعربية)</label>
              <input
                type="text"
                value={brandAr}
                onChange={(e) => setBrandAr(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl text-sm border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Site Name (English)</label>
              <input
                type="text"
                value={brandEn}
                onChange={(e) => setBrandEn(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl text-sm border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">العنوان الرئيسي في الصفحة الرئيسية (عربي)</label>
              <input
                type="text"
                value={heroTitleAr}
                onChange={(e) => setHeroTitleAr(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl text-sm border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Hero Headline (English)</label>
              <input
                type="text"
                value={heroTitleEn}
                onChange={(e) => setHeroTitleEn(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl text-sm border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">الوصف الرئيسي تحت العنوان (عربي)</label>
              <textarea
                rows={2}
                value={heroSubtitleAr}
                onChange={(e) => setHeroSubtitleAr(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl text-xs border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Hero Subtitle (English)</label>
              <textarea
                rows={2}
                value={heroSubtitleEn}
                onChange={(e) => setHeroSubtitleEn(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl text-xs border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">نص حقوق الملكية بالفوتر (عربي)</label>
              <input
                type="text"
                value={footerTextAr}
                onChange={(e) => setFooterTextAr(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl text-xs border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Footer Copyright (English)</label>
              <input
                type="text"
                value={footerTextEn}
                onChange={(e) => setFooterTextEn(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl text-xs border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>
          </div>

          <h3 className="font-extrabold text-base text-emerald-500 pt-3 border-t border-slate-200 dark:border-slate-800">
            {t("2. أرقام الهاتف والواتساب وروابط التواصل الاجتماعي", "2. Phone Numbers, WhatsApp & Social Links")}
          </h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div>
              <label className="block text-xs font-bold mb-1">رقم واتساب المبيعات (بدون +)</label>
              <input
                type="text"
                value={salesWa}
                onChange={(e) => setSalesWa(e.target.value)}
                placeholder="201013828689"
                className="w-full px-3 py-2 rounded-xl font-mono text-xs border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">رقم واتساب الدعم الفني</label>
              <input
                type="text"
                value={supportWa}
                onChange={(e) => setSupportWa(e.target.value)}
                placeholder="201013828689"
                className="w-full px-3 py-2 rounded-xl font-mono text-xs border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">رقم الهاتف المعروض</label>
              <input
                type="text"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                className="w-full px-3 py-2 rounded-xl font-mono text-xs border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">البريد الإلكتروني الرسمي</label>
              <input
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                className="w-full px-3 py-2 rounded-xl font-mono text-xs border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">رابط قناة يوتيوب</label>
              <input
                type="url"
                value={youtubeUrl}
                onChange={(e) => setYoutubeUrl(e.target.value)}
                className="w-full px-3 py-2 rounded-xl font-mono text-xs border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">رابط صفحة فيسبوك</label>
              <input
                type="url"
                value={facebookUrl}
                onChange={(e) => setFacebookUrl(e.target.value)}
                className="w-full px-3 py-2 rounded-xl font-mono text-xs border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">رابط إنستجرام</label>
              <input
                type="url"
                value={instagramUrl}
                onChange={(e) => setInstagramUrl(e.target.value)}
                className="w-full px-3 py-2 rounded-xl font-mono text-xs border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">رابط قناة تيليجرام</label>
              <input
                type="url"
                value={telegramUrl}
                onChange={(e) => setTelegramUrl(e.target.value)}
                className="w-full px-3 py-2 rounded-xl font-mono text-xs border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>
          </div>

          <button
            type="submit"
            className="px-6 py-3 rounded-xl font-extrabold text-sm bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 shadow cursor-pointer"
          >
            💾 {t("حفظ وتطبيق جميع التغييرات على الموقع فوراً", "Save & Apply Changes Live")}
          </button>
        </form>
      ) : null}

      {/* TAB 2: SECTIONS & MODULES TOGGLES */}
      {adminTab === "sections" ? (
        <div className="grid md:grid-cols-2 gap-6">
          <div className="p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
            <h3 className="font-extrabold text-base text-cyan-500">
              {t("إظهار / إخفاء أقسام الصفحة الرئيسية", "Public Landing Page Sections")}
            </h3>
            {(
              [
                { key: "features", label: "قسم الأدوات والمميزات (Features)" },
                { key: "academy", label: "قسم الأكاديمية والشروحات (Academy)" },
                { key: "pricing", label: "قسم خطة الأسعار والباقات (Pricing)" },
                { key: "faq", label: "قسم الأسئلة الشائعة (FAQ)" },
              ] as const
            ).map((row) => (
              <label
                key={row.key}
                className="flex items-center justify-between p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 cursor-pointer"
              >
                <span className="text-sm font-bold">{row.label}</span>
                <input
                  type="checkbox"
                  checked={sectionsVis[row.key]}
                  onChange={(e) =>
                    setSectionsVis((prev) => ({
                      ...prev,
                      [row.key]: e.target.checked,
                    }))
                  }
                  className="w-5 h-5 accent-cyan-500"
                />
              </label>
            ))}
          </div>

          <div className="p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
            <h3 className="font-extrabold text-base text-emerald-500">
              {t("تفعيل / تعطيل الأدوات داخل لوحة المشتركين", "Enable / Disable Subscriber Dashboard Tools")}
            </h3>
            {(
              [
                { key: "bots", label: "🤖 أداة البوتات الذكية وقاعدة المعرفة (AI Bots + RAG)" },
                { key: "whatsapp", label: "📱 أداة واتساب (QR المباشر + Meta Cloud API)" },
                { key: "social", label: "🔔 أداة السوشيال ومستشعرات التعليقات والناشر الذكي" },
                { key: "inbox", label: "💬 أداة صندوق الوارد الموحد للمحادثات" },
              ] as const
            ).map((row) => (
              <label
                key={row.key}
                className="flex items-center justify-between p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 cursor-pointer"
              >
                <span className="text-sm font-bold">{row.label}</span>
                <input
                  type="checkbox"
                  checked={enabledMods[row.key]}
                  onChange={(e) =>
                    setEnabledMods((prev) => ({
                      ...prev,
                      [row.key]: e.target.checked,
                    }))
                  }
                  className="w-5 h-5 accent-emerald-500"
                />
              </label>
            ))}
          </div>

          <div className="md:col-span-2">
            <button
              type="button"
              onClick={saveSectionsAndModules}
              className="px-6 py-3 rounded-xl font-extrabold text-sm bg-cyan-600 text-white hover:bg-cyan-500 cursor-pointer"
            >
              💾 {t("حفظ حالة الأقسام والأدوات", "Save Sections & Tools State")}
            </button>
          </div>
        </div>
      ) : null}

      {/* TAB 3: DYNAMIC CMS (FEATURES, ACADEMY COURSES, FAQ) */}
      {adminTab === "cms" ? (
        <div className="space-y-6">
          {/* Feature Cards Editor */}
          <div className="p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-base text-cyan-500">
                بطاقات المميزات والأدوات ({features.length})
              </h3>
              <button
                type="button"
                onClick={() =>
                  setFeatures((prev) => [
                    ...prev,
                    {
                      id: `feat_${Date.now()}`,
                      iconKey: "sparkles",
                      titleAr: "أداة تسويقية جديدة",
                      titleEn: "New Marketing Tool",
                      descAr: "وصف الأداة وفائدتها للعميل...",
                      descEn: "Tool description...",
                    },
                  ])
                }
                className="px-3 py-1.5 rounded-xl text-xs font-bold bg-cyan-500/15 text-cyan-500 cursor-pointer"
              >
                + إضافة بطاقة
              </button>
            </div>
            <div className="grid md:grid-cols-2 gap-3.5">
              {features.map((f, idx) => (
                <div
                  key={f.id}
                  className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 space-y-2"
                >
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-extrabold text-cyan-500">بطاقة #{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setFeatures((prev) => prev.filter((x) => x.id !== f.id))
                      }
                      className="text-xs text-rose-500 font-bold cursor-pointer"
                    >
                      حذف
                    </button>
                  </div>
                  <input
                    type="text"
                    value={f.titleAr}
                    onChange={(e) =>
                      setFeatures((prev) =>
                        prev.map((x) =>
                          x.id === f.id ? { ...x, titleAr: e.target.value } : x
                        )
                      )
                    }
                    className="w-full px-3 py-1.5 rounded-lg text-xs font-bold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                  <textarea
                    rows={2}
                    value={f.descAr}
                    onChange={(e) =>
                      setFeatures((prev) =>
                        prev.map((x) =>
                          x.id === f.id ? { ...x, descAr: e.target.value } : x
                        )
                      )
                    }
                    className="w-full px-3 py-1.5 rounded-lg text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Academy Courses Editor */}
          <div className="p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-base text-blue-500">
                دروس وفيديوهات الأكاديمية ({courses.length})
              </h3>
              <button
                type="button"
                onClick={() =>
                  setCourses((prev) => [
                    ...prev,
                    {
                      id: `crs_${Date.now()}`,
                      titleAr: "شرح عملي جديد",
                      titleEn: "New Video Tutorial",
                      duration: "05:00",
                      badgeAr: "شروحات",
                      badgeEn: "Tutorial",
                      videoUrl: "https://youtube.com",
                    },
                  ])
                }
                className="px-3 py-1.5 rounded-xl text-xs font-bold bg-blue-500/15 text-blue-500 cursor-pointer"
              >
                + إضافة درس فيديو
              </button>
            </div>
            <div className="grid md:grid-cols-2 gap-3.5">
              {courses.map((c, idx) => (
                <div
                  key={c.id}
                  className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 space-y-2"
                >
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-extrabold text-blue-500">درس #{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setCourses((prev) => prev.filter((x) => x.id !== c.id))
                      }
                      className="text-xs text-rose-500 font-bold cursor-pointer"
                    >
                      حذف
                    </button>
                  </div>
                  <input
                    type="text"
                    value={c.titleAr}
                    onChange={(e) =>
                      setCourses((prev) =>
                        prev.map((x) =>
                          x.id === c.id ? { ...x, titleAr: e.target.value } : x
                        )
                      )
                    }
                    placeholder="عنوان الدرس"
                    className="w-full px-3 py-1.5 rounded-lg text-xs font-bold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={c.badgeAr}
                      onChange={(e) =>
                        setCourses((prev) =>
                          prev.map((x) =>
                            x.id === c.id ? { ...x, badgeAr: e.target.value } : x
                          )
                        )
                      }
                      placeholder="التصنيف"
                      className="px-2.5 py-1.5 rounded-lg text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                    <input
                      type="text"
                      value={c.duration}
                      onChange={(e) =>
                        setCourses((prev) =>
                          prev.map((x) =>
                            x.id === c.id ? { ...x, duration: e.target.value } : x
                          )
                        )
                      }
                      placeholder="05:00"
                      className="px-2.5 py-1.5 rounded-lg font-mono text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </div>
                  <input
                    type="url"
                    value={c.videoUrl}
                    onChange={(e) =>
                      setCourses((prev) =>
                        prev.map((x) =>
                          x.id === c.id ? { ...x, videoUrl: e.target.value } : x
                        )
                      )
                    }
                    placeholder="https://youtube.com/watch?v=..."
                    className="w-full px-3 py-1.5 rounded-lg font-mono text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* FAQ Editor */}
          <div className="p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-base text-emerald-500">
                الأسئلة الشائعة FAQ ({faqs.length})
              </h3>
              <button
                type="button"
                onClick={() =>
                  setFaqs((prev) => [
                    ...prev,
                    {
                      id: `faq_${Date.now()}`,
                      qAr: "سؤال جديد؟",
                      qEn: "New question?",
                      aAr: "الإجابة التفصيلية هنا...",
                      aEn: "Detailed answer...",
                    },
                  ])
                }
                className="px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-500/15 text-emerald-500 cursor-pointer"
              >
                + إضافة سؤال
              </button>
            </div>
            <div className="space-y-3">
              {faqs.map((q, idx) => (
                <div
                  key={q.id}
                  className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 space-y-2"
                >
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-extrabold text-emerald-500">سؤال #{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setFaqs((prev) => prev.filter((x) => x.id !== q.id))
                      }
                      className="text-xs text-rose-500 font-bold cursor-pointer"
                    >
                      حذف
                    </button>
                  </div>
                  <input
                    type="text"
                    value={q.qAr}
                    onChange={(e) =>
                      setFaqs((prev) =>
                        prev.map((x) =>
                          x.id === q.id ? { ...x, qAr: e.target.value } : x
                        )
                      )
                    }
                    className="w-full px-3 py-1.5 rounded-lg text-xs font-bold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                  <textarea
                    rows={2}
                    value={q.aAr}
                    onChange={(e) =>
                      setFaqs((prev) =>
                        prev.map((x) =>
                          x.id === q.id ? { ...x, aAr: e.target.value } : x
                        )
                      )
                    }
                    className="w-full px-3 py-1.5 rounded-lg text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={saveCmsContent}
            className="px-6 py-3 rounded-xl font-extrabold text-sm bg-emerald-600 text-white hover:bg-emerald-500 cursor-pointer"
          >
            💾 {t("حفظ جميع محتويات الصفحة الرئيسية", "Save All CMS Content")}
          </button>
        </div>
      ) : null}

      {/* TAB 4: PLANS & CURRENCIES */}
      {adminTab === "pricing" ? (
        <div className="space-y-6">
          <div className="p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
            <h3 className="font-extrabold text-base text-cyan-500">
              أسعار الصرف مقابل الدولار الأمريكي (USD = 1)
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {(["EGP", "SAR", "AED", "EUR"] as CurrencyCode[]).map((cur) => (
                <div key={cur}>
                  <label className="block text-xs font-bold mb-1">{cur}</label>
                  <input
                    type="number"
                    step="0.05"
                    value={rates[cur]}
                    onChange={(e) =>
                      setRates((prev) => ({
                        ...prev,
                        [cur]: Number(e.target.value),
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl font-mono text-sm border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
            {TIERS.map((tier) => {
              const p = plans[tier];
              return (
                <div
                  key={tier}
                  className="p-5 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3"
                >
                  <div className="font-extrabold text-base text-amber-500">{tier}</div>
                  <div className="grid grid-cols-3 gap-1.5 text-xs">
                    <div>
                      <label className="block text-[10px] text-slate-400">3م $</label>
                      <input
                        type="number"
                        value={p["3m"]}
                        onChange={(e) =>
                          setPlans((prev) => ({
                            ...prev,
                            [tier]: { ...prev[tier], "3m": Number(e.target.value) },
                          }))
                        }
                        className="w-full px-2 py-1.5 rounded-lg font-mono border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-400">6م $</label>
                      <input
                        type="number"
                        value={p["6m"]}
                        onChange={(e) =>
                          setPlans((prev) => ({
                            ...prev,
                            [tier]: { ...prev[tier], "6m": Number(e.target.value) },
                          }))
                        }
                        className="w-full px-2 py-1.5 rounded-lg font-mono border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-400">سنة $</label>
                      <input
                        type="number"
                        value={p["1y"]}
                        onChange={(e) =>
                          setPlans((prev) => ({
                            ...prev,
                            [tier]: { ...prev[tier], "1y": Number(e.target.value) },
                          }))
                        }
                        className="w-full px-2 py-1.5 rounded-lg font-mono border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <label className="block text-[10px] text-slate-400">أقصى بوتات</label>
                      <input
                        type="number"
                        value={p.maxBots}
                        onChange={(e) =>
                          setPlans((prev) => ({
                            ...prev,
                            [tier]: { ...prev[tier], maxBots: Number(e.target.value) },
                          }))
                        }
                        className="w-full px-2 py-1.5 rounded-lg font-mono border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-400">أقصى قنوات</label>
                      <input
                        type="number"
                        value={p.maxChannels}
                        onChange={(e) =>
                          setPlans((prev) => ({
                            ...prev,
                            [tier]: { ...prev[tier], maxChannels: Number(e.target.value) },
                          }))
                        }
                        className="w-full px-2 py-1.5 rounded-lg font-mono border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={savePlansAndRates}
            className="px-6 py-3 rounded-xl font-extrabold text-sm bg-amber-500 text-slate-950 cursor-pointer"
          >
            💾 {t("حفظ تعديلات الأسعار والباقات", "Save Plans & Exchange Rates")}
          </button>
        </div>
      ) : null}

      {/* TAB 5: COUPONS, USERS & META APP */}
      {adminTab === "coupons" ? (
        <div className="space-y-6">
          <div className="grid lg:grid-cols-12 gap-6">
            <form
              onSubmit={async (e) => {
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
              }}
              className="lg:col-span-5 p-6 rounded-3xl border border-amber-500/30 bg-white dark:bg-slate-900 space-y-3 h-fit"
            >
              <h3 className="font-extrabold text-base text-amber-500 flex items-center gap-2">
                <TicketIcon className="w-5 h-5" />
                <span>توليد كود كوبون تفعيل جديد</span>
              </h3>
              <input
                type="text"
                value={cpnCode}
                onChange={(e) => setCpnCode(e.target.value.toUpperCase())}
                placeholder="كود مخصص (أو اتركه للتوليد التلقائي)"
                className="w-full px-3 py-2 rounded-xl font-mono text-xs border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={cpnPlan}
                  onChange={(e) => {
                    const p = e.target.value as PlanTier;
                    setCpnPlan(p);
                    setCpnPoints(settings.plans[p].points[cpnDuration]);
                  }}
                  className="px-3 py-2 rounded-xl text-xs font-bold border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                >
                  {TIERS.map((tr) => (
                    <option key={tr} value={tr}>
                      {tr}
                    </option>
                  ))}
                </select>
                <select
                  value={cpnDuration}
                  onChange={(e) => {
                    const d = e.target.value as BillingDuration;
                    setCpnDuration(d);
                    setCpnPoints(settings.plans[cpnPlan].points[d]);
                  }}
                  className="px-3 py-2 rounded-xl text-xs font-bold border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                >
                  <option value="3m">3 شهور</option>
                  <option value="6m">6 شهور</option>
                  <option value="1y">سنة كاملة</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="number"
                  value={cpnPoints}
                  onChange={(e) => setCpnPoints(Number(e.target.value))}
                  className="px-3 py-2 rounded-xl font-mono text-xs border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                />
                <input
                  type="number"
                  min={1}
                  value={cpnMaxUses}
                  onChange={(e) => setCpnMaxUses(Number(e.target.value))}
                  className="px-3 py-2 rounded-xl font-mono text-xs border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                />
              </div>
              <input
                type="text"
                value={cpnNote}
                onChange={(e) => setCpnNote(e.target.value)}
                placeholder="ملاحظة (اسم العميل / وسيلة الدفع)"
                className="w-full px-3 py-2 rounded-xl text-xs border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl font-bold text-sm bg-amber-500 text-slate-950 cursor-pointer"
              >
                + توليد الكوبون الآن
              </button>
            </form>

            <div className="lg:col-span-7 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2.5">
              <h3 className="font-extrabold text-base">
                أكواد الكوبونات ({coupons.length})
              </h3>
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {coupons.map((c) => (
                  <div
                    key={c.id}
                    className="p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <span className="font-mono font-extrabold text-amber-500 me-2">
                        {c.code}
                      </span>
                      <span className="text-cyan-500 font-bold">
                        {c.plan} ({c.duration})
                      </span>
                      <span className="text-slate-500 ms-2">
                        {c.usedCount}/{c.maxUses}
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => navigator.clipboard?.writeText(c.code)}
                        className="px-2 py-1 rounded bg-slate-200 dark:bg-slate-800 font-bold cursor-pointer"
                      >
                        نسخ
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onAction({ action: "admin_delete_coupon", couponId: c.id })
                        }
                        className="text-rose-500 font-bold cursor-pointer"
                      >
                        حذف
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
              <h3 className="font-extrabold text-base flex items-center gap-2">
                <UsersIcon className="w-5 h-5 text-cyan-500" />
                <span>المشتركون وشحن النقاط ({users.length})</span>
              </h3>
              {users.map((u) => (
                <div
                  key={u.id}
                  className="p-3.5 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="font-bold">
                      {u.name} ({u.plan})
                    </div>
                    <div className="font-mono text-slate-500">
                      {u.email} • {u.points.toLocaleString()} pts
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onAction({
                          action: "admin_update_user",
                          targetUserId: u.id,
                          addPoints: 50000,
                        })
                      }
                      className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-500 font-bold cursor-pointer"
                    >
                      +50K نقطة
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
                      className="px-2 py-1 rounded-lg font-bold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    >
                      {TIERS.map((tr) => (
                        <option key={tr} value={tr}>
                          {tr}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                onAction({
                  action: "admin_update_settings",
                  metaAppId,
                  metaAppSecret,
                  metaWebhookVerifyToken: metaVerifyToken,
                  publicBaseUrl,
                });
              }}
              className="lg:col-span-5 p-6 rounded-3xl border border-blue-500/30 bg-white dark:bg-slate-900 space-y-3 h-fit"
            >
              <h3 className="font-extrabold text-sm text-blue-500">
                📘 إعدادات Meta OAuth & Webhooks
              </h3>
              <input
                type="text"
                value={metaAppId}
                onChange={(e) => setMetaAppId(e.target.value)}
                placeholder="Meta App ID"
                className="w-full px-3 py-2 rounded-xl font-mono text-xs border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
              <input
                type="password"
                value={metaAppSecret}
                onChange={(e) => setMetaAppSecret(e.target.value)}
                placeholder="Meta App Secret"
                className="w-full px-3 py-2 rounded-xl font-mono text-xs border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
              <input
                type="text"
                value={metaVerifyToken}
                onChange={(e) => setMetaVerifyToken(e.target.value)}
                placeholder="Webhook Verify Token"
                className="w-full px-3 py-2 rounded-xl font-mono text-xs border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
              <input
                type="url"
                value={publicBaseUrl}
                onChange={(e) => setPublicBaseUrl(e.target.value)}
                placeholder="https://your-site.vercel.app"
                className="w-full px-3 py-2 rounded-xl font-mono text-xs border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
              <button
                type="submit"
                className="w-full py-2 rounded-xl font-bold text-xs bg-blue-600 text-white cursor-pointer"
              >
                حفظ مفاتيح Meta
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
