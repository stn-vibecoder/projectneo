import { Suspense } from "react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { ChartColumn, ChevronDown, CloudDownload, Inbox, Plus, Radar } from "lucide-react";
import { Card, EmptyState, PageHeader, PageSkeleton } from "@/components/ui/card";
import { DeadlineProfile } from "@/components/charts/deadline-profile";
import { deadlineProfile } from "@/lib/tracker/series";
import { buttonVariants } from "@/components/ui/button";
import { getFeed, getFetchStatus, getViewer, getWatchedCompanyIds, type FeedFilters as Filters } from "@/lib/data";
import { isAdmin } from "@/lib/auth";
import { RunAllButton } from "../sources/source-controls";
import { groupFeed } from "@/lib/tracker/feed-groups";
import { CITIES, INDUSTRIES, PERIODS, SPRING_WEEK, type City, type Industry } from "@/lib/domain";
import { cn } from "@/lib/utils";
import { ExpandableList } from "./expandable-list";
import { FeedFilters } from "./feed-filters";
import { JobRow } from "./job-row";

export const metadata = { title: "Stillinger" };

/** «oslo,london» → gyldige verdier i fast rekkefølge, eller undefined. */
function parseList<T extends string>(v: string | undefined, all: readonly T[]): T[] | undefined {
  if (!v) return undefined;
  if (v === "all") return [...all];
  const wanted = v.split(",");
  const list = all.filter((x) => wanted.includes(x));
  return list.length > 0 ? list : undefined;
}

function parseFilters(sp: Record<string, string | string[] | undefined>): Filters {
  const s = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  const deadline = s("deadline");
  const sort = s("sort");
  return {
    watch: s("watch") === "1",
    cities: parseList(s("city"), CITIES),
    industries: parseList(s("industry"), INDUSTRIES),
    springWeek: s("industry") === SPRING_WEEK,
    periods: parseList(s("period"), PERIODS),
    deadline: deadline === "7" || deadline === "30" || deadline === "none" ? deadline : undefined,
    q: s("q")?.slice(0, 100),
    sort: sort === "newest" || sort === "company" ? sort : "deadline",
  };
}

/**
 * Tom feed: skyldes det at kildene aldri er hentet (f.eks. rett etter
 * oppstart på nett), vis «Hent stillinger nå». Ellers vises vanlig melding (children).
 */
async function EmptyFeed({ children }: { children: React.ReactNode }) {
  const t = await getTranslations();
  const [{ user }, status] = await Promise.all([getViewer(), getFetchStatus()]);
  const admin = isAdmin(user);
  if (status.total === 0) {
    if (!admin) return children;
    return (
      <EmptyState icon={<Radar />} title={t("feed.noSourcesTitle")} body={t("feed.noSourcesBody")}>
        <Link href="/sources" className={buttonVariants()}>
          <Radar />
          {t("nav.sources")}
        </Link>
      </EmptyState>
    );
  }
  if (status.fetched === 0) {
    return (
      <EmptyState
        icon={<CloudDownload />}
        title={t("feed.notFetchedTitle")}
        body={admin ? t("feed.notFetchedBody", { count: status.total }) : t("feed.notFetchedGuest")}
      >
        {admin && <RunAllButton label={t("feed.fetchNow")} />}
      </EmptyState>
    );
  }
  return children;
}

async function FeedContent({ searchParams }: PageProps<"/feed">) {
  const t = await getTranslations();
  const viewer = await getViewer();
  const signedIn = Boolean(viewer.user);
  // Uten valgte byer i Innstillinger vises alle byene.
  const defaultCities: City[] = viewer.cities.length > 0 ? viewer.cities : [...CITIES];
  // Uten valgte bransjer vises alle bransjene.
  const defaultIndustries: Industry[] = viewer.industries.length > 0 ? viewer.industries : [...INDUSTRIES];
  const filters = parseFilters(await searchParams);
  const sort = filters.sort ?? "deadline";
  const [{ jobs, savedByJob, today }, watchedIds] = await Promise.all([
    getFeed(filters, defaultCities, defaultIndustries),
    getWatchedCompanyIds(),
  ]);

  return (
    <>
      <PageHeader
        eyebrow={t("feed.eyebrow")}
        title={t("feed.title")}
        description={t("feed.subtitle")}
        actions={
          // På mobil finnes +-knappen allerede i toppmenyen.
          signedIn && (
            <Link href="/jobs/new" className={cn(buttonVariants({ variant: "secondary" }), "max-sm:hidden")}>
              <Plus />
              {t("nav.addJob")}
            </Link>
          )
        }
      />
      <FeedFilters
        cities={filters.cities ?? defaultCities}
        defaultCities={defaultCities}
        industries={filters.industries ?? defaultIndustries}
        defaultIndustries={defaultIndustries}
        springWeek={Boolean(filters.springWeek)}
        periods={filters.periods ?? []}
        deadline={filters.deadline ?? ""}
        sort={sort}
        watch={Boolean(filters.watch)}
        signedIn={signedIn}
        count={jobs.length}
        watchCount={watchedIds.size}
      />

      {jobs.length > 0 &&
        (() => {
          const profile = deadlineProfile(
            jobs.map((j) => j.deadline),
            today,
            10,
          );
          // Uten frister å vise er grafen bare tom.
          if (!profile.buckets.some((b) => b.count > 0)) return null;
          return (
            // Sammenslått som standard, så stillingene kommer først.
            <details className="group -mt-2 mb-5">
              <summary className="inline-flex h-8 cursor-pointer list-none items-center gap-1.5 rounded-full text-[13px] font-medium text-muted transition-colors hover:text-foreground [&::-webkit-details-marker]:hidden [&_svg]:size-3.5">
                <ChartColumn className="text-gold" />
                {t("feed.profileTitle")}
                <ChevronDown className="opacity-60 transition-transform group-open:rotate-180" />
              </summary>
              <Card className="mt-2 px-2 pb-2 pt-4 sm:px-4">
                <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 px-2 text-xs text-muted">
                  <p>{t("feed.profileHelp")}</p>
                  <p className="tabular-nums">
                    {t("feed.profileLater", { count: profile.later })} · {t("feed.profileNone", { count: profile.none })}
                  </p>
                </div>
                <DeadlineProfile buckets={profile.buckets} />
              </Card>
            </details>
          );
        })()}

      {jobs.length === 0 ? (
        <EmptyFeed>
          <EmptyState icon={<Inbox />} title={t("feed.emptyTitle")} body={t("feed.emptyBody")}>
            <Link href="/jobs/new" className={buttonVariants({ variant: "secondary" })}>
              <Plus />
              {t("nav.addJob")}
            </Link>
          </EmptyState>
        </EmptyFeed>
      ) : (
        <div className="flex flex-col gap-8">
          {groupFeed(jobs, sort, today).map((group) => (
            <section key={`${sort}-${group.id}`} aria-labelledby={`gruppe-${group.id}`}>
              <h2 id={`gruppe-${group.id}`} className="mb-2.5 flex items-baseline gap-2 font-serif text-lg font-semibold">
                {group.key ? t(`feed.group.${group.key}`) : group.label}
                <span className="font-sans text-[13px] font-normal tabular-nums text-muted">{group.jobs.length}</span>
              </h2>
              <Card className="px-1.5 py-1 sm:px-2">
                <ExpandableList>
                  {group.jobs.map((job) => (
                    <JobRow
                      key={job.id}
                      job={job}
                      today={today}
                      signedIn={signedIn}
                      watched={watchedIds.has(job.company_id)}
                      applicationId={savedByJob.get(job.id)}
                    />
                  ))}
                </ExpandableList>
              </Card>
            </section>
          ))}
        </div>
      )}
    </>
  );
}

/** Egen Suspense-grense: skjelettet vises med en gang du navigerer hit. */
export default function FeedPage(props: PageProps<"/feed">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <FeedContent {...props} />
    </Suspense>
  );
}
