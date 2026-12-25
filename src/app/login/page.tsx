"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { usePreferences } from "@/components/providers/AppPreferencesProvider";
import { BotIcon, ShieldIcon, SparklesIcon } from "@/components/ui/Icons";

export default function LoginPage() {
  const router = useRouter();
  const { t } = usePreferences();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submitLogin(targetEmail: string, targetPassword: string) {
    if (!acceptedTerms) {
      setError(t("يرجى الموافقة على الشروط والأحكام أولاً.", "Please accept Terms & Conditions first."));
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "login",
          email: targetEmail,
          password: targetPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "فشل تسجيل الدخول");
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
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-cyan-500/15 via-blue-600/5 to-transparent" />

      <div className="w-full max-w-md rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
        <div className="h-1.5 bg-gradient-to-r from-cyan-500 via-blue-500 to-emerald-400" />

        <div className="p-7 space-y-6">
          <div className="flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white">
                <BotIcon className="w-5 h-5" />
              </div>
              <span className="font-extrabold text-lg">MarketFlow</span>
            </Link>
            <Link
              href="/"
              className="text-xs font-semibold text-slate-500 hover:text-cyan-500"
            >
              {t("العودة للرئيسية", "Back to Home")}
            </Link>
          </div>

          <div>
            <h1 className="text-2xl font-extrabold">
              {t("تسجيل الدخول إلى حسابك", "Sign In to Your Account")}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {t(
                "أدر البوتات الذكية وحملات الواتساب ومستشعرات التعليقات من مكان واحد.",
                "Manage your AI Bots, WhatsApp Cloud campaigns, and social sensors."
              )}
            </p>
          </div>

          {/* Quick 1-click Demo Logins */}
          <div className="p-3.5 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 space-y-2.5">
            <div className="text-xs font-bold text-cyan-600 dark:text-cyan-400 flex items-center gap-1.5">
              <SparklesIcon className="w-4 h-4" />
              <span>{t("دخول تجريبي فوري بنقرة واحدة:", "1-Click Instant Demo Access:")}</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={loading}
                onClick={() => submitLogin("admin@nexustasks.com", "admin")}
                className="py-2 px-3 rounded-xl text-xs font-bold bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ShieldIcon className="w-3.5 h-3.5 text-emerald-400 dark:text-emerald-600" />
                <span>{t("حساب الإدارة (Admin)", "Super Admin")}</span>
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => submitLogin("demo@nexustasks.com", "demo")}
                className="py-2 px-3 rounded-xl text-xs font-bold bg-cyan-600 text-white hover:bg-cyan-500 transition cursor-pointer"
              >
                {t("حساب مشترك (Basic)", "Subscriber Demo")}
              </button>
            </div>
          </div>

          {error ? (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-semibold">
              {error}
            </div>
          ) : null}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitLogin(email, password);
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-bold mb-1.5">
                {t("البريد الإلكتروني", "Email Address")}
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@nexustasks.com"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">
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
                {t("أوافق على الشروط والأحكام وسياسة الاستخدام", "I Accept Terms & Conditions")}
              </span>
            </label>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl font-bold text-sm text-white bg-gradient-to-r from-cyan-500 to-blue-600 shadow-lg shadow-cyan-500/20 hover:opacity-95 transition cursor-pointer disabled:opacity-50"
            >
              {loading ? t("جاري الدخول...", "Signing in...") : t("تسجيل الدخول", "Sign In")}
            </button>
          </form>

          <div className="text-center text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
            {t("ليس لديك حساب بعد؟ ", "Don't have an account? ")}
            <Link href="/register" className="font-bold text-cyan-500 hover:underline">
              {t("فعّل عضويتك بكود الكوبون الآن", "Register with Coupon Code")}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
