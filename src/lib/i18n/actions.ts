"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { LOCALE_COOKIE, parseLocale } from "./index";

/** Public: anyone may choose a language. It only sets a cookie that names one of the languages. */
export async function setLocale(value: string): Promise<void> {
  const jar = await cookies();
  jar.set(LOCALE_COOKIE, parseLocale(value), { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  revalidatePath("/", "layout");
}
