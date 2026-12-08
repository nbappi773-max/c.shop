"use server";

import { revalidatePath } from "next/cache";
import { run } from "@/lib/db";
import { requireUser } from "@/lib/auth";

export async function setLanguageAction(userId: number, language: "bn" | "en") {
  const user = await requireUser();
  if (user.id !== userId) throw new Error("FORBIDDEN");
  run(
    "UPDATE users SET language = ? WHERE id = ?",
    language === "en" ? "en" : "bn",
    user.id,
  );
  return { ok: true };
}

/** Saves the theme choice on the user's account (FR-PROFILE-02). */
export async function saveThemeAction(preference: "system" | "light" | "dark") {
  const user = await requireUser();
  const value = ["system", "light", "dark"].includes(preference) ? preference : "system";
  run("UPDATE users SET theme_preference = ? WHERE id = ?", value, user.id);
  revalidatePath("/", "layout");
  return { ok: true, theme: value };
}
