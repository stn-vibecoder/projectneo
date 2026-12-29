-- =====================================================================
-- Spring weeks: korte innblikksprogrammer for førsteårsstudenter.
-- Kolonnen regnes ut fra tittelen, så den gjelder også stillinger som
-- allerede ligger i databasen og stillinger som legges inn manuelt.
-- Mønsteret er det samme som SPRING_WEEK_PATTERN i src/config/relevance.ts.
-- =====================================================================

alter table public.jobs add column spring_week boolean not null generated always as (
  title ~* '(\yspring\s+(20[0-9][0-9]\s+)?(week|weeks|insight|insights|into|programme|discovery|academy|experience)\y|\y(insight|insights|discovery)\s+(20[0-9][0-9]\s+)?(week|weeks|day|days|programme|program|series|event|events|experience)\y|\yfirst[- ]year\s+(insight|insights|discovery|spring|programme|program)\y)'
) stored;

create index jobs_spring_week_idx on public.jobs (status) where spring_week;

-- Oracle Recruiting (bl.a. J.P. Morgan) som kildetype.
alter table public.sources drop constraint if exists sources_type_check;
alter table public.sources add constraint sources_type_check check (type in (
  'greenhouse', 'lever', 'ashby', 'teamtailor', 'bamboohr', 'oracle',
  'nhhs', 'bindeleddet', 'nav', 'jobtech', 'adzuna', 'manual'));
