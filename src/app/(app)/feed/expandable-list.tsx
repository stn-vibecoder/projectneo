"use client";

import { Children, useState } from "react";
import { useTranslations } from "next-intl";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

/** Så mange rader vises i hver gruppe før «Vis alle». */
const INITIAL = 12;

/** Liste som viser de første radene og resten på forespørsel, så lange grupper ikke tar over siden. */
export function ExpandableList({ children }: { children: React.ReactNode }) {
  const t = useTranslations("feed");
  const [open, setOpen] = useState(false);
  const rows = Children.toArray(children);
  // Bare noen få ekstra rader: vis dem heller enn en knapp.
  const long = rows.length > INITIAL + 3;

  return (
    <>
      <ul className="divide-y divide-border/60">{long && !open ? rows.slice(0, INITIAL) : rows}</ul>
      {long && (
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className="mt-1 flex h-11 w-full items-center justify-center gap-1.5 rounded-xl text-[13px] font-medium text-muted transition-colors hover:bg-surface-muted/60 hover:text-foreground"
        >
          {open ? t("showLess") : t("showAll", { count: rows.length })}
          <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} />
        </button>
      )}
    </>
  );
}
