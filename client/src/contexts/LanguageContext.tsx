import React, { createContext, useContext, useEffect, useMemo, useState } from "react";

export type AppLanguage = "ar" | "en";

const languageMeta: Record<AppLanguage, { name: string; dir: "rtl" | "ltr"; locale: string }> = {
  ar: { name: "العربية", dir: "rtl", locale: "ar-IQ" },
  en: { name: "English", dir: "ltr", locale: "en-US" },
};

const copy: Record<AppLanguage, Record<string, string>> = {
  ar: { app: "خزينتي", space: "مساحتك الشخصية", home: "الرئيسية", calendar: "التقويم", tasks: "المهام", files: "الملفات", vault: "الخزنة", emails: "البريد", links: "الروابط", trips: "الرحلات", places: "أماكني", memories: "ذكرياتي", media: "الوسائط", videos: "الفيديوهات", music: "الموسيقى", categories: "تصنيفاتي", settings: "الإعدادات", more: "المزيد", organize: "تنظيم يومك", library: "مكتبتك الخاصة", signIn: "تسجيل الدخول", signOut: "تسجيل الخروج", account: "حسابي", language: "اللغة", guide: "الكتالوج الإرشادي", learn: "اكتشف كل ما يمكنك فعله" },
  en: { app: "My Vault", space: "Your personal space", home: "Home", calendar: "Calendar", tasks: "Tasks", files: "Files", vault: "Vault", emails: "Email", links: "Links", trips: "Trips", places: "Places", memories: "Memories", media: "Media", videos: "Videos", music: "Music", categories: "Categories", settings: "Settings", more: "More", organize: "Organize your day", library: "Your library", signIn: "Sign in", signOut: "Sign out", account: "My account", language: "Language", guide: "Guidebook", learn: "Discover everything you can do" },
};

// النصوص الخاصة بعناوين الصفحات والأفعال المتكررة. أبقيناها منفصلة كي يظل قاموس
// التنقل قصيراً وسهل الصيانة، مع إتاحة ترجمة الواجهة الفعلية بدلاً من تغيير الاتجاه فقط.
const pageCopy: Record<AppLanguage, Record<string, string>> = {
  ar: { personalVault: "خزينتي الشخصية", homeTitle: "صباح الخير", homeSubtitle: "هذا ملخص منظم لمساحتك الشخصية اليوم.", calendarTitle: "تقويم حياتي", calendarSubtitle: "شاهد المواعيد والمهام والرحلات في مخطط يومي واحد.", placesTitle: "أماكني المحفوظة", placesSubtitle: "احفظ الأماكن المهمة واربطها بالخريطة والرحلات والذكريات.", memoriesTitle: "ذكرياتي", memoriesSubtitle: "اجمع الصور والفيديوهات والمذكرات في لحظات تعود إليها بسهولة.", emailsTitle: "حسابات البريد", emailsSubtitle: "احتفظ ببيانات حساباتك وملاحظاتك في مكان واحد.", linksTitle: "الروابط المفضلة", linksSubtitle: "اختصاراتك المهمة جاهزة دائماً للوصول السريع.", filesTitle: "الملفات والمجلدات", filesSubtitle: "نظّم مستنداتك وصورك ووسائطك في خزنتك.", mediaTitle: "مكتبة الوسائط", mediaSubtitle: "مكان موحد لصورك وفيديوهاتك وملفاتك الصوتية.", tasksTitle: "جدول المهام", tasksSubtitle: "رتّب أولوياتك وتابع ما يحتاج انتباهك.", tripsTitle: "سجل الرحلات", tripsSubtitle: "احتفظ بتفاصيل رحلاتك وروابطها وذكرياتها.", vaultTitle: "الخزنة الحساسة", vaultSubtitle: "قيمك الخاصة تبقى مخفية ومشفّرة حتى تختار كشفها.", categoriesTitle: "تصنيفاتي", categoriesSubtitle: "ألوان وأيقونات مشتركة تمنح كل محتواك ترتيباً موحداً.", settingsTitle: "الإعدادات", settingsSubtitle: "خصص التجربة والمظهر ومدة قفل الخزنة كما تريد.", addEvent: "حدث جديد", addPlace: "مكان جديد", addMemory: "ذكرى جديدة", addEmail: "إضافة بريد", addLink: "إضافة رابط", uploadFile: "رفع ملف", uploadMedia: "رفع وسائط", addTask: "مهمة جديدة", addTrip: "رحلة جديدة", addVault: "إضافة للخزنة", addCategory: "تصنيف جديد", toggleTheme: "تبديل المظهر", loadingContent: "نجهز محتوى خزنتك...", sectionLoadFailed: "تعذر تحميل هذا القسم", retry: "إعادة المحاولة", welcomeTitle: "أهلاً بك في خزينتك", welcomeText: "هناك أدوات كثيرة لتنظيم يومك وملفاتك وذكرياتك ومواقعك. افتح الكتالوج لتعرف كل قسم مع أمثلة عملية.", openGuide: "نقل للكتالوج", skipNow: "تخطي للوقت الراهن", skipForever: "تخطي للأبد" },
  en: { personalVault: "My personal vault", homeTitle: "Good morning", homeSubtitle: "A clear summary of your personal space for today.", calendarTitle: "My life calendar", calendarSubtitle: "See appointments, tasks, and trips in one daily view.", placesTitle: "My saved places", placesSubtitle: "Save important places and connect them to maps, trips, and memories.", memoriesTitle: "My memories", memoriesSubtitle: "Collect photos, videos, and notes in moments you can revisit easily.", emailsTitle: "Email accounts", emailsSubtitle: "Keep your account details and notes together.", linksTitle: "Favourite links", linksSubtitle: "Your important shortcuts are always ready for quick access.", filesTitle: "Files and folders", filesSubtitle: "Organize documents, photos, and media in your vault.", mediaTitle: "Media library", mediaSubtitle: "One place for your photos, videos, and audio files.", tasksTitle: "Task planner", tasksSubtitle: "Prioritize your work and follow what needs attention.", tripsTitle: "Trip journal", tripsSubtitle: "Keep trip details, links, and memories together.", vaultTitle: "Sensitive vault", vaultSubtitle: "Private values stay hidden and encrypted until you reveal them.", categoriesTitle: "My categories", categoriesSubtitle: "Shared colours and icons keep all your content organized.", settingsTitle: "Settings", settingsSubtitle: "Customize the experience, appearance, and vault lock time.", addEvent: "New event", addPlace: "New place", addMemory: "New memory", addEmail: "Add email", addLink: "Add link", uploadFile: "Upload file", uploadMedia: "Upload media", addTask: "New task", addTrip: "New trip", addVault: "Add to vault", addCategory: "New category", toggleTheme: "Toggle appearance", loadingContent: "Preparing your vault…", sectionLoadFailed: "Could not load this section", retry: "Try again", welcomeTitle: "Welcome to your vault", welcomeText: "You have many tools for organizing your day, files, memories, and places. Open the guide to learn each section through practical examples.", openGuide: "Open guidebook", skipNow: "Skip for now", skipForever: "Never show again" },
};

type LanguageContextValue = { language: AppLanguage; setLanguage: (language: AppLanguage) => void; t: (key: string) => string; meta: typeof languageMeta[AppLanguage]; languages: typeof languageMeta };
const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguage] = useState<AppLanguage>(() => {
    const requested = new URLSearchParams(window.location.search).get("lang");
    if (requested && requested in languageMeta) return requested as AppLanguage;
    return localStorage.getItem("vault-language") === "en" ? "en" : "ar";
  });
  const meta = languageMeta[language];
  useEffect(() => { document.documentElement.lang = language; document.documentElement.dir = meta.dir; localStorage.setItem("vault-language", language); }, [language, meta.dir]);
  const value = useMemo(() => ({ language, setLanguage, meta, languages: languageMeta, t: (key: string) => pageCopy[language][key] || copy[language][key] || pageCopy.ar[key] || copy.ar[key] || key }), [language, meta]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used within LanguageProvider");
  return context;
}
