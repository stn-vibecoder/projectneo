"use client";

import { useEffect, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  Briefcase,
  CalendarRange,
  CircleHelp,
  ClipboardCheck,
  Cpu,
  Factory,
  Landmark,
  Leaf,
  Search,
  Shapes,
  Snowflake,
  Star,
  Sun,
  X,
} from "lucide-react";
import { CityIcon } from "@/components/city-icon";
import {
  CITIES,
  INDUSTRIES,
  PERIODS,
  type City,
  type Industry,
  type Period,
} from "@/lib/domain";
import { cn } from "@/lib/utils";

const FILTER_KEYS = [
  "watch",
  "city",
  "industry",
  "period",
  "deadline",
  "q",
] as const;

const INDUSTRY_ICONS: Record<Industry, React.ReactNode> = {
  finance: <Landmark />,
  consulting: <Briefcase />,
  audit: <ClipboardCheck />,
  tech: <Cpu />,
  industry: <Factory />,
  other: <Shapes />,
};

const PERIOD_ICONS: Record<Period, React.ReactNode> = {
  summer: <Sun />,
  autumn: <Leaf />,
  winter: <Snowflake />,
  full_year: <CalendarRange />,
  unknown: <CircleHelp />,
};

const sameSet = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((x) => b.includes(x));

/** Én klikkbar knapp i filterpanelet. Gulltonet når den er valgt. */
function Chip({
  on,
  onClick,
  icon,
  title,
  children,
}: {
  on: boolean;
  onClick: () => void;
  icon?: React.ReactNode;
  title?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      title={title}
      className={cn(
        "inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-[13px] font-medium transition-colors [&_svg]:size-3.5 [&_svg]:shrink-0",
        icon && "pl-2.5",
        on
          ? "border-gold/50 bg-gold-soft text-foreground [&_svg]:text-gold"
          : "border-border bg-transparent text-muted hover:border-gold/40 hover:text-foreground",
      )}
    >
      {icon}
      {children}
    </button>
  );
}

/** En rad med overskrift til venstre (over på mobil) og knapper til høyre. */
function Row({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-2 sm:grid-cols-[6rem_1fr] sm:items-center">
      <span className="eyebrow text-muted">{label}</span>
      {/* På mobil: én linje som kan sveipes sidelengs, så panelet ikke blir for høyt. */}
      <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
        {children}
      </div>
    </div>
  );
}

export function FeedFilters({
  cities,
  defaultCities,
  industries,
  defaultIndustries,
  periods,
  deadline,
  sort,
  watch,
  count,
  watchCount,
  signedIn,
}: {
  cities: City[];
  defaultCities: City[];
  industries: Industry[];
  defaultIndustries: Industry[];
  periods: Period[];
  deadline: string;
  sort: string;
  watch: boolean;
  count: number;
  watchCount: number;
  signedIn: boolean;
}) {
  const t = useTranslations();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState(params.get("q") ?? "");

  function update(changes: Record<string, string>) {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(changes)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    const s = next.toString();
    startTransition(() =>
      router.replace(s ? `${pathname}?${s}` : pathname, { scroll: false }),
    );
  }

  /**
   * Byer og bransjer: minst én må være valgt. Er utvalget likt standardvalget
   * (fra Innstillinger), fjernes parameteren fra adressen.
   */
  function setRequired<T extends string>(
    key: string,
    all: readonly T[],
    value: T[],
    defaults: T[],
  ) {
    if (value.length === 0) return;
    const ordered = all.filter((x) => value.includes(x));
    update({ [key]: sameSet(ordered, defaults) ? "" : ordered.join(",") });
  }
  function toggle<T extends string>(list: T[], item: T): T[] {
    return list.includes(item)
      ? list.filter((x) => x !== item)
      : [...list, item];
  }

  // Søk med liten forsinkelse mens man skriver.
  useEffect(() => {
    if (q === (params.get("q") ?? "")) return;
    const id = setTimeout(() => update({ q: q.trim() }), 300);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const hasFilters = FILTER_KEYS.some((k) => params.get(k));
  const allCities = cities.length === CITIES.length;
  const allIndustries = industries.length === INDUSTRIES.length;

  const sortOptions = [
    { value: "deadline", label: t("feed.sortDeadline") },
    { value: "newest", label: t("feed.sortNewest") },
    { value: "company", label: t("feed.sortCompany") },
  ];

  return (
    <div
      className={cn(
        "mb-6 rounded-2xl border border-border bg-surface p-4 shadow-sm shadow-black/[0.03] transition-opacity sm:p-5",
        pending && "opacity-70",
      )}
    >
      {/* Søk: eget avrundet felt øverst i panelet */}
      <div className="relative flex items-center">
        <Search className="pointer-events-none absolute left-3.5 size-[18px] text-muted" />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t("feed.companyPlaceholder")}
          aria-label={t("feed.companyFilter")}
          className="h-12 w-full rounded-xl border border-transparent bg-surface-muted pl-11 pr-11 text-[15px] text-foreground transition-colors placeholder:text-muted/70 hover:border-border focus:border-accent/50 focus:bg-surface focus:outline-none [&::-webkit-search-cancel-button]:hidden"
        />
        {q && (
          <button
            type="button"
            onClick={() => {
              setQ("");
              update({ q: "" });
            }}
            aria-label={t("feed.clearSearch")}
            className="absolute right-2.5 flex size-7 items-center justify-center rounded-full text-muted hover:bg-surface-muted hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        )}
      </div>

      {/* Filtre: én rad per type */}
      <div className="mt-5 space-y-3">
        <Row label={t("feed.cityFilter")}>
          <Chip
            on={allCities}
            onClick={() =>
              setRequired("city", CITIES, [...CITIES], defaultCities)
            }
          >
            {t("feed.all")}
          </Chip>
          {CITIES.map((c) => (
            <Chip
              key={c}
              on={!allCities && cities.includes(c)}
              icon={<CityIcon city={c} />}
              // Fra «Alle»: klikk på én by viser bare den.
              onClick={() =>
                setRequired(
                  "city",
                  CITIES,
                  allCities ? [c] : toggle(cities, c),
                  defaultCities,
                )
              }
            >
              {t(`enums.city.${c}`)}
            </Chip>
          ))}
        </Row>

        <Row label={t("feed.industryFilter")}>
          <Chip
            on={allIndustries}
            onClick={() =>
              setRequired(
                "industry",
                INDUSTRIES,
                [...INDUSTRIES],
                defaultIndustries,
              )
            }
          >
            {t("feed.all")}
          </Chip>
          {INDUSTRIES.map((v) => (
            <Chip
              key={v}
              on={!allIndustries && industries.includes(v)}
              icon={INDUSTRY_ICONS[v]}
              onClick={() =>
                setRequired(
                  "industry",
                  INDUSTRIES,
                  allIndustries ? [v] : toggle(industries, v),
                  defaultIndustries,
                )
              }
            >
              {t(`enums.industry.${v}`)}
            </Chip>
          ))}
        </Row>

        <Row label={t("feed.periodFilter")}>
          <Chip
            on={periods.length === 0}
            onClick={() => update({ period: "" })}
          >
            {t("feed.all")}
          </Chip>
          {PERIODS.map((v) => (
            <Chip
              key={v}
              on={periods.includes(v)}
              icon={PERIOD_ICONS[v]}
              onClick={() => {
                const next = toggle(periods, v);
                update({
                  period:
                    next.length === PERIODS.length
                      ? ""
                      : PERIODS.filter((x) => next.includes(x)).join(","),
                });
              }}
            >
              {t(`enums.period.${v}`)}
            </Chip>
          ))}
        </Row>

        <Row label={t("feed.deadlineFilter")}>
          <Chip on={!deadline} onClick={() => update({ deadline: "" })}>
            {t("feed.all")}
          </Chip>
          {(["7", "30", "none"] as const).map((v) => (
            <Chip
              key={v}
              on={deadline === v}
              onClick={() => update({ deadline: deadline === v ? "" : v })}
            >
              {t(`feed.deadline${v === "none" ? "None" : v}`)}
            </Chip>
          ))}
        </Row>
      </div>

      {/* Bunnlinje: watchlist, nullstill, antall og sortering */}
      <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-border/70 pt-4">
        {signedIn && (
          <Chip
            on={watch}
            onClick={() => update({ watch: watch ? "" : "1" })}
            icon={<Star className={cn(watch && "fill-current")} />}
          >
            {t("watch.filter")}
            <span className="num text-[11px] opacity-70">{watchCount}</span>
          </Chip>
        )}
        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              setQ("");
              update(Object.fromEntries(FILTER_KEYS.map((k) => [k, ""])));
            }}
            className="inline-flex h-8 items-center gap-1 rounded-full px-2 text-[13px] text-muted hover:text-foreground"
          >
            <X className="size-3.5" />
            {t("common.clearFilters")}
          </button>
        )}

        <span className="ml-auto text-[13px] font-medium tabular-nums text-foreground">
          {t("feed.results", { count })}
        </span>
        {/* Sortering: hel bredde på mobil, ved siden av antallet ellers. */}
        <div
          role="group"
          aria-label={t("feed.sort")}
          className="flex h-8 w-full items-center rounded-full border border-border bg-surface p-[2px] sm:w-auto"
        >
          {sortOptions.map((o) => (
            <button
              key={o.value}
              type="button"
              aria-pressed={sort === o.value}
              onClick={() =>
                update({ sort: o.value === "deadline" ? "" : o.value })
              }
              className={cn(
                "h-[26px] flex-1 whitespace-nowrap rounded-full px-3 text-[12.5px] sm:flex-none font-medium transition-colors",
                sort === o.value
                  ? "bg-accent text-accent-foreground"
                  : "text-muted hover:text-foreground",
              )}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
