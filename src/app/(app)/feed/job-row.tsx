import Link from "next/link";
import { useTranslations } from "next-intl";
import { CompanyMark } from "@/components/ui/card";
import { DateText, RelativeDay } from "@/components/dates";
import { WatchButton } from "@/components/watch-button";
import { daysBetween, daysSince } from "@/lib/tracker/dates";
import type { JobWithCompany } from "@/lib/types";
import { cn } from "@/lib/utils";
import { SaveJobButton } from "./save-job-button";

/** Rød når det haster (≤ 3 dager), gul innen en uke. Samme grenser som Deadline. */
function urgency(deadline: string, today: string) {
  const d = daysBetween(today, deadline);
  return d <= 3 ? "text-danger" : d <= 7 ? "text-amber-600 dark:text-amber-400" : "text-muted";
}

/**
 * Én stilling som rad. Kolonnene har faste bredder, så sted, frist og knapper
 * står på linje nedover siden. På små skjermer samles sted og frist under tittelen.
 */
export function JobRow({
  job,
  today,
  signedIn,
  watched,
  applicationId,
}: {
  job: JobWithCompany;
  today: string;
  signedIn: boolean;
  watched: boolean;
  applicationId?: string;
}) {
  const t = useTranslations();
  const cities = job.cities.length ? job.cities.map((c) => t(`enums.city.${c}`)).join(", ") : job.location_raw;
  const period = job.spring_week ? t("feed.springWeek") : job.period !== "unknown" ? t(`enums.period.${job.period}`) : null;
  const isNew = daysSince(job.first_seen, today) < 3;

  return (
    // Skillelinjen ligger på <li>, så den er rett; de runde hjørnene ligger på innsiden.
    <li className="py-1">
      <div className="group relative flex items-center gap-3 rounded-xl px-2.5 py-2.5 transition-colors hover:bg-surface-muted/60 has-[a:focus-visible]:bg-surface-muted/60 sm:gap-4 sm:px-3">
        <CompanyMark name={job.company.name} className="max-lg:self-start" />

        <div className="min-w-0 flex-1">
          <h3 className="font-serif text-[16px] font-semibold leading-snug">
            {/* Hele raden er klikkbar via lenken (after:inset-0); knappene ligger over. */}
            <Link href={`/jobs/${job.id}`} className="after:absolute after:inset-0 after:rounded-xl group-hover:text-accent">
              {job.title}
            </Link>
          </h3>
          <p className="mt-0.5 text-[13px] text-muted">
            <span className="font-medium text-foreground/80">{job.company.name}</span>
            {job.industry && <span className="max-sm:hidden"> · {t(`enums.industry.${job.industry}`)}</span>}
            {isNew && (
              <span className="ml-2 inline-block rounded-full bg-gold-soft px-2 py-1 align-middle text-[10px] font-semibold leading-none text-gold">
                {t("feed.new")}
              </span>
            )}
          </p>
          {/* Små skjermer: sted, periode og frist på egen linje */}
          <p className="mt-1 text-[13px] text-muted lg:hidden">
            {[cities, period].filter(Boolean).join(" · ")}
            {job.deadline && (
              <span className={cn("block font-medium", urgency(job.deadline, today))}>
                {t("feed.deadline")} <DateText value={job.deadline} /> · <RelativeDay value={job.deadline} today={today} />
              </span>
            )}
          </p>
        </div>

        <div className="hidden w-44 shrink-0 text-[13px] lg:block">
          <p className="truncate" title={cities ?? undefined}>
            {cities ?? "–"}
          </p>
          {period && <p className="mt-0.5 text-muted">{period}</p>}
        </div>

        <div className="hidden w-28 shrink-0 text-[13px] lg:block">
          {job.deadline ? (
            <>
              <p className="font-medium tabular-nums">
                <DateText value={job.deadline} />
              </p>
              <p className={cn("mt-0.5", urgency(job.deadline, today))}>
                <RelativeDay value={job.deadline} today={today} />
              </p>
            </>
          ) : (
            <p className="text-muted">{t("feed.rolling")}</p>
          )}
        </div>

        <div className="relative z-10 flex shrink-0 items-center justify-end gap-1 max-sm:flex-col-reverse max-sm:self-start sm:w-32">
          {signedIn && !job.company.created_by && (
            <WatchButton companyId={job.company_id} companyName={job.company.name} watched={watched} />
          )}
          <SaveJobButton jobId={job.id} applicationId={applicationId} signedIn={signedIn} compact />
        </div>
      </div>
    </li>
  );
}
