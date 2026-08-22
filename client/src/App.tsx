import { Toaster } from "@/components/ui/sonner";
import NativeSelectShield from "@/components/NativeSelectShield";
import { TooltipProvider } from "@/components/ui/tooltip";
import { lazy, Suspense } from "react";
import { Route, Router as WouterRouter, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import { LanguageProvider } from "./contexts/LanguageContext";
import NotFound from "./pages/NotFound";

const Home = lazy(() => import("./pages/Home"));

function AppRouter() {
  const base = import.meta.env.BASE_URL.replace(/\/$/, "");
  return (
    <WouterRouter base={base || undefined}>
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/calendar" component={Home} />
      <Route path="/places" component={Home} />
      <Route path="/memories" component={Home} />
      <Route path="/emails" component={Home} />
      <Route path="/links" component={Home} />
      <Route path="/files" component={Home} />
      <Route path="/media" component={Home} />
      <Route path="/tasks" component={Home} />
      <Route path="/trips" component={Home} />
      <Route path="/vault" component={Home} />
      <Route path="/categories" component={Home} />
      <Route path="/settings" component={Home} />
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
    </WouterRouter>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <LanguageProvider>
        <ThemeProvider defaultTheme="light" switchable>
          <TooltipProvider>
            <NativeSelectShield />
            <Toaster richColors position="top-center" toastOptions={{ classNames: { toast: "vault-toast", title: "vault-toast-title", description: "vault-toast-description", actionButton: "vault-toast-action", cancelButton: "vault-toast-cancel" } }} />
            <Suspense fallback={<div className="grid min-h-screen place-items-center bg-[#f6f5fa] text-sm text-muted-foreground dark:bg-[#11121a]">نجهز خزينتك...</div>}><AppRouter /></Suspense>
          </TooltipProvider>
        </ThemeProvider>
      </LanguageProvider>
    </ErrorBoundary>
  );
}
