"use client";

import { useEffect, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  ArrowUpDown,
  Briefcase,
  CalendarRange,
  CircleHelp,
  ClipboardCheck,
  Cpu,
  Factory,
  Hourglass,
  Landmark,
  Leaf,
  Search,
  Shapes,
  Snowflake,
  Sprout,
  Star,
  Sun,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { rememberFeedChoice } from "@/lib/actions/preferences";
import { CityIcon } from "@/components/city-icon";
import { FilterMenu, MultiFilterMenu } from "@/components/ui/filter-menu";
import {
  CITIES,
  INDUSTRIES,
  PERIODS,
  SPRING_WEEK,
  type City,
  type Industry,
  type Period,
} from "@/lib/domain";
import { cn } from "@/lib/utils";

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

export function FeedFilters({
  cities,
  industries,
  springWeek,
  periods,
  deadline,
  sort,
  watch,
  count,
  watchCount,
  signedIn,
}: {
  cities: City[];
  industries: Industry[];
  springWeek: boolean;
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
   * Byer og bransjer: minst én må være valgt. For innloggede huskes valget til
   * neste gang. Adressen har alltid med valget deres (også «all»), så den
   * gjelder foran det som sist ble lagret.
   */
  const inUrl = <T extends string>(all: readonly T[], value: T[]) =>
    value.length < all.length ? value.join(",") : signedIn ? "all" : "";
  function remember(choice: { cities?: City[]; industries?: Industry[] }) {
    if (!signedIn) return;
    void rememberFeedChoice(choice).then((res) => {
      if (!res.ok) toast.error(res.error);
    });
  }
  function setCities(value: City[]) {
    if (value.length === 0) return;
    const list = CITIES.filter((c) => value.includes(c));
    update({ city: inUrl(CITIES, list) });
    remember({ cities: list });
  }
  function setIndustries(value: Industry[]) {
    if (value.length === 0) return;
    const list = INDUSTRIES.filter((i) => value.includes(i));
    update({ industry: inUrl(INDUSTRIES, list) });
    remember({ industries: list });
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

  const allCities = cities.length === CITIES.length;
  const hasFilters =
    !allCities || industries.length < INDUSTRIES.length || springWeek || watch || periods.length > 0 || !!deadline || !!params.get("q");
  const allIndustries = !springWeek && industries.length === INDUSTRIES.length;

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

      {/* Byer: knapper, siden de brukes mest */}
      <div
        role="group"
        aria-label={t("feed.cityFilter")}
        className="no-scrollbar -mx-4 mt-4 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
      >
          <Chip
            on={allCities}
            onClick={() => setCities([...CITIES])}
          >
            {t("feed.all")}
          </Chip>
          {CITIES.map((c) => (
            <Chip
              key={c}
              on={!allCities && cities.includes(c)}
              icon={<CityIcon city={c} />}
              // Fra «Alle»: klikk på én by viser bare den.
              onClick={() => setCities(allCities ? [c] : toggle(cities, c))}
            >
              {t(`enums.city.${c}`)}
            </Chip>
          ))}
      </div>

      {/* Resten av filtrene som rullgardiner, med antall og sortering til høyre */}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <MultiFilterMenu
          icon={<Briefcase />}
          label={t("feed.industryFilter")}
          allLabel={t("feed.allIndustries")}
          values={springWeek ? [SPRING_WEEK] : industries}
          allSelected={allIndustries}
          active={!allIndustries}
          options={[
            {
              value: SPRING_WEEK,
              label: t("feed.springWeeks"),
              icon: <Sprout />,
            },
            ...INDUSTRIES.map((v) => ({
              value: v,
              label: t(`enums.industry.${v}`),
              icon: INDUSTRY_ICONS[v],
            })),
          ]}
          onAll={() => setIndustries([...INDUSTRIES])}
          onToggle={(v) => {
            // Spring weeks vises alene, på tvers av bransjer. Nytt klikk går tilbake.
            if (v === SPRING_WEEK) {
              update({ industry: springWeek ? "" : SPRING_WEEK });
              return;
            }
            // Fra «Alle» eller spring weeks: klikk på én bransje viser bare den, som for byene.
            setIndustries(
              springWeek || allIndustries ? [v as Industry] : toggle(industries, v as Industry),
            );
          }}
        />
        <MultiFilterMenu
          icon={<CalendarRange />}
          label={t("feed.periodFilter")}
          allLabel={t("feed.allPeriods")}
          values={periods}
          allSelected={periods.length === 0}
          active={periods.length > 0}
          options={PERIODS.map((v) => ({
            value: v,
            label: t(`enums.period.${v}`),
            icon: PERIOD_ICONS[v],
          }))}
          onAll={() => update({ period: "" })}
          onToggle={(v) => {
            const next = toggle(periods, v as Period);
            update({
              period:
                next.length === PERIODS.length
                  ? ""
                  : PERIODS.filter((x) => next.includes(x)).join(","),
            });
          }}
        />
        <FilterMenu
          icon={<Hourglass />}
          label={t("feed.deadlineFilter")}
          value={deadline}
          active={!!deadline}
          onChange={(v) => update({ deadline: v })}
          options={[
            { value: "", label: t("feed.allDeadlines") },
            { value: "7", label: t("feed.deadline7") },
            { value: "30", label: t("feed.deadline30") },
            { value: "none", label: t("feed.deadlineNone") },
          ]}
        />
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
              update({
                watch: "",
                period: "",
                deadline: "",
                q: "",
                city: inUrl(CITIES, [...CITIES]),
                industry: inUrl(INDUSTRIES, [...INDUSTRIES]),
              });
              remember({ cities: [...CITIES], industries: [...INDUSTRIES] });
            }}
            className="inline-flex h-8 items-center gap-1 rounded-full px-2 text-[13px] text-muted hover:text-foreground"
          >
            <X className="size-3.5" />
            {t("common.clearFilters")}
          </button>
        )}

        <div className="ml-auto flex items-center gap-1 text-[13px]">
          <span className="font-medium tabular-nums text-foreground">
            {t("feed.results", { count })}
          </span>
          <span aria-hidden="true" className="px-1 text-border">
            |
          </span>
          <FilterMenu
            variant="ghost"
            align="right"
            icon={<ArrowUpDown />}
            label={sortOptions.find((o) => o.value === sort)?.label ?? sortOptions[0].label}
            value={sort}
            active={false}
            onChange={(v) => update({ sort: v === "deadline" ? "" : v })}
            options={sortOptions}
          />
        </div>
      </div>
    </div>
  );
}
