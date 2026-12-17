"use client";

import { useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { CityIcon } from "@/components/city-icon";
import { CITIES, type City } from "@/lib/domain";
import { cn } from "@/lib/utils";

/**
 * Byknapper øverst i Stillinger. Klikk på en by slår den av eller på.
 * Valget ligger i adressen (?city=oslo,london), så det virker også uten innlogging.
 * Uten ?city vises brukerens byer fra Innstillinger.
 */
export function CityChips({ selected, defaults }: { selected: City[]; defaults: City[] }) {
  const t = useTranslations();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();

  function toggle(city: City) {
    const on = selected.includes(city);
    // Minst én by må være valgt.
    if (on && selected.length === 1) return;
    const nextCities = CITIES.filter((c) => (c === city ? !on : selected.includes(c)));
    const same = nextCities.length === defaults.length && nextCities.every((c) => defaults.includes(c));

    const next = new URLSearchParams(params.toString());
    if (same) next.delete("city");
    else next.set("city", nextCities.join(","));
    const s = next.toString();
    startTransition(() => router.replace(s ? `${pathname}?${s}` : pathname, { scroll: false }));
  }

  return (
    <span className={cn("mt-3 flex flex-wrap items-center gap-1.5 transition-opacity", pending && "opacity-70")}>
      {CITIES.map((c) => {
        const on = selected.includes(c);
        return (
          <button
            key={c}
            type="button"
            aria-pressed={on}
            onClick={() => toggle(c)}
            title={on ? t("feed.cityHide") : t("feed.cityShow")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border py-1 pl-2 pr-3 text-xs font-medium transition-colors",
              on
                ? "border-gold/50 bg-gold-soft text-foreground"
                : "border-border bg-transparent text-muted hover:border-gold/40 hover:text-foreground",
            )}
          >
            <CityIcon city={c} className={on ? "text-gold" : "text-muted"} />
            {t(`enums.city.${c}`)}
          </button>
        );
      })}
    </span>
  );
}
