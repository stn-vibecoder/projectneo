"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { asUser, pgArray } from "@/lib/db";
import { CITIES, INDUSTRIES, isCity, isIndustry } from "@/lib/domain";
import { emptyToNull } from "@/lib/utils";
import { fail, ok, type ActionResult } from "./result";

export async function completeOnboarding(_: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const t = await getTranslations();
  const strings = (k: string) => formData.getAll(k).filter((v): v is string => typeof v === "string");
  const cities = [...new Set(strings("cities").filter(isCity))];
  const industries = [...new Set(strings("industries").filter(isIndustry))];
  if (cities.length === 0) return fail(t("onboarding.citiesRequired"));
  const user = await requireUser();
  try {
    await asUser(user.id, async (sql) => {
      await sql.query(
        `insert into user_preferences (user_id, cities, industries)
         values ($1, $2::city[], $3::industry[])
         on conflict (user_id) do update set cities = excluded.cities, industries = excluded.industries`,
        [user.id, pgArray(cities), pgArray(industries)],
      );
      await sql.query(`update profiles set onboarded_at = coalesce(onboarded_at, now()) where id = $1`, [user.id]);
    });
  } catch {
    return fail(t("common.error"));
  }
  revalidatePath("/", "layout");
  redirect("/feed");
}

const feedChoice = z.object({
  cities: z.array(z.enum(CITIES)).min(1).optional(),
  industries: z.array(z.enum(INDUSTRIES)).min(1).optional(),
});

/**
 * Husk byene og bransjene som er valgt i Stillinger, så de også gjelder neste
 * gang og på Oversikt. Siden oppdateres av adressen, så ingenting hentes på nytt her.
 */
export async function rememberFeedChoice(input: z.infer<typeof feedChoice>): Promise<ActionResult> {
  const t = await getTranslations("common");
  const parsed = feedChoice.safeParse(input);
  if (!parsed.success) return fail(t("error"));
  const user = await requireUser();
  const { cities, industries } = parsed.data;
  try {
    await asUser(user.id, (sql) =>
      sql.query(
        `insert into user_preferences (user_id, cities, industries)
         values ($1, coalesce($2::city[], '{}'), coalesce($3::industry[], '{}'))
         on conflict (user_id) do update
           set cities = coalesce($2::city[], user_preferences.cities),
               industries = coalesce($3::industry[], user_preferences.industries)`,
        [user.id, cities ? pgArray(cities) : null, industries ? pgArray(industries) : null],
      ),
    );
  } catch {
    return fail(t("error"));
  }
  return ok();
}

/** Hvor mange dager uten svar før en søknad vises under «Ikke hørt noe». */
export async function setGhostingDays(days: number): Promise<ActionResult> {
  const t = await getTranslations("common");
  if (!Number.isInteger(days) || days < 1 || days > 180) return fail(t("error"));
  const user = await requireUser();
  try {
    await asUser(user.id, (sql) => sql.query(`update profiles set ghosting_days = $2 where id = $1`, [user.id, days]));
  } catch {
    return fail(t("error"));
  }
  revalidatePath("/dashboard");
  return ok();
}

export async function updateDisplayName(name: string): Promise<ActionResult> {
  const t = await getTranslations("common");
  if (typeof name !== "string") return fail(t("error"));
  const user = await requireUser();
  try {
    await asUser(user.id, (sql) =>
      sql.query(`update profiles set display_name = $2 where id = $1`, [user.id, emptyToNull(name)?.slice(0, 80) ?? null]),
    );
  } catch {
    return fail(t("error"));
  }
  revalidatePath("/", "layout");
  return ok();
}
