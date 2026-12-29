/**
 * Hvilke internships er relevante for økonomistudenter, og hvilken bransje
 * hører de til? Rediger listene her for å justere hva som slipper gjennom.
 *
 * Rekkefølgen er viktig:
 *  1. Titler fra helt andre fag (utvikler, sykepleier, HR …) forkastes.
 *  2. Titler med et økonomifag (finans, revisjon, controller …) beholdes.
 *  3. Nøytrale titler («Summer Internship 2027») beholdes bare hvis selskapet
 *     er innen bank/finans, konsulent eller revisjon, hvis stillingen kommer fra
 *     en studentportal for økonomer, eller hvis teksten ber om økonomistudenter
 *     og tittelen ikke nevner noe annet fag.
 */
import type { Industry } from "@/lib/domain";

/** Alltid feil fag, uansett hva annet som står i tittelen. */
const HARD_EXCLUDE =
  /\b(software|developers?|utvikler(e|en)?|systemutvikl\w*|utvecklare|systemutveck\w*|programmer(er|are|ing)|programmerare|back-?end|front-?end|full-?stack|devops|sre|fpga|asic|hardware|firmware|embedded|cyber\s?security|ingeniør\w*|ingenjör\w*|(mechanical|electrical|civil|structural|network|systems?|platform|cloud|data|site reliability|machine learning|ml|ai|devops|security|process|chemical|production|test|qa)\s+engineer(s|ing)?|engineering\s+(intern|internship|summer|analyst|placement|trainee)\w*|ux|ui|(graphic|product|interior|fashion|web|game)\s+design(er)?|grafisk\s+\w+|industridesign\w*|human resources|hr|rekrytering\w*|rekruttering\w*|recruit(ment|er|ing)|talent (acquisition|operations)|people (partner|operations)|sykeplei\w*|sjuksköter\w*|undersköter\w*|nurs(e|ing)|clinical|medicinsk\w*|medisinsk\w*|tandl\w*|tannl\w*|veterin\w*|farmas\w*|farmac\w*|psykolog\w*|psycholog\w*|barnehage\w*|förskol\w*|lærer\w*|lärar\w*|pedagog\w*|teacher|socionom\w*|sosionom\w*|kock\w*|kokk\w*|chef|servit\w*|barista|frisör\w*|frisør\w*|butikk?s?(medarbeider|medarbetare|jobb|biträde|säljare)?|lager\w*|warehouse|renhold\w*|städ\w*|chaufför\w*|sjåfør\w*|elektriker\w*|snickare|tømrer\w*|journalis\w*|redaksjon\w*|redaktion\w*|fotograf\w*|photograph\w*|videograph\w*|arkitekt\w*|architect(ure)?|museum|arkeolog\w*|biolog\w*|kjemi\w*|kemi\w*|laborator\w*|laborant\w*|fashion|mode)\b/i;

/** Helse, omsorg, service og praktisk arbeid. Vanlige sommerjobber hos NAV og Arbetsförmedlingen, men aldri for økonomer. */
const HARD_EXCLUDE_JOBS =
  /(?<!\p{L})(\p{L}*pleier(e|en)?|helsefag\p{L}*|helsearbeid\p{L}*|\p{L}*helsetjenest\p{L}*|vernepl\p{L}*|omsorg\p{L}*|omvårdnad\p{L}*|vårdbiträde\p{L}*|vårdare|skötare|boendestöd\p{L}*|stödassistent\p{L}*|personlig(a)? assisten\p{L}*|brukerstyrt\p{L}*|miljø(arbeid|terap|veiled)\p{L}*|avhengighet\p{L}*|rusomsorg\p{L}*|psykiatri\p{L}*|psykisk\p{L}*|ambulanse\p{L}*|ambulans\p{L}*|jordmor|barnmorska|lege(r|n)?|läkar\p{L}*|fysioterap\p{L}*|ergoterap\p{L}*|arbetsterap\p{L}*|bioingeniør\p{L}*|radiograf\p{L}*|barnevern\p{L}*|fritids(led|arbeid|assist)\p{L}*|badevakt\p{L}*|badvakt\p{L}*|vekter\p{L}*|väktare|butikk?\p{L}*|salgsmedarbeider\p{L}*|(telefon|dør|gate)sal\p{L}*|kasse\p{L}*|restaurant\p{L}*|restaurang\p{L}*|kjøkken\p{L}*|kök\p{L}*|kafé\p{L}*|bartender\p{L}*|hotell?\p{L}*|resepsjon\p{L}*|gartner\p{L}*|trädgård\p{L}*|parkarbeid\p{L}*|anleggs\p{L}*|bygg(e|arbeid)\p{L}*|vaktmester\p{L}*|vaktmäst\p{L}*|operatør\p{L}*|operatör\p{L}*|mekaniker\p{L}*|montør\p{L}*|montör\p{L}*|rørlegger\p{L}*|postbud\p{L}*|brevbär\p{L}*|bud(bil)?|care assistant|carer|healthcare assistant|retail assistant|lifeguard)(?!\p{L})/iu;

/** Som regel feil fag, men greit når tittelen også sier f.eks. finans eller skatt. */
const SOFT_EXCLUDE =
  /\b(technology|tech|teknologi|teknik|teknikk|it|engineer(s|ing)?|data\s+scien(ce|tist)s?|data\s+analytics|(machine|deep) learning|artificial intelligence|ai|cyber|privacy|legal|law|juridi\w*|jurist\w*|advokat\w*|paralegal|juss\w*|helse\w*|hälso\w*|sykehus\w*|sjukhus\w*|forskningsassisten\w*|research assistants?|design(er)?|communications?|kommunikation\w*|kommunikasjon\w*|social media|content|event|events|administrative|administrativ\w*|receptionist|resepsjonist|office assistant|facilities)\b/i;

/** Tydelige økonomiroller: greit også når tittelen har et «mykt» feil ord, f.eks. «Controller – helse». */
const CLEAR_ROLE =
  /\b(økonomi|økonom(er|en|medarbeider|student\w*)?|siviløkonom\w*|ekonomi|ekonom(er|en|assistent)?|economics|economist|controller\w*|regnskap\w*|redovisning\w*|account(ing|ant)|fp&a)\b/i;

/** Ser ut som noe annet, men er økonomi. Fjernes før utelukkelsene sjekkes. */
const SAFE_PHRASES =
  /\b(financial engineering|business (data\s+)?analytics|asset management (tech|technology)|(technology|tech|tmt)[\s,&–-]*(media|telecom|investment banking|m&a|equity)|it[- ]revis(jon|ion)|it audit|technology (risk|audit|consulting))\b/gi;

const FIELD: { industry: Industry; re: RegExp }[] = [
  {
    industry: "audit",
    re: /\b(audit(or|ing)?|assurance|revisjon\w*|revision\w*|revisor\w*|tax|taxation|skatt\w*|avgift(srett|er)?|transfer pricing)\b/i,
  },
  {
    industry: "finance",
    re: /\b(\w*finans\w*|financ(e|ial|ing)|bank(ing|er|ers|en)?|\w*sparebank\w*|invest(ment|ments|or|ing|ering|eringer|erings\w*)?|private equity|equit(y|ies)|trad(ing|er|ers)|(global|capital|debt|equity|public)\s+markets?|markets|m&a|mergers|corporate development|securities|(asset|wealth|portfolio|fund)\s+management|kapitalförvaltning|kapitalforvaltning|förmögenhets\w*|formuesforvalt\w*|fond(er|s\w*)?|hedge fund|venture capital|quant(s|itative)?|treasury|credit|kreditt?\w*|risk|risiko\w*|actuar(y|ial)|aktuar\w*|forsikring\w*|försäkring\w*|insurance|underwrit(ing|er)|fixed income|derivatives|commodit(y|ies)|valuation|restructuring|leveraged|aksje\w*|aktie\w*|meglar\w*|megler\w*|mäklare|private (debt|credit|wealth|banking)|prime brokerage)\b/i,
  },
  {
    industry: "consulting",
    re: /\b(consult(ing|ant|ants|ancy)|konsulent\w*|konsult\w*|\w*strateg(y|i|ic)\w*|advisory|rådgiv\w*|visiting associate)\b/i,
  },
  {
    industry: "other",
    re: /\b(økonom\w*|\w*ekonom\w*|siviløkonom\w*|economics?|economist\w*|business|commercial|management trainee|controll(er|ers|ing)|account(ing|ant|ancy)|regnskap\w*|redovisning\w*|bookkeeping|fp&a|pricing|pris\w*|procurement|purchasing|innkjøp\w*|inköp\w*|upphandling\w*|supply chain|marketing|markedsføring\w*|marknadsföring\w*|markedsanalyse|marknadsanalys|sales|salg\w*|sälj\w*|forretningsutvikl\w*|affärsutveckl\w*|sustainability|esg|real estate|eiendom\w*|fastighet\w*|operations|analyst|analytiker\w*|analyse\w*|analys)\b/i,
  },
];

/** Selskaper vi kjenner bransjen til, for kilder som ikke oppgir den selv. */
const COMPANIES: { industry: Industry; re: RegExp }[] = [
  {
    industry: "audit",
    re: /\b(deloitte|kpmg|ey|ernst\s*&?\s*young|pwc|pricewaterhousecoopers|bdo|grant thornton|rsm|mazars|forvis|baker tilly|crowe)\b/i,
  },
  {
    industry: "consulting",
    re: /\b(mckinsey|bain\s*&\s*(company|co)|bain and company|boston consulting|bcg|accenture|kearney|oliver wyman|roland berger|arkwright|arthur d\.? little|strategy&|implement consulting|l\.?e\.?k\.?|occ strategy|simon-kucher|alvarez\s*&\s*marsal|capgemini invent|bearingpoint|sopra steria|\w*consult(ing|ants?|ancy)?|\w*konsult\w*|\w*konsulent\w*)\b/i,
  },
  {
    industry: "finance",
    re: /\b(j\.?\s?p\.?\s?morgan\w*|jpmorgan\w*|goldman sachs|morgan stanley|bank of america|bofa|citi(group|bank)?|barclays|hsbc|ubs|deutsche bank|bnp paribas|soci[eé]t[eé] g[eé]n[eé]rale|cr[eé]dit agricole|natixis|nomura|mizuho|mufg|smbc|santander|lloyds|natwest|standard chartered|macquarie|rbc|jefferies|lazard|rothschild\w*|evercore|moelis|centerview|pjt|perella weinberg|houlihan lokey|guggenheim|william blair|blackrock|blackstone|kkr|apollo|carlyle|ares|bridgewater|citadel|jane street|point72|two sigma|optiver|imc|flow traders|drw|jump trading|susquehanna|sig|man group|schroders|fidelity|vanguard|pimco|bloomberg|moody'?s|s&p global|fitch|dnb|nordea|seb|swedbank|handelsbanken|danske bank|carnegie|abg sundal\w*|pareto|arctic securities|fearnley\w*|clarksons|sb1 markets|storebrand|klp|gjensidige|folketrygdfondet|nbim|norges bank\w*|riksgäld\w*|riksbanken|finansinspektionen|finanstilsynet|eqt|altor|nordic capital|verdane|hitecvision|fsn capital|summa equity|triton|investor ab|skandia|länsförsäkringar|folksam|avanza|nordnet|\w*bank(en)?|\w*sparebank\w*|securities|capital|(asset|wealth) management|investments?|\w*forsikring|\w*försäkring\w*|insurance|pension\w*|\w*fond(er|en|et)?|private equity)\b/i,
  },
];

/** Teksten ber uttrykkelig om økonomistudenter. */
const STUDY_SIGNAL =
  /(siviløkonom|civilekonom|økonomistud|ekonomistud|ekonomstud|studerer\s+økonomi|pluggar\s+ekonomi|läser\s+ekonomi|(bachelor|master)\w*\s+(i|innen|inom)\s+(økonomi|ekonomi|finans)|økonomi og administrasjon|økonomisk-administrativ|företagsekonomi|nationalekonomi|samfunnsøkonomi|industriell økonomi|industriell ekonomi|\bindøk\b|business administration|(degree|studying|studies|major(ing)?|background)\s+(in|within)\s+([\w,&\s]{0,40})?(economics|finance|accounting|business))/i;

/**
 * Spring week: korte innblikksprogrammer for førsteårsstudenter, særlig i London.
 * Selskapene bruker mange navn: «Spring Week», «Spring Insights», «Spring into …»,
 * «Insight Week», «Discovery Day». «Spring Internship» er noe annet (et semester).
 *
 * NB: Samme mønster ligger i databasen (kolonnen jobs.spring_week). Endres det
 * her, må det også endres i en ny migrasjon. Testen i relevance.test.ts vokter dette.
 */
export const SPRING_WEEK_PATTERN =
  "(\\yspring\\s+(20[0-9][0-9]\\s+)?(week|weeks|insight|insights|into|programme|discovery|academy|experience)\\y|\\y(insight|insights|discovery)\\s+(20[0-9][0-9]\\s+)?(week|weeks|day|days|programme|program|series|event|events|experience)\\y|\\yfirst[- ]year\\s+(insight|insights|discovery|spring|programme|program)\\y)";
const SPRING_WEEK = new RegExp(SPRING_WEEK_PATTERN.replaceAll("\\y", "\\b"), "i");

export function isSpringWeek(title: string): boolean {
  return SPRING_WEEK.test(title);
}

/** Tittelen hører klart til et annet fag (brukes også for å slippe unødige oppslag). */
export function isOtherField(title: string): boolean {
  const t = title.replace(SAFE_PHRASES, " ");
  return HARD_EXCLUDE.test(t) || HARD_EXCLUDE_JOBS.test(t);
}

/** Ord som ikke sier noe om faget: «Sommerjobb 2027 i Oslo», «Summer internship programme». */
const GENERIC_WORDS =
  /^(sommer|summer|sommar|vinter|winter|høst|höst|autumn|vår|spring|\w*jobb(er|en|a)?|\w*student(er|en|s)?|\w*intern(s|ship|ships)?|\w*praktikant(er|en)?|praktikk?|praktikplats(er)?|praksis|trainees?|\w*programme?t?|placements?|off|cycle|analysts?|associates?|søker|söker|vil|du|vi|deg|dig|oss|våre?|som|med|til|till|for|för|hos|på|og|och|and|the|our|with|join|at|in|i|oslo|stockholm|london|new|york|norge|norway|sverige|sweden|uk|karriere|career|spennende|spännande)$/i;

/** Tittelen sier ingenting om faget (selskapets eget navn regnes ikke med). */
function isNeutralTitle(title: string, company: string): boolean {
  const words = (s: string) => s.toLowerCase().match(/\p{L}+/gu) ?? [];
  const own = new Set(words(company));
  return words(title).every((w) => own.has(w) || GENERIC_WORDS.test(w));
}

export type RelevanceInput = {
  title: string;
  company: string;
  description?: string | null;
  /** Bransjen som er satt på kilden (Kilder-siden). Går foran alt annet. */
  sourceIndustry?: Industry | null;
  /** Bransjen portalen oppgir på stillingen. Grov: NHHS kaller KPMG «Consulting». */
  postingIndustry?: Industry | null;
  /** Kilden er en studentportal for økonomer (NHHS, Bindeleddet). */
  studentPortal?: boolean;
};

const isCore = (i: Industry | null | undefined) => i === "finance" || i === "consulting" || i === "audit";

/** Bransjen for en relevant stilling, eller null hvis den ikke er noe for økonomer. */
export function classifyPosting(p: RelevanceInput): Industry | null {
  const known = (i: Industry | null | undefined) => (i && i !== "other" ? i : null);
  const company =
    known(p.sourceIndustry) ?? COMPANIES.find((c) => c.re.test(p.company))?.industry ?? known(p.postingIndustry);
  const spring = isSpringWeek(p.title);

  // Alle spring weeks hos banker, konsulenter og revisorer er med, uansett spor.
  if (spring && isCore(company)) return company;

  const title = p.title.replace(SAFE_PHRASES, " ");
  if (isOtherField(p.title)) return null;

  const field = FIELD.find((f) => f.re.test(p.title))?.industry ?? null;
  if (SOFT_EXCLUDE.test(title) && !isCore(field) && !CLEAR_ROLE.test(title)) return null;

  if (field) {
    // Revisjonsselskapene har også konsulent- og finansavdelinger: da styrer tittelen.
    if (company === "audit" && isCore(field)) return field;
    return company ?? field;
  }

  if (isCore(company)) return company;
  if (spring || p.studentPortal) return company ?? "other";
  // Teksten alene avgjør bare når tittelen ikke peker mot et annet fag.
  if (isNeutralTitle(p.title, p.company) && STUDY_SIGNAL.test(p.description ?? "")) return company ?? "other";
  return null;
}
