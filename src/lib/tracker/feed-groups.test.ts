import { describe, expect, it } from "vitest";
import { groupFeed } from "./feed-groups";

const today = "2026-03-10";
const job = (name: string, deadline: string | null, first_seen = "2026-03-01") => ({ company: { name }, deadline, first_seen });
const shape = (groups: ReturnType<typeof groupFeed>) => groups.map((g) => [g.id, g.jobs.map((j) => j.company.name)]);

describe("groupFeed", () => {
  it("deler etter frist, med grensene på 7 og 30 dager", () => {
    const jobs = [job("A", "2026-03-10"), job("B", "2026-03-17"), job("C", "2026-03-18"), job("D", "2026-04-09"), job("E", "2026-04-10"), job("F", null)];
    expect(shape(groupFeed(jobs, "deadline", today))).toEqual([
      ["week", ["A", "B"]],
      ["month", ["C", "D"]],
      ["later", ["E"]],
      ["open", ["F"]],
    ]);
  });

  it("deler etter når stillingen dukket opp", () => {
    const jobs = [job("A", null, "2026-03-08"), job("B", null, "2026-03-07"), job("C", null, "2026-02-24"), job("D", null, "2026-02-23")];
    expect(shape(groupFeed(jobs, "newest", today))).toEqual([
      ["fresh", ["A"]],
      ["recent", ["B", "C"]],
      ["older", ["D"]],
    ]);
  });

  it("deler etter forbokstav, med tall samlet under #", () => {
    const jobs = [job("3i", null), job("ABG", null), job("aker", null), job("Ørsted", null)];
    expect(shape(groupFeed(jobs, "company", today))).toEqual([
      ["#", ["3i"]],
      ["A", ["ABG", "aker"]],
      ["Ø", ["Ørsted"]],
    ]);
  });

  it("gir ingen grupper uten stillinger", () => {
    expect(groupFeed([], "deadline", today)).toEqual([]);
  });
});
