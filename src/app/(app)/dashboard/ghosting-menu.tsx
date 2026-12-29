"use client";

import { useTransition } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { FilterMenu } from "@/components/ui/filter-menu";
import { setGhostingDays } from "@/lib/actions/preferences";

const CHOICES = [7, 10, 14, 21, 30, 45, 60];

/** Velg hvor lenge en søknad kan stå stille før den vises på kortet. */
export function GhostingMenu({ days }: { days: number }) {
  const t = useTranslations("dashboard");
  const [pending, start] = useTransition();
  const options = [...new Set([...CHOICES, days])].sort((a, b) => a - b);
  return (
    <div className={pending ? "opacity-60" : undefined}>
      <FilterMenu
        variant="ghost"
        align="right"
        label={t("ghostedDays", { days })}
        value={String(days)}
        active={false}
        onChange={(v) =>
          start(async () => {
            const res = await setGhostingDays(Number(v));
            if (!res.ok) toast.error(res.error);
          })
        }
        options={options.map((d) => ({ value: String(d), label: t("ghostedDays", { days: d }) }))}
      />
    </div>
  );
}
