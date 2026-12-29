"use client";

import { useRef } from "react";
import { useTranslations } from "next-intl";
import { Tags, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ApplicationStatus } from "@/lib/types";
import { StatusEditor } from "./status-editor";

/** Knappen «Rediger statuser» i Søknader: gi nytt navn, bytt farge og rekkefølge, eller legg til egne. */
export function StatusDialog({ statuses }: { statuses: ApplicationStatus[] }) {
  const t = useTranslations();
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <Button variant="secondary" onClick={() => ref.current?.showModal()}>
        <Tags />
        {t("statuses.title")}
      </Button>
      <dialog
        ref={ref}
        aria-labelledby="status-dialog-title"
        // Klikk utenfor (på selve dialogflaten) lukker.
        onClick={(e) => e.target === e.currentTarget && ref.current?.close()}
        className="m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-3xl overflow-hidden rounded-2xl border border-border bg-surface p-0 text-foreground shadow-2xl shadow-black/30 backdrop:bg-sidebar/60 backdrop:backdrop-blur-sm"
      >
        <div className="flex max-h-[85dvh] flex-col">
          <div className="flex items-start justify-between gap-4 border-b border-border px-4 py-4 sm:px-6">
            <div>
              <h2 id="status-dialog-title" className="font-serif text-xl font-semibold">
                {t("statuses.title")}
              </h2>
              <p className="mt-1 text-sm text-muted">{t("statuses.help")}</p>
            </div>
            <Button variant="ghost" size="icon-sm" aria-label={t("common.close")} onClick={() => ref.current?.close()}>
              <X />
            </Button>
          </div>
          <div className="overflow-y-auto px-4 pb-5 sm:px-6">
            <StatusEditor statuses={statuses} />
          </div>
        </div>
      </dialog>
    </>
  );
}
