import type { Adapter, SourceType } from "../types";
import { ashby, bamboohr, greenhouse, lever, teamtailor } from "./ats";
import { oracle } from "./oracle";
import { bindeleddet, nhhs } from "./portals";
import { adzuna, jobtech, nav } from "./public";

export const ADAPTERS: Record<SourceType, Adapter> = {
  greenhouse,
  lever,
  ashby,
  teamtailor,
  bamboohr,
  oracle,
  nhhs,
  bindeleddet,
  nav,
  jobtech,
  adzuna,
};
