"use server";

import { redirect } from "next/navigation";
import { all, one, run, tx } from "@/lib/db";
import {
  createSession,
  destroySession,
  hashPassword,
  logActivity,
  verifyPassword,
  getSettingNumber,
  clearRememberTokens,
} from "@/lib/auth";
import { mailer } from "@/lib/mail";

function randomToken() {
  return (
    Math.random().toString(36).slice(2) +
    Math.random().toString(36).slice(2) +
    Date.now().toString(36)
  );
}

export type ActionState = { error?: string; success?: string } | null;

export async function registerAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const name = String(formData.get("name") || "").trim();
  const shopName = String(formData.get("shop_name") || "").trim();
  const mobile = String(formData.get("mobile") || "").trim();
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");

  if (!name || !shopName || !mobile || !email || !password) {
    return { error: "All fields are required." };
  }
  if (password.length < 8) {
    return { error: "Password must be at least 8 characters." };
  }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return { error: "Enter a valid email address." };
  }
  const existing = one<{ id: number }>("SELECT id FROM users WHERE email = ?", email);
  if (existing) {
    return { error: "An account with this email already exists." };
  }

  const trialDays = getSettingNumber("trial_days", 7);
  const trialEndsAt = new Date(Date.now() + trialDays * 86400000).toISOString();

  const result = tx(() => {
    const ownerRole = one<{ id: number }>(
      "SELECT id FROM roles WHERE key = 'shop_owner'",
    );
    if (!ownerRole) throw new Error("Roles not initialised");

    const shopId = run(
      "INSERT INTO shops (name, address, mobile, email, status, trial_ends_at) VALUES (?,?,?,?,'active',?)",
      shopName,
      String(formData.get("address") || "").trim(),
      mobile,
      email,
      trialEndsAt,
    ).lastInsertRowid as number;

    const userId = run(
      "INSERT INTO users (shop_id, role_id, name, mobile, email, password_hash, status) VALUES (?,?,?,?,?,?,'active')",
      shopId,
      ownerRole.id,
      name,
      mobile,
      email,
      hashPassword(password),
    ).lastInsertRowid as number;

    run("UPDATE shops SET owner_user_id = ? WHERE id = ?", userId, shopId);

    const starterServices: Array<[string, string, string, number]> = [
      ["Photocopy", "page", "পাতা", 2],
      ["Printout", "page", "পাতা", 5],
      ["Passport photo sheet", "sheet", "শিট", 60],
      ["Lamination", "piece", "পিস", 20],
      ["ID card copy", "piece", "পিস", 30],
      ["CV print", "piece", "পিস", 40],
      ["Photo print (4R)", "piece", "পিস", 25],
      ["Lamination (A4)", "piece", "পিস", 50],
    ];
    for (const [sName, unitEn, unitBn, price] of starterServices) {
      run(
        "INSERT INTO services (shop_id, name, unit_en, unit_bn, default_price) VALUES (?,?,?,?,?)",
        shopId,
        sName,
        unitEn,
        unitBn,
        price,
      );
    }

    const templates = all<{ id: number }>(
      "SELECT id FROM templates LIMIT 0",
    );
    void templates;

    return { userId, shopId };
  });

  await createSession(result.userId, formData.get("remember") === "on");
  await mailer.welcome(email, shopName);
  logActivity(result.userId, name, "shop.register", "shop", result.shopId, shopName);

  redirect("/shop");
}

export async function loginAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const identifier = String(formData.get("identifier") || "").trim();
  const password = String(formData.get("password") || "");
  const remember = formData.get("remember") === "on";

  if (!identifier || !password) {
    return { error: "Enter your mobile number or email and your password." };
  }

  const user = one<{
    id: number;
    name: string;
    email: string;
    password_hash: string;
    status: string;
    shop_id: number | null;
    role_id: number;
  }>(
    `SELECT u.* FROM users u
     WHERE (LOWER(u.email) = LOWER(?) OR u.mobile = ?)
     LIMIT 1`,
    identifier,
    identifier,
  );

  if (!user || !verifyPassword(password, user.password_hash)) {
    return { error: "Invalid mobile number / email or password." };
  }

  if (user.status !== "active") {
    const shop = user.shop_id
      ? one<{ status: string }>("SELECT status FROM shops WHERE id = ?", user.shop_id)
      : null;
    const state = shop?.status === "banned" ? "banned" : "suspended";
    return {
      error:
        state === "banned"
          ? "This account has been banned. Contact support for details."
          : "This account is suspended. Contact support for details.",
    };
  }

  await createSession(user.id, remember);
  run("UPDATE users SET last_login_at = datetime('now') WHERE id = ?", user.id);
  logActivity(user.id, user.name, "auth.login");

  const role = one<{ key: string }>("SELECT key FROM roles WHERE id = ?", user.role_id);
  redirect(role?.key === "super_admin" ? "/admin" : "/shop");
}

export async function logoutAction() {
  const user = one<{ id: number; name: string }>(
    "SELECT id, name FROM users WHERE id = (SELECT user_id FROM sessions ORDER BY id DESC LIMIT 1)",
  );
  if (user) logActivity(user.id, user.name, "auth.logout");
  await destroySession();
  redirect("/");
}

export async function requestPasswordResetAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const user = one<{ id: number; email: string }>(
    "SELECT id, email FROM users WHERE email = ?",
    email,
  );
  if (!user) {
    // Do not reveal whether the address exists.
    return { success: "If that email is registered, a reset link has been sent." };
  }
  const token = randomToken();
  run(
    "INSERT INTO settings (key, value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')",
    `reset:${token}`,
    JSON.stringify({ userId: user.id, expires: Date.now() + 3600000 }),
  );
  const siteUrl = process.env.SITE_URL || "http://localhost:4000";
  await mailer.passwordReset(user.email, `${siteUrl}/reset-password?token=${token}`);
  return { success: "If that email is registered, a reset link has been sent." };
}

export async function resetPasswordAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const token = String(formData.get("token") || "");
  const password = String(formData.get("password") || "");
  const confirm = String(formData.get("confirm") || "");

  if (password.length < 8) {
    return { error: "Password must be at least 8 characters." };
  }
  if (password !== confirm) {
    return { error: "Passwords do not match." };
  }

  const raw = one<{ value: string }>(
    "SELECT value FROM settings WHERE key = ?",
    `reset:${token}`,
  );
  if (!raw) return { error: "This reset link is invalid or has expired." };
  const payload = JSON.parse(raw.value) as { userId: number; expires: number };
  if (Date.now() > payload.expires) {
    run("DELETE FROM settings WHERE key = ?", `reset:${token}`);
    return { error: "This reset link has expired. Please request a new one." };
  }

  run(
    "UPDATE users SET password_hash = ? WHERE id = ?",
    hashPassword(password),
    payload.userId,
  );
  run("DELETE FROM settings WHERE key = ?", `reset:${token}`);
  // A password change ends every saved login (FR-SHOP-02).
  clearRememberTokens(payload.userId);
  run("DELETE FROM sessions WHERE user_id = ?", payload.userId);

  return { success: "Password updated. You can sign in now." };
}
