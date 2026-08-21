import React, { createContext, useContext, useEffect, useMemo, useState } from "react";

export type AppLanguage = "ar" | "en" | "de" | "fa" | "zh";

const languageMeta: Record<AppLanguage, { name: string; dir: "rtl" | "ltr"; locale: string }> = {
  ar: { name: "العربية", dir: "rtl", locale: "ar-IQ" },
  en: { name: "English", dir: "ltr", locale: "en-US" },
  de: { name: "Deutsch", dir: "ltr", locale: "de-DE" },
  fa: { name: "فارسی", dir: "rtl", locale: "fa-IR" },
  zh: { name: "中文", dir: "ltr", locale: "zh-CN" },
};

const copy: Record<AppLanguage, Record<string, string>> = {
  ar: { app: "خزينتي", space: "مساحتك الشخصية", home: "الرئيسية", calendar: "التقويم", tasks: "المهام", files: "الملفات", vault: "الخزنة", emails: "البريد", links: "الروابط", trips: "الرحلات", places: "أماكني", memories: "ذكرياتي", media: "الوسائط", videos: "الفيديوهات", music: "الموسيقى", categories: "تصنيفاتي", settings: "الإعدادات", more: "المزيد", organize: "تنظيم يومك", library: "مكتبتك الخاصة", signIn: "تسجيل الدخول", signOut: "تسجيل الخروج", account: "حسابي", language: "اللغة", guide: "الكتالوج الإرشادي", learn: "اكتشف كل ما يمكنك فعله" },
  en: { app: "My Vault", space: "Your personal space", home: "Home", calendar: "Calendar", tasks: "Tasks", files: "Files", vault: "Vault", emails: "Email", links: "Links", trips: "Trips", places: "Places", memories: "Memories", media: "Media", videos: "Videos", music: "Music", categories: "Categories", settings: "Settings", more: "More", organize: "Organize your day", library: "Your library", signIn: "Sign in", signOut: "Sign out", account: "My account", language: "Language", guide: "Guidebook", learn: "Discover everything you can do" },
  de: { app: "Meine Schatzkiste", space: "Dein persönlicher Bereich", home: "Startseite", calendar: "Kalender", tasks: "Aufgaben", files: "Dateien", vault: "Tresor", emails: "E-Mail", links: "Links", trips: "Reisen", places: "Orte", memories: "Erinnerungen", media: "Medien", videos: "Videos", music: "Musik", categories: "Kategorien", settings: "Einstellungen", more: "Mehr", organize: "Deinen Tag organisieren", library: "Deine Bibliothek", signIn: "Anmelden", signOut: "Abmelden", account: "Mein Konto", language: "Sprache", guide: "Leitfaden", learn: "Entdecke alle Funktionen" },
  fa: { app: "گنجینه من", space: "فضای شخصی شما", home: "خانه", calendar: "تقویم", tasks: "کارها", files: "فایل‌ها", vault: "گاوصندوق", emails: "ایمیل", links: "پیوندها", trips: "سفرها", places: "مکان‌ها", memories: "خاطره‌ها", media: "رسانه", videos: "ویدیوها", music: "موسیقی", categories: "دسته‌بندی‌ها", settings: "تنظیمات", more: "بیشتر", organize: "سازمان‌دهی روز", library: "کتابخانه شخصی", signIn: "ورود", signOut: "خروج", account: "حساب من", language: "زبان", guide: "راهنما", learn: "همه قابلیت‌ها را ببینید" },
  zh: { app: "我的宝库", space: "你的个人空间", home: "主页", calendar: "日历", tasks: "任务", files: "文件", vault: "保险库", emails: "邮箱", links: "链接", trips: "旅行", places: "地点", memories: "回忆", media: "媒体", videos: "视频", music: "音乐", categories: "分类", settings: "设置", more: "更多", organize: "整理今天", library: "你的资料库", signIn: "登录", signOut: "退出登录", account: "我的账户", language: "语言", guide: "使用指南", learn: "探索所有功能" },
};

type LanguageContextValue = { language: AppLanguage; setLanguage: (language: AppLanguage) => void; t: (key: string) => string; meta: typeof languageMeta[AppLanguage]; languages: typeof languageMeta };
const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguage] = useState<AppLanguage>(() => {
    const requested = new URLSearchParams(window.location.search).get("lang");
    if (requested && requested in languageMeta) return requested as AppLanguage;
    return (localStorage.getItem("vault-language") as AppLanguage) || "ar";
  });
  const meta = languageMeta[language];
  useEffect(() => { document.documentElement.lang = language; document.documentElement.dir = meta.dir; localStorage.setItem("vault-language", language); }, [language, meta.dir]);
  const value = useMemo(() => ({ language, setLanguage, meta, languages: languageMeta, t: (key: string) => copy[language][key] || copy.ar[key] || key }), [language, meta]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used within LanguageProvider");
  return context;
}
