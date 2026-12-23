import { daysBetween, daysSince } from "./dates";

/** Gruppene i Stillinger. Rekkefølgen er den de vises i. */
export const DEADLINE_GROUPS = ["week", "month", "later", "open"] as const;
export const SEEN_GROUPS = ["fresh", "recent", "older"] as const;
export type FeedGroupKey = (typeof DEADLINE_GROUPS)[number] | (typeof SEEN_GROUPS)[number];

type Groupable = { deadline: string | null; first_seen: string; company: { name: string } };
/** `key` er en fast gruppe, eller null når `label` (forbokstav) er overskriften. */
export type FeedGroup<T> = { id: string; key: FeedGroupKey | null; label: string | null; jobs: T[] };

function deadlineKey(deadline: string | null, today: string): FeedGroupKey {
  if (!deadline) return "open";
  const d = daysBetween(today, deadline);
  return d <= 7 ? "week" : d <= 30 ? "month" : "later";
}

function seenKey(firstSeen: string, today: string): FeedGroupKey {
  const d = daysSince(firstSeen, today);
  // Samme grense som «Ny»-merket.
  return d < 3 ? "fresh" : d <= 14 ? "recent" : "older";
}

/**
 * Deler den ferdig sorterte listen i grupper som følger sorteringen:
 * frist, når stillingen dukket opp, eller selskapets forbokstav.
 * Rekkefølgen inne i gruppene beholdes, og tomme grupper tas ikke med.
 */
export function groupFeed<T extends Groupable>(jobs: T[], sort: "deadline" | "newest" | "company", today: string): FeedGroup<T>[] {
  if (sort === "company") {
    const groups = new Map<string, T[]>();
    for (const job of jobs) {
      const first = job.company.name.trim().charAt(0).toLocaleUpperCase("nb");
      const letter = /\p{L}/u.test(first) ? first : "#";
      groups.set(letter, [...(groups.get(letter) ?? []), job]);
    }
    return [...groups].map(([letter, list]) => ({ id: letter, key: null, label: letter, jobs: list }));
  }
  const keyOf = (job: T) => (sort === "newest" ? seenKey(job.first_seen, today) : deadlineKey(job.deadline, today));
  const order: readonly FeedGroupKey[] = sort === "newest" ? SEEN_GROUPS : DEADLINE_GROUPS;
  return order
    .map((key) => ({ id: key, key, label: null, jobs: jobs.filter((j) => keyOf(j) === key) }))
    .filter((g) => g.jobs.length > 0);
}
