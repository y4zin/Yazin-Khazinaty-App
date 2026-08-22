import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CheckCircle2, ChevronDown } from "lucide-react";
import { useEffect, useState } from "react";

type PickedSelect = { element: HTMLSelectElement; title: string; options: Array<{ value: string; label: string; selected: boolean }> };

/**
 * Several legacy controls still use HTMLSelectElement for form compatibility.
 * This bridge prevents their browser-native pickers and renders a single vault-styled chooser instead.
 */
export default function NativeSelectShield() {
  const [picked, setPicked] = useState<PickedSelect | null>(null);

  useEffect(() => {
    const intercept = (event: PointerEvent) => {
      const target = event.target instanceof Element ? event.target.closest("select") : null;
      if (!(target instanceof HTMLSelectElement) || target.disabled) return;
      event.preventDefault();
      event.stopPropagation();
      const label = target.closest("label")?.innerText?.trim() || target.getAttribute("aria-label") || "اختر قيمة";
      setPicked({ element: target, title: label, options: Array.from(target.options).map(option => ({ value: option.value, label: option.text, selected: option.selected })) });
    };
    document.addEventListener("pointerdown", intercept, true);
    return () => document.removeEventListener("pointerdown", intercept, true);
  }, []);

  const choose = (value: string) => {
    if (!picked) return;
    picked.element.value = value;
    picked.element.dispatchEvent(new Event("input", { bubbles: true }));
    picked.element.dispatchEvent(new Event("change", { bubbles: true }));
    setPicked(null);
  };

  return <Dialog open={Boolean(picked)} onOpenChange={open => !open && setPicked(null)}><DialogContent dir="rtl" className="max-w-md overflow-hidden rounded-[1.6rem] border border-violet-200 bg-card p-0 shadow-2xl dark:border-violet-300/20"><DialogHeader className="border-b border-border bg-[linear-gradient(120deg,#f7f5ff,#fff)] px-5 py-5 text-right dark:bg-[linear-gradient(120deg,rgba(124,108,250,.14),rgba(255,255,255,.02))]"><DialogTitle className="flex items-center gap-2 text-base"><span className="grid h-9 w-9 place-items-center rounded-xl bg-[#eeeaff] text-[#5b4eb9] dark:bg-violet-400/15 dark:text-violet-200"><ChevronDown className="h-4 w-4" /></span>{picked?.title || "اختر قيمة"}</DialogTitle><DialogDescription className="mt-1 text-xs">اختر خياراً من القائمة المتناسقة.</DialogDescription></DialogHeader><div className="max-h-[55vh] space-y-2 overflow-y-auto p-4">{picked?.options.map(option => <button type="button" key={option.value} onClick={() => choose(option.value)} className={`flex min-h-12 w-full items-center justify-between rounded-xl border px-4 text-right text-sm font-semibold transition-colors ${option.selected ? "border-[#7163d4] bg-[#efedff] text-[#5044ae] dark:border-violet-300/40 dark:bg-violet-400/15 dark:text-violet-100" : "border-border bg-card hover:bg-muted"}`}><span>{option.label}</span>{option.selected ? <CheckCircle2 className="h-4 w-4" /> : <span className="h-4 w-4 rounded-full border border-muted-foreground/35" />}</button>)}</div><div className="border-t border-border p-4"><Button type="button" variant="outline" onClick={() => setPicked(null)} className="h-10 w-full rounded-xl">إلغاء</Button></div></DialogContent></Dialog>;
}
