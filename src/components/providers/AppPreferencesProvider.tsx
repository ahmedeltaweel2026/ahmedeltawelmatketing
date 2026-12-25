"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import type { Language, ThemeMode } from "@/types/platform";

interface PreferencesContextValue {
  lang: Language;
  theme: ThemeMode;
  isRtl: boolean;
  toggleLang: () => void;
  toggleTheme: () => void;
  t: (ar: string, en: string) => string;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export function AppPreferencesProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [lang, setLang] = useState<Language>("ar");
  const [theme, setTheme] = useState<ThemeMode>("dark");

  useEffect(() => {
    try {
      const savedLang = localStorage.getItem("nexus_lang_v1") as Language | null;
      const savedTheme = localStorage.getItem("nexus_theme_v1") as ThemeMode | null;
      if (savedLang === "ar" || savedLang === "en") setLang(savedLang);
      if (savedTheme === "dark" || savedTheme === "light") setTheme(savedTheme);
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    const html = document.documentElement;
    html.lang = lang;
    html.dir = lang === "ar" ? "rtl" : "ltr";
    if (theme === "dark") {
      html.classList.add("dark");
    } else {
      html.classList.remove("dark");
    }
    try {
      localStorage.setItem("nexus_lang_v1", lang);
      localStorage.setItem("nexus_theme_v1", theme);
    } catch {
      // ignore
    }
  }, [lang, theme]);

  const toggleLang = () => setLang((prev) => (prev === "ar" ? "en" : "ar"));
  const toggleTheme = () => setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  const t = (ar: string, en: string) => (lang === "ar" ? ar : en);

  return (
    <PreferencesContext.Provider
      value={{
        lang,
        theme,
        isRtl: lang === "ar",
        toggleLang,
        toggleTheme,
        t,
      }}
    >
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    throw new Error("usePreferences must be used within AppPreferencesProvider");
  }
  return ctx;
}
