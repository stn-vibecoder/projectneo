/**
 * Standardkildene kommer i puljer. Hver pulje legges inn én gang per database
 * (navnet er markøren i migrasjonsloggen), så slettede kilder kommer ikke tilbake.
 * Nye kilder til nettsiden: lag en ny fil og legg den til nederst her.
 */
export const DEFAULT_SOURCE_BATCHES = [
  { marker: "__default_sources", file: "default-sources.json" },
  { marker: "__default_sources_2", file: "default-sources-2.json" },
] as const;

/** Fjern «følges manuelt»-lenken når samme selskap nå hentes automatisk. $1 = bruker-id. */
export const REMOVE_REPLACED_MANUAL = `
  delete from public.sources m
   where m.user_id = $1::uuid and m.type = 'manual'
     and exists (select 1 from public.sources a
                  where a.user_id = m.user_id and a.type <> 'manual' and lower(a.name) = lower(m.name))`;
