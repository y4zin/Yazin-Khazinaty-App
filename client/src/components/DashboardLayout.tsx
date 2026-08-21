import { useAuth } from "@/_core/hooks/useAuth";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { startLogin } from "@/const";
import { useIsMobile } from "@/hooks/useMobile";
import {
  Archive,
  Bookmark,
  CalendarDays,
  ChevronDown,
  FolderOpen,
  Inbox,
  LayoutDashboard,
  LogOut,
  Settings,
  ShieldCheck,
  Tag,
} from "lucide-react";
import { useLocation } from "wouter";

const menuItems = [
  { icon: LayoutDashboard, label: "نظرة عامة", path: "/" },
  { icon: Inbox, label: "البريد", path: "/emails" },
  { icon: Bookmark, label: "الروابط", path: "/links" },
  { icon: FolderOpen, label: "الملفات", path: "/files" },
  { icon: CalendarDays, label: "المهام", path: "/tasks" },
  { icon: Archive, label: "الرحلات", path: "/trips" },
  { icon: ShieldCheck, label: "الخزنة", path: "/vault" },
  { icon: Tag, label: "تصنيفاتي", path: "/categories" },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  if (!user) {
    return (
      <div dir="rtl" className="min-h-screen grid place-items-center bg-[#f5f4fb] px-5 dark:bg-[#11111d]">
        <section className="w-full max-w-md rounded-[2rem] border border-white/60 bg-white/85 p-9 text-center shadow-2xl shadow-indigo-950/10 backdrop-blur dark:border-white/10 dark:bg-[#1a1a2b]/90">
          <div className="mx-auto mb-6 grid h-16 w-16 place-items-center rounded-3xl bg-[#26223b] text-white shadow-xl shadow-violet-900/20">
            <ShieldCheck className="h-8 w-8" />
          </div>
          <p className="mb-2 text-sm font-semibold text-violet-600">خزنتك الخاصة</p>
          <h1 className="text-3xl font-bold tracking-tight">مرحباً بك في خزينتي</h1>
          <p className="mt-3 leading-7 text-muted-foreground">سجّل الدخول للوصول إلى معلوماتك وملفاتك الشخصية ضمن مساحة منظمة وآمنة.</p>
          <Button onClick={() => startLogin()} className="mt-8 h-12 w-full rounded-2xl bg-[#26223b] text-base hover:bg-[#3a335c]">تسجيل الدخول</Button>
        </section>
      </div>
    );
  }

  return (
    <SidebarProvider defaultOpen>
      <VaultShell>{children}</VaultShell>
    </SidebarProvider>
  );
}

function VaultShell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const [location, setLocation] = useLocation();
  const isMobile = useIsMobile();
  const active = menuItems.find(item => item.path === location) ?? (location === "/settings" ? { label: "الإعدادات" } : menuItems[0]);
  const initials = (user?.name || user?.email || "خ").slice(0, 1).toUpperCase();

  return (
    <div dir="rtl" className="flex min-h-screen w-full bg-background text-foreground">
      <Sidebar side="right" collapsible="icon" className="vault-sidebar border-l border-[#e8e5f0] dark:border-white/10">
        <SidebarHeader className="h-24 px-4 pt-4">
          <button onClick={() => setLocation("/")} className="flex w-full items-center gap-3 rounded-2xl px-2 py-2 text-right outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#26223b] text-white shadow-lg shadow-violet-900/20">
              <ShieldCheck className="h-6 w-6" />
            </span>
            <span className="min-w-0 group-data-[collapsible=icon]:hidden">
              <strong className="block truncate text-base tracking-tight">خزينتي</strong>
              <small className="mt-0.5 block truncate text-[11px] font-medium text-muted-foreground">مساحتك الشخصية</small>
            </span>
          </button>
        </SidebarHeader>

        <SidebarContent className="px-3 py-2">
          <p className="px-3 pb-2 text-[10px] font-bold tracking-[0.16em] text-muted-foreground group-data-[collapsible=icon]:hidden">مركز التحكم</p>
          <SidebarMenu className="gap-1">
            {menuItems.map(item => {
              const activeItem = location === item.path;
              return (
                <SidebarMenuItem key={item.path}>
                  <SidebarMenuButton
                    isActive={activeItem}
                    tooltip={item.label}
                    onClick={() => setLocation(item.path)}
                    className="h-11 rounded-xl px-3 text-sm font-medium data-[active=true]:bg-[#eeebff] data-[active=true]:text-[#4a3fb5] dark:data-[active=true]:bg-violet-400/15 dark:data-[active=true]:text-violet-200"
                  >
                    <item.icon className="h-[18px] w-[18px]" />
                    <span>{item.label}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
          <div className="mt-6 border-t border-[#ece9f2] pt-4 dark:border-white/10">
            <SidebarMenu className="gap-1">
              <SidebarMenuItem>
                <SidebarMenuButton isActive={location === "/settings"} tooltip="الإعدادات" onClick={() => setLocation("/settings")} className="h-11 rounded-xl px-3 text-sm font-medium">
                  <Settings className="h-[18px] w-[18px]" />
                  <span>الإعدادات</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </div>
        </SidebarContent>

        <SidebarFooter className="p-3">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex w-full items-center gap-3 rounded-2xl bg-[#f5f4fa] px-2 py-2 text-right transition-colors hover:bg-[#eeebf5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:bg-white/5 dark:hover:bg-white/10 group-data-[collapsible=icon]:justify-center">
                <Avatar className="h-9 w-9 shrink-0 border-2 border-white shadow-sm dark:border-white/10">
                  <AvatarFallback className="bg-[#dcd5ff] text-sm font-bold text-[#4a3fb5] dark:bg-violet-400/20 dark:text-violet-200">{initials}</AvatarFallback>
                </Avatar>
                <span className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
                  <strong className="block truncate text-sm">{user?.name || "حسابي"}</strong>
                  <small className="block truncate pt-0.5 text-[11px] text-muted-foreground">{user?.email || "مساحة خاصة"}</small>
                </span>
                <ChevronDown className="h-4 w-4 text-muted-foreground group-data-[collapsible=icon]:hidden" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-56 rounded-xl p-1 text-right" >
              <DropdownMenuItem onClick={() => setLocation("/settings")} className="cursor-pointer rounded-lg py-2.5">إعدادات الحساب</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={logout} className="cursor-pointer rounded-lg py-2.5 text-destructive focus:text-destructive"><LogOut className="ml-2 h-4 w-4" />تسجيل الخروج</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarFooter>
      </Sidebar>

      <SidebarInset className="!w-auto min-w-0 flex-1 bg-[#f7f6fb] dark:bg-[#11111d]">
        {isMobile && (
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#e8e5f0] bg-background/90 px-4 backdrop-blur dark:border-white/10">
            <div className="flex items-center gap-2"><SidebarTrigger className="rounded-xl" /><span className="font-bold">{active.label}</span></div>
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-[#26223b] text-white"><ShieldCheck className="h-4 w-4" /></span>
          </header>
        )}
        <main className="min-h-screen">{children}</main>
      </SidebarInset>
    </div>
  );
}
