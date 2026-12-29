import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { isInternshipTitle } from "./internship-keywords";
import { classifyPosting, isSpringWeek, SPRING_WEEK_PATTERN } from "./relevance";

const cls = (title: string, company = "Ukjent AS", extra: Partial<Parameters<typeof classifyPosting>[0]> = {}) =>
  classifyPosting({ title, company, ...extra });

describe("spring weeks", () => {
  it.each([
    "2027 Spring Insights: Analyse & Trade at JPMorganChase - London",
    "2026 Spring into JPMorganChase – London",
    "Spring Week 2027",
    "Spring 2027 Insight Programme",
    "Client and Product Spring Insight Event, EMEA 2027",
    "Women in Banking Insight Day",
    "Investment Banking Insight Week",
    "First-Year Insight Programme",
    "Markets Discovery Programme",
  ])("«%s» er en spring week og hentes", (t) => {
    expect(isSpringWeek(t)).toBe(true);
    expect(isInternshipTitle(t)).toBe(true);
  });

  it.each(["Spring Internship 2027", "Spring 2027 Finance Intern", "Summer Analyst 2027", "Insights Analyst Intern", "Offspring Intern"])(
    "«%s» er ikke en spring week",
    (t) => expect(isSpringWeek(t)).toBe(false),
  );

  it("alle spor hos en bank er med, også teknologi", () => {
    expect(cls("2027 Spring Insights: Engineer & Innovate at JPMorganChase - London", "JPMorganChase")).toBe("finance");
    expect(cls("Software Engineering Spring Week", "J.P. Morgan")).toBe("finance");
    expect(cls("Software Engineering Spring Week", "Spillstudio Ltd")).toBeNull();
  });

  it("databasen bruker samme mønster", () => {
    const dir = path.join(__dirname, "..", "..", "supabase", "migrations");
    expect(readFileSync(path.join(dir, "20261229000001_spring_week.sql"), "utf8")).toContain(`'${SPRING_WEEK_PATTERN}'`);
  });
});

describe("relevans for økonomer", () => {
  it.each([
    ["Investment Banking Summer Analyst", "Ukjent Ltd", "finance"],
    ["Praktikant – Kapitalförvaltning", "Ukjent AB", "finance"],
    ["Quantitative Trading Intern", "Jane Street", "finance"],
    ["Summer Placement – Audit", "Ukjent LLP", "audit"],
    ["Summer Intern – Tax & Legal", "Deloitte", "audit"],
    ["Strategy Consulting Intern", "Deloitte", "consulting"],
    ["M&A Summer Intern", "KPMG", "finance"],
    ["Summer Internship 2027", "McKinsey & Company", "consulting"],
    ["Visiting Associate, Internship, Norway", "Boston Consulting Group (BCG)", "consulting"],
    ["Sommerjobb 2027 – controller", "Ukjent AS", "other"],
    ["Ekonomipraktikant", "Ukjent AB", "other"],
    ["Praktikplats vid Riksgälden – avdelningen Finansiell stabilitet", "Riksgäldskontoret", "finance"],
    ["Summer internship 2027 - Prisanalyse", "Gjensidige", "finance"],
    ["2027 - Internship, Business Data Analytics", "Jane Street", "finance"],
    ["Trainee", "SpareBank 1 Østlandet", "finance"],
    ["Technology, Media & Telecom Investment Banking Summer Analyst", "Ukjent Ltd", "finance"],
  ])("tar med «%s» (%s) som %s", (t, c, industry) => expect(cls(t, c)).toBe(industry));

  it.each([
    ["Software Engineering Intern", "Jane Street"],
    ["Software Engineer Intern, Equity Derivatives Trading", "Point72"],
    ["Technology Summer Analyst", "Goldman Sachs"],
    ["HR Intern", "Nordea"],
    ["LIA-praktik – Grafisk designer", "Ukjent AB"],
    ["Praktik inom rekrytering och konsultmatchning", "Bemanning AB"],
    ["Sommerjobb sykepleier", "Oslo kommune"],
    ["Sommerjobber som forskningsassistent 2027", "Norsk Regnesentral STI"],
    ["Helsefagarbeider – spennende sommerjobb innen rus- og avhengighetsbehandling", "Oslo universitetssykehus HF"],
    ["Vernepleier – spennende sommerjobb innen rus- og avhengighetsbehandling voksen", "Oslo universitetssykehus HF"],
    ["Sommerjobb i hjemmetjenesten", "Bydel Frogner"],
    ["Sommerjobb som salgsmedarbeider", "Klesbutikken AS"],
    ["Sommarjobb som vårdbiträde", "Stockholms stad"],
    ["Sommarjobb som kökspersonal", "Skansen"],
    ["Miljøarbeider sommerjobb – risikoutsatt ungdom", "Oslo kommune"],
    ["Sommerjobb som ambulansearbeider", "Capital Helse AS"],
    ["Trainee", "Ukjent AS"],
    ["Praktikant", "Riksdagsförvaltningen"],
    ["Summer Intern – Mechanical Engineering", "Ukjent Ltd"],
    ["Machine Learning Intern", "Ukjent Inc"],
    ["Deep Learning Research Intern", "IMC Trading"],
    ["People Partner Intern", "Robinhood"],
  ])("forkaster «%s» (%s)", (t, c) => expect(cls(t, c)).toBeNull());

  it("økonomiord i teksten redder ikke en tittel fra et annet fag", () => {
    const description = "Vi er 200 ansatte innen alt fra matematikk til samfunnsøkonomi.";
    expect(cls("Sommerjobber som forskningsassistent 2027", "Norsk Regnesentral", { description })).toBeNull();
    expect(cls("Sommerjobb i skogen", "Ukjent AS", { description })).toBeNull();
    expect(cls("Sommerjobb hos Ukjent 2027", "Ukjent AS", { description })).toBe("other");
    // Økonomijobber på sykehus og i helse er fortsatt med.
    expect(cls("Sommerjobb controller – helse", "Oslo universitetssykehus HF")).toBe("other");
    expect(cls("Research Assistant Intern, Economics", "Ukjent Ltd")).toBe("other");
    expect(cls("Research Assistant Intern, Finance", "Ukjent Ltd")).toBe("finance");
  });

  it("nøytral tittel: teksten eller en studentportal avgjør", () => {
    expect(cls("Sommerjobb 2027", "Ukjent AS", { description: "Vi søker deg som er siviløkonomstudent." })).toBe("other");
    expect(cls("Sommerjobb 2027", "Ukjent AS", { description: "Du må tåle tunge løft." })).toBeNull();
    expect(cls("Intern", "Ascender", { studentPortal: true, postingIndustry: "consulting" })).toBe("consulting");
    expect(cls("Sommerjobb", "KPMG", { studentPortal: true, postingIndustry: "consulting" })).toBe("audit");
    expect(cls("Summer Internship", "Golar Management", { studentPortal: true })).toBe("other");
  });
});
