/**
 * Oracle Recruiting – karrieresidene til bl.a. J.P. Morgan og Goldman Sachs.
 * Dokumentert REST-API: https://docs.oracle.com/en/cloud/saas/human-resources/farws/op-recruitingcejobrequisitions-get.html
 *
 * identifier: «vert|sidenummer», f.eks. «jpmc.fa.oraclecloud.com|CX_1001».
 * Bankene har tusenvis av stillinger, så vi søker bare etter studentprogrammer.
 */
import { fetchJson, sleep } from "../http";
import { plain, toDate } from "../text";
import type { Adapter, RawPosting, SourceConfig } from "../types";

const HOST = /^[a-z0-9-]+\.fa(\.[a-z0-9-]+)?\.oraclecloud\.com$/;
const SITE = /^[A-Za-z0-9_-]+$/;
const KEYWORDS = [
  "spring insights",
  "spring week",
  "spring programme",
  "insight programme",
  "summer analyst",
  "summer associate",
  "internship",
  "off-cycle",
];
const PAGE_SIZE = 100;
const MAX_PAGES = 5;

type OracleJob = {
  Id: string;
  Title: string;
  PrimaryLocation?: string | null;
  PostingEndDate?: string | null;
  ShortDescriptionStr?: string | null;
  secondaryLocations?: { Name?: string | null }[];
};
type OraclePage = { items: { TotalJobsCount: number; requisitionList: OracleJob[] }[] };

export function parseOracleId(identifier: string): { host: string; site: string } {
  const [host, site] = identifier.split("|");
  if (!HOST.test(host ?? "") || !SITE.test(site ?? "")) throw new Error("Ugyldig Oracle-adresse");
  return { host, site };
}

export function parseOracle(page: OraclePage, source: Pick<SourceConfig, "identifier" | "name">): RawPosting[] {
  const { host, site } = parseOracleId(source.identifier);
  return (page.items[0]?.requisitionList ?? []).map((j) => ({
    externalId: String(j.Id),
    title: j.Title,
    company: source.name,
    locations: [j.PrimaryLocation, ...(j.secondaryLocations ?? []).map((l) => l.Name)].filter((l): l is string => Boolean(l)),
    url: `https://${host}/hcmUI/CandidateExperience/en/sites/${site}/job/${encodeURIComponent(j.Id)}`,
    description: plain(j.ShortDescriptionStr),
    deadline: toDate(j.PostingEndDate),
  }));
}

export const oracle: Adapter = {
  type: "oracle",
  async fetch(source) {
    const { host, site } = parseOracleId(source.identifier);
    const byId = new Map<string, RawPosting>();
    let complete = true;
    for (const keyword of KEYWORDS) {
      for (let page = 0; ; page++) {
        const finder = `findReqs;siteNumber=${site},limit=${PAGE_SIZE},offset=${page * PAGE_SIZE},keyword=${encodeURIComponent(keyword)},sortBy=RELEVANCY`;
        const data = await fetchJson<OraclePage>(
          `https://${host}/hcmRestApi/resources/latest/recruitingCEJobRequisitions?onlyData=true&expand=requisitionList.secondaryLocations&finder=${finder}`,
          { timeoutMs: 40_000 },
        );
        for (const p of parseOracle(data, source)) byId.set(p.externalId, p);
        await sleep(200);
        if ((page + 1) * PAGE_SIZE >= (data.items[0]?.TotalJobsCount ?? 0)) break;
        if (page + 1 >= MAX_PAGES) {
          // Vi har ikke sett hele lista, så ingenting kan stenges ut fra den.
          complete = false;
          break;
        }
      }
    }
    const postings = [...byId.values()];
    return { postings, complete, total: postings.length };
  },
};
