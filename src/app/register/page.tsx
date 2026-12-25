"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { usePreferences } from "@/components/providers/AppPreferencesProvider";
import { BotIcon, TicketIcon } from "@/components/ui/Icons";

export default function RegisterPage() {
  const router = useRouter();
  const { t } = usePreferences();

  const [couponCode, setCouponCode] = useState("NEXUS-BASIC-6M");
  const [name, setName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!acceptedTerms) {
      setError(t("يجب الموافقة على الشروط والأحكام أولاً.", "Please accept Terms first."));
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "register",
          couponCode,
          name,
          businessName,
          phone,
          email,
          password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "فشل إنشاء الحساب");
        setLoading(false);
        return;
      }
      router.push("/dashboard");
    } catch {
      setError("تعذر الاتصال بالخادم");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50 dark:bg-slate-950 relative overflow-hidden">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-emerald-500/15 via-cyan-600/5 to-transparent" />

      <div className="w-full max-w-lg rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
        <div className="h-1.5 bg-gradient-to-r from-emerald-400 via-cyan-500 to-blue-600" />

        <div className="p-7 space-y-5">
          <div className="flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white">
                <BotIcon className="w-5 h-5" />
              </div>
              <span className="font-extrabold text-lg">MarketFlow</span>
            </Link>
            <Link
              href="/#pricing"
              className="text-xs font-bold text-emerald-500 hover:underline"
            >
              {t("ليس لديك كوبون؟ اطلبه عبر واتساب", "Need a coupon? Get one on WhatsApp")}
            </Link>
          </div>

          <div>
            <h1 className="text-2xl font-extrabold">
              {t("تسجيل عضوية جديدة بكود الكوبون", "Activate Account with Coupon")}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {t(
                "أدخل كود التفعيل (Coupon Code) لتحديد باقتك وشحن رصيد النقاط وحدود البوتات تلقائياً.",
                "Enter your activation coupon to unlock your tier, points balance, and bot slots automatically."
              )}
            </p>
          </div>

          {error ? (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-semibold">
              {error}
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                  <TicketIcon className="w-4 h-4" />
                  <span>{t("كود الكوبون / كود التفعيل", "Coupon / Activation Code")}</span>
                </label>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCouponCode("NEXUS-BASIC-6M")}
                    className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 cursor-pointer"
                  >
                    NEXUS-BASIC-6M
                  </button>
                  <button
                    type="button"
                    onClick={() => setCouponCode("NEXUS-COMPANY-1Y")}
                    className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-600 dark:text-cyan-300 cursor-pointer"
                  >
                    NEXUS-COMPANY-1Y
                  </button>
                </div>
              </div>
              <input
                type="text"
                required
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                placeholder="NEXUS-BASIC-6M"
                className="w-full px-3.5 py-2 rounded-xl font-mono text-sm font-bold border border-emerald-500/40 bg-white dark:bg-slate-950 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">
                  {t("الاسم الكامل", "Full Name")}
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t("أحمد محمد", "Ahmed Mohamed")}
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">
                  {t("اسم الشركة / النشاط التجاري", "Business Name")}
                </label>
                <input
                  type="text"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder={t("شركة الراية للتسويق", "Al-Raya Marketing")}
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">
                  {t("البريد الإلكتروني", "Email Address")}
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">
                  {t("رقم الواتساب", "WhatsApp Number")}
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+201012345678"
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">
                {t("كلمة المرور", "Password")}
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:border-cyan-500"
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="rounded accent-cyan-500"
              />
              <span>
                {t("أوافق على سياسات الاستخدام والشروط والأحكام", "I Agree to the Terms & Usage Policies")}
              </span>
            </label>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl font-bold text-sm text-white bg-gradient-to-r from-emerald-500 to-cyan-600 shadow-lg shadow-cyan-500/20 hover:opacity-95 transition cursor-pointer disabled:opacity-50"
            >
              {loading
                ? t("جاري التفعيل وإنشاء الحساب...", "Activating...")
                : t("تفعيل الكوبون وإنشاء الحساب فوراً", "Activate Coupon & Create Account")}
            </button>
          </form>

          <div className="text-center text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
            {t("لديك حساب بالفعل؟ ", "Already have an account? ")}
            <Link href="/login" className="font-bold text-cyan-500 hover:underline">
              {t("تسجيل الدخول", "Sign In")}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
