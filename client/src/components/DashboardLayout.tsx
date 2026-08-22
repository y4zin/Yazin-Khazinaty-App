import { useAuth } from "@/_core/hooks/useAuth";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { startLogin } from "@/const";
import { useLanguage } from "@/contexts/LanguageContext";
import { trpc } from "@/lib/trpc";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Archive,
  Bookmark,
  CalendarDays,
  ChevronDown,
  FolderOpen,
  Grid2X2,
  Inbox,
  LayoutDashboard,
  LibraryBig,
  Languages,
  LogOut,
  Menu,
  MoreHorizontal,
  Music2,
  MapPinned,
  Settings,
  ShieldCheck,
  Tag,
  Heart,
  Video,
} from "lucide-react";
import { useMemo, useState } from "react";
import { useLocation } from "wouter";

type NavItem = { icon: typeof LayoutDashboard; label: string; path: string };

const coreItems: NavItem[] = [
  { icon: LayoutDashboard, label: "home", path: "/" },
  { icon: CalendarDays, label: "calendar", path: "/calendar" },
  { icon: Grid2X2, label: "tasks", path: "/tasks" },
  { icon: FolderOpen, label: "files", path: "/files" },
  { icon: ShieldCheck, label: "vault", path: "/vault" },
];

const libraryItems: NavItem[] = [
  { icon: Inbox, label: "emails", path: "/emails" },
  { icon: Bookmark, label: "links", path: "/links" },
  { icon: Archive, label: "trips", path: "/trips" },
  { icon: MapPinned, label: "places", path: "/places" },
  { icon: Heart, label: "memories", path: "/memories" },
  { icon: LibraryBig, label: "media", path: "/media" },
  { icon: Video, label: "videos", path: "/media?tab=video" },
  { icon: Music2, label: "music", path: "/media?tab=audio" },
  { icon: Tag, label: "categories", path: "/categories" },
];

function isActive(pathname: string, path: string) {
  return path === "/" ? pathname === "/" : pathname === path || pathname.startsWith(`${path}/`);
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { t, meta } = useLanguage();
  const [authChoice, setAuthChoice] = useState<"account" | "local" | null>(() => {
    try { const saved = localStorage.getItem("vault-auth-choice"); return saved === "account" || saved === "local" ? saved : null; } catch { return null; }
  });
  const chooseAuth = (choice: "account" | "local") => {
    try { localStorage.setItem("vault-auth-choice", choice); } catch { /* Private webviews can block local storage. */ }
    setAuthChoice(choice);
    if (choice === "account") startLogin();
  };
  if (!user) {
    return <div dir={meta.dir} className="grid min-h-screen place-items-center bg-[#f5f4fb] px-5 dark:bg-[#10111a]"><section className="w-full max-w-md rounded-[1.75rem] border border-white/70 bg-white p-7 text-center shadow-[0_30px_80px_-45px_rgba(37,31,75,.55)] dark:border-white/10 dark:bg-[#1b1d29]"><div className="mx-auto mb-5 grid h-15 w-15 place-items-center rounded-2xl bg-[#27243d] text-white shadow-xl shadow-violet-950/20"><ShieldCheck className="h-7 w-7" /></div><p className="text-xs font-bold tracking-[.15em] text-[#7265ce]">{t("app")}</p><h1 className="mt-2 text-2xl font-bold">اختر طريقة البدء</h1><p className="mt-3 text-sm leading-6 text-muted-foreground">سجّل الدخول لحفظ معلوماتك ومزامنتها بين أجهزتك، أو اختر المتابعة محلياً الآن. يُحفظ اختيارك ولا يظهر طلب الدخول تلقائياً مرة أخرى.</p><div className="mt-7 grid gap-3"><Button onClick={() => chooseAuth("account")} className="h-12 w-full rounded-2xl bg-[#27243d] hover:bg-[#3a3558]">تسجيل الدخول أو إنشاء حساب</Button><Button variant="outline" onClick={() => chooseAuth("local")} className="h-12 w-full rounded-2xl">{authChoice === "local" ? "تم اختيار الاستخدام المحلي" : "المتابعة محلياً على هذا الجهاز"}</Button></div><p className="mt-4 text-xs leading-5 text-muted-foreground">يمكنك تغيير الخيار وربط حسابك لاحقاً من الإعدادات عند تسجيل الدخول.</p></section></div>;
  }
  return <VaultShell>{children}</VaultShell>;
}

function VaultShell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const { t, meta } = useLanguage();
  const preferencesQuery = trpc.preferences.get.useQuery(undefined, { enabled: Boolean(user) });
  const [location, setLocation] = useLocation();
  const [moreOpen, setMoreOpen] = useState(false);
  const initials = (user?.name || user?.email || "خ").slice(0, 1).toUpperCase();
  const appName = preferencesQuery.data?.appName?.trim() || t("app");
  const activeItem = useMemo(() => [...coreItems, ...libraryItems, { icon: Settings, label: "settings", path: "/settings" }].find(item => isActive(location, item.path)) ?? coreItems[0], [location]);
  const navigate = (path: string) => { setMoreOpen(false); setLocation(path); };

  const sideClass = meta.dir === "rtl" ? "right-0 border-l" : "left-0 border-r";
  const mainClass = meta.dir === "rtl" ? "lg:pr-[272px]" : "lg:pl-[272px]";
  return <div dir={meta.dir} className="min-h-screen bg-[#f6f5fa] text-foreground dark:bg-[#11121a]">
    <aside className={`fixed inset-y-0 ${sideClass} z-40 hidden w-[272px] flex-col border-[#e9e6f1] bg-white/85 px-4 py-5 backdrop-blur-xl dark:border-white/10 dark:bg-[#191a25]/90 lg:flex`}>
      <button onClick={() => navigate("/")} className="flex items-center gap-3 rounded-2xl px-2 py-2 text-start"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#27243d] text-white shadow-lg shadow-violet-950/20"><ShieldCheck className="h-5 w-5" /></span><span><strong className="block max-w-44 truncate text-base">{appName}</strong><small className="mt-0.5 block text-[11px] text-muted-foreground">{t("space")}</small></span></button>
      <nav className="mt-7 space-y-1"><p className="px-3 pb-2 text-[10px] font-bold tracking-[.15em] text-muted-foreground">{t("organize")}</p>{coreItems.map(item => <NavButton item={item} active={isActive(location, item.path)} onClick={() => navigate(item.path)} key={item.path} />)}<p className="px-3 pb-2 pt-6 text-[10px] font-bold tracking-[.15em] text-muted-foreground">{t("library")}</p>{libraryItems.map(item => <NavButton item={item} active={isActive(location, item.path)} onClick={() => navigate(item.path)} key={item.path} />)}</nav>
      <div className="mt-auto border-t border-[#ece9f2] pt-4 dark:border-white/10"><NavButton item={{ icon: Settings, label: "settings", path: "/settings" }} active={isActive(location, "/settings")} onClick={() => navigate("/settings")} /><LanguagePicker /><div className="mt-4 flex items-center gap-3 rounded-2xl bg-[#f5f3fa] p-2.5 dark:bg-white/5"><Avatar className="h-9 w-9"><AvatarFallback className="bg-[#ded7ff] text-sm font-bold text-[#5145b2]">{initials}</AvatarFallback></Avatar><span className="min-w-0 flex-1"><strong className="block truncate text-sm">{user?.name || t("account")}</strong><small className="block truncate text-[11px] text-muted-foreground">{user?.email}</small></span><button onClick={logout} aria-label={t("signOut")} className="grid h-8 w-8 place-items-center rounded-xl text-muted-foreground hover:bg-white hover:text-rose-600 dark:hover:bg-white/10"><LogOut className="h-4 w-4" /></button></div></div>
    </aside>

    <header className="sticky top-0 z-30 flex h-15 items-center justify-between border-b border-[#e9e6f1] bg-[#fdfcff]/92 px-4 backdrop-blur-xl dark:border-white/10 dark:bg-[#151621]/92 lg:hidden"><button onClick={() => setMoreOpen(true)} className="grid h-10 w-10 place-items-center rounded-xl bg-white text-[#3a3558] shadow-sm dark:bg-white/8 dark:text-white"><Menu className="h-5 w-5" /></button><div className="min-w-0 text-center"><p className="truncate text-[10px] font-bold tracking-[.12em] text-[#7265ce]">{appName}</p><p className="mt-0.5 text-sm font-bold">{t(activeItem.label)}</p></div><button onClick={() => navigate("/settings")} className="grid h-10 w-10 place-items-center rounded-xl bg-[#27243d] text-white shadow-lg shadow-violet-950/15"><ShieldCheck className="h-4 w-4" /></button></header>

    <main className={`min-h-screen pb-24 lg:pb-0 ${mainClass}`}>{children}</main>

    <nav className="fixed inset-x-0 bottom-0 z-40 flex h-[76px] items-center justify-around border-t border-[#e6e3ee] bg-white/95 px-2 pb-[env(safe-area-inset-bottom)] pt-1 backdrop-blur-xl dark:border-white/10 dark:bg-[#191a25]/95 lg:hidden">{coreItems.slice(0, 4).map(item => <MobileNavButton item={item} active={isActive(location, item.path)} onClick={() => navigate(item.path)} key={item.path} />)}<MobileNavButton item={{ icon: MoreHorizontal, label: "more", path: "#" }} active={moreOpen} onClick={() => setMoreOpen(true)} /></nav>
    {moreOpen && <div className="fixed inset-0 z-50 bg-[#171420]/35 backdrop-blur-[1px] lg:hidden" onClick={() => setMoreOpen(false)}><section className="absolute inset-x-3 bottom-[86px] rounded-[1.6rem] border border-white/70 bg-white p-4 shadow-2xl dark:border-white/10 dark:bg-[#1b1c28]" onClick={event => event.stopPropagation()}><div className="mb-3 flex items-center justify-between"><div><p className="font-bold">{t("more")}</p><p className="mt-1 text-xs text-muted-foreground">{t("learn")}</p></div><button onClick={() => setMoreOpen(false)} className="grid h-9 w-9 place-items-center rounded-xl bg-muted"><ChevronDown className="h-4 w-4" /></button></div><LanguagePicker /><div className="mt-3 grid grid-cols-3 gap-2">{[...libraryItems, coreItems[4], { icon: Settings, label: "settings", path: "/settings" }].map(item => <button onClick={() => navigate(item.path)} className={`flex min-h-20 flex-col items-center justify-center gap-2 rounded-2xl p-2 text-xs font-semibold ${isActive(location, item.path) ? "bg-[#eeeaff] text-[#5548ba] dark:bg-violet-400/15 dark:text-violet-200" : "bg-muted/70 text-muted-foreground"}`} key={item.path}><item.icon className="h-5 w-5" />{t(item.label)}</button>)}</div></section></div>}
  </div>;
}

function NavButton({ item, active, onClick }: { item: NavItem; active: boolean; onClick: () => void }) {
  const { t } = useLanguage();
  return <button onClick={onClick} className={`flex h-11 w-full items-center gap-3 rounded-xl px-3 text-start text-sm font-semibold transition-colors ${active ? "bg-[#eeeaff] text-[#5548ba] dark:bg-violet-400/15 dark:text-violet-200" : "text-muted-foreground hover:bg-[#f6f4fb] hover:text-foreground dark:hover:bg-white/5"}`}><item.icon className="h-[18px] w-[18px]" /><span>{t(item.label)}</span></button>;
}

function MobileNavButton({ item, active, onClick }: { item: NavItem; active: boolean; onClick: () => void }) {
  const { t } = useLanguage();
  return <button onClick={onClick} className={`flex h-14 min-w-14 flex-col items-center justify-center gap-1 rounded-2xl px-2 text-[10px] font-bold ${active ? "bg-[#eeeaff] text-[#5548ba] dark:bg-violet-400/15 dark:text-violet-200" : "text-muted-foreground"}`}><item.icon className="h-5 w-5" /><span>{t(item.label)}</span></button>;
}

function LanguagePicker() {
  const { language, setLanguage, languages, t } = useLanguage();
  return <div className="mt-3 flex items-center gap-2 rounded-xl bg-muted/65 p-2"><Languages className="h-4 w-4 text-[#6256c4]" /><Select value={language} onValueChange={value => setLanguage(value as keyof typeof languages)}><SelectTrigger className="h-8 flex-1 border-0 bg-transparent text-xs shadow-none"><SelectValue placeholder={t("language")} /></SelectTrigger><SelectContent className="z-[90] rounded-xl"><SelectItem value="ar">العربية</SelectItem><SelectItem value="en">English</SelectItem></SelectContent></Select></div>;
}
