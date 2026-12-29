"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { LogOut, UserRound } from "lucide-react";
import type { Account } from "@/components/app-nav";
import { ThemeToggle } from "@/components/theme-toggle";
import { usePopover } from "@/components/ui/filter-menu";
import { Input } from "@/components/ui/form";
import { signOut } from "@/lib/actions/auth";
import { updateDisplayName } from "@/lib/actions/preferences";
import { cn } from "@/lib/utils";

/**
 * Kontomenyen: navn, tema og utlogging. Ligger nederst i sidemenyen på stor
 * skjerm («sidebar») og øverst til høyre på mobil («header»).
 */
export function AccountMenu({ account, placement }: { account: Account; placement: "sidebar" | "header" }) {
  const t = useTranslations("account");
  const tNav = useTranslations("nav");
  const { open, setOpen, ref } = usePopover();
  const [name, setName] = useState(account.name ?? "");
  const [pending, start] = useTransition();
  const sidebar = placement === "sidebar";

  function saveName() {
    if (name.trim() === (account.name ?? "")) return;
    start(async () => {
      const res = await updateDisplayName(name);
      if (res.ok) toast.success(t("nameSaved"));
      else toast.error(res.error);
    });
  }

  return (
    <div ref={ref} className={cn("relative", sidebar && "min-w-0 flex-1")}>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={t("title")}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "flex h-9 items-center rounded-lg text-sidebar-muted transition-colors hover:bg-sidebar-hover hover:text-sidebar-foreground",
          sidebar ? "w-full gap-3 px-3 text-sm" : "w-9 justify-center",
          open && "bg-sidebar-hover text-sidebar-foreground",
        )}
      >
        <UserRound className={cn("shrink-0", sidebar ? "size-4" : "size-[18px]")} />
        {sidebar && <span className="truncate">{account.name || account.email || t("title")}</span>}
      </button>
      {open && (
        <div
          role="dialog"
          aria-label={t("title")}
          className={cn(
            "absolute z-40 flex w-72 flex-col gap-4 rounded-2xl border border-border bg-surface p-4 text-foreground shadow-lg shadow-black/10 dark:shadow-black/40",
            sidebar ? "bottom-full left-0 mb-2" : "right-0 top-full mt-2",
          )}
        >
          <form
            className={cn(pending && "opacity-60")}
            onSubmit={(e) => {
              e.preventDefault();
              saveName();
            }}
          >
            <label htmlFor={`account-name-${placement}`} className="mb-1.5 block text-[13px] font-medium">
              {t("name")}
            </label>
            {/* Lagres når du trykker Enter eller går ut av feltet. */}
            <Input
              id={`account-name-${placement}`}
              value={name}
              maxLength={80}
              placeholder={t("namePlaceholder")}
              onChange={(e) => setName(e.target.value)}
              onBlur={saveName}
            />
          </form>
          <div className="flex items-center justify-between gap-3">
            <span className="text-[13px] font-medium">{t("theme")}</span>
            <ThemeToggle />
          </div>
          {account.mode !== "local" && (
            <div className="border-t border-border pt-3">
              {account.email && <p className="mb-2 truncate text-xs text-muted">{account.email}</p>}
              <form action={signOut}>
                <button
                  type="submit"
                  className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2 text-sm hover:bg-surface-muted"
                >
                  <LogOut className="size-4 text-muted" />
                  {tNav("signOut")}
                </button>
              </form>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
