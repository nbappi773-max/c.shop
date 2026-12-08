"use server";

import { revalidatePath } from "next/cache";
import { all, one, run, tx } from "@/lib/db";
import { logActivity, requirePermission, getSetting, setSetting } from "@/lib/auth";
import { mailer } from "@/lib/mail";

export type AdminActionState = { error?: string; success?: string } | null;

async function requireAdmin(permission: string) {
  const user = await requirePermission(permission);
  if (user.roleKey !== "super_admin") throw new Error("FORBIDDEN");
  return user;
}

function addMonths(date: Date, months: number) {
  const result = new Date(date);
  result.setMonth(result.getMonth() + months);
  return result;
}

/* ---------------- Payments ---------------- */

export async function verifyPaymentAction(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const admin = await requireAdmin("payments.verify");
  const paymentId = Number(formData.get("id"));
  const payment = one<{
    id: number;
    shop_id: number;
    plan_id: number;
    duration_months: number;
    amount: number;
    status: string;
    shop_name: string;
    shop_email: string;
    trial_ends_at: string | null;
    subscription_expires_at: string | null;
  }>(
    `SELECT p.*, s.name AS shop_name, s.email AS shop_email, s.trial_ends_at, s.subscription_expires_at
     FROM payments p JOIN shops s ON s.id = p.shop_id WHERE p.id = ?`,
    paymentId,
  );
  if (!payment) return { error: "Payment not found." };
  if (payment.status !== "pending") {
    return { error: "This payment was already handled." };
  }

  const plan = one<{ id: number }>("SELECT id FROM plans WHERE id = ?", payment.plan_id);
  const now = new Date();
  const renewalFrom = getSetting("renewal_from", "expiry");
  const currentExpiry = payment.subscription_expires_at
    ? new Date(payment.subscription_expires_at)
    : null;
  const start =
    renewalFrom === "now" || !currentExpiry || currentExpiry < now
      ? now
      : currentExpiry;
  const expires = addMonths(start, payment.duration_months);

  tx(() => {
    const subscriptionId = run(
      `INSERT INTO subscriptions (shop_id, plan_id, duration_months, amount, starts_at, expires_at, status)
       VALUES (?,?,?,?,?,?,'active')`,
      payment.shop_id,
      plan?.id ?? null,
      payment.duration_months,
      payment.amount,
      start.toISOString(),
      expires.toISOString(),
    ).lastInsertRowid as number;

    run(
      `UPDATE payments SET status = 'confirmed', verified_by = ?, verified_at = datetime('now'), subscription_id = ? WHERE id = ?`,
      admin.id,
      subscriptionId,
      paymentId,
    );
    run(
      "UPDATE shops SET current_plan_id = ?, subscription_expires_at = ? WHERE id = ?",
      plan?.id ?? null,
      expires.toISOString(),
      payment.shop_id,
    );
    // A confirmed payment removes the per-feature trial caps.
    run("DELETE FROM feature_usage WHERE shop_id = ?", payment.shop_id);
  });

  await mailer.paymentVerified(payment.shop_email, expires.toISOString().slice(0, 10));
  logActivity(
    admin.id,
    admin.name,
    "payment.confirm",
    "payment",
    paymentId,
    `৳${payment.amount} for ${payment.shop_name}`,
  );
  revalidatePath("/admin/payments");
  revalidatePath("/admin");
  return { success: "Payment confirmed. The shop is unlocked." };
}

export async function rejectPaymentAction(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const admin = await requireAdmin("payments.verify");
  const paymentId = Number(formData.get("id"));
  const reason = String(formData.get("reason") || "").trim();
  if (!reason) return { error: "A reason is required to reject a payment." };

  const payment = one<{
    id: number;
    status: string;
    shop_email: string;
    shop_name: string;
  }>(
    "SELECT p.id, p.status, s.email AS shop_email, s.name AS shop_name FROM payments p JOIN shops s ON s.id = p.shop_id WHERE p.id = ?",
    paymentId,
  );
  if (!payment) return { error: "Payment not found." };
  if (payment.status !== "pending") return { error: "This payment was already handled." };

  run(
    "UPDATE payments SET status = 'rejected', rejection_reason = ?, verified_by = ?, verified_at = datetime('now') WHERE id = ?",
    reason,
    admin.id,
    paymentId,
  );
  await mailer.paymentRejected(payment.shop_email, reason);
  logActivity(admin.id, admin.name, "payment.reject", "payment", paymentId, reason);
  revalidatePath("/admin/payments");
  return { success: "Payment rejected and the shop has been notified." };
}

/* ---------------- Shops ---------------- */

export async function updateShopStatusAction(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const admin = await requireAdmin("shops.manage");
  const shopId = Number(formData.get("shop_id"));
  const action = String(formData.get("action"));
  const reason = String(formData.get("reason") || "").trim();

  const shop = one<{ id: number; name: string; email: string; status: string }>(
    "SELECT id, name, email, status FROM shops WHERE id = ?",
    shopId,
  );
  if (!shop) return { error: "Shop not found." };

  if (action === "extend") {
    const days = Number(formData.get("days")) || 30;
    const base = shop.status;
    void base;
    const current = one<{ subscription_expires_at: string | null; trial_ends_at: string | null }>(
      "SELECT subscription_expires_at, trial_ends_at FROM shops WHERE id = ?",
      shopId,
    );
    const reference =
      current?.subscription_expires_at && new Date(current.subscription_expires_at) > new Date()
        ? new Date(current.subscription_expires_at)
        : new Date();
    const expires = addMonths(reference, Math.round(days / 30));
    run(
      "UPDATE shops SET subscription_expires_at = ? WHERE id = ?",
      expires.toISOString(),
      shopId,
    );
    logActivity(admin.id, admin.name, "shop.extend", "shop", shopId, `${days} days`);
    revalidatePath("/admin/shops");
    return { success: "Membership extended." };
  }

  if (action === "suspend" || action === "ban") {
    if (!reason) return { error: "A reason is required for a notice." };
    const status = action === "suspend" ? "suspended" : "banned";
    run("UPDATE shops SET status = ? WHERE id = ?", status, shopId);
    run("DELETE FROM remember_tokens WHERE user_id IN (SELECT id FROM users WHERE shop_id = ?)", shopId);
    run("DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE shop_id = ?)", shopId);
    run(
      `INSERT INTO notices (shop_id, type, reason, message_en, message_bn, effective_date)
       VALUES (?,?,?,?,?,date('now'))`,
      shopId,
      status,
      reason,
      `Your shop account has been ${status}. Reason: ${reason}`,
      `আপনার শপ অ্যাকাউন্ট ${status} করা হয়েছে। কারণ: ${reason}`,
    );
    await mailer.notice(shop.email, `Account ${status}`, reason);
    logActivity(admin.id, admin.name, `shop.${status}`, "shop", shopId, reason);
    revalidatePath("/admin/shops");
    return { success: `Shop ${status}. Notice delivered to the shop and by email.` };
  }

  if (action === "reactivate") {
    run("UPDATE shops SET status = 'active' WHERE id = ?", shopId);
    logActivity(admin.id, admin.name, "shop.reactivate", "shop", shopId);
    revalidatePath("/admin/shops");
    return { success: "Shop reactivated. Its data is unchanged." };
  }

  return { error: "Unknown action." };
}

/* ---------------- Plans ---------------- */

export async function updatePlanAction(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const admin = await requireAdmin("plans.manage");
  const planId = Number(formData.get("id"));
  const plan = one<{ id: number }>("SELECT id FROM plans WHERE id = ?", planId);
  if (!plan) return { error: "Plan not found." };

  run(
    `UPDATE plans SET price_6m = ?, price_12m = ?, discount_percent = ?, max_staff = ?,
       max_storage_mb = ?, max_jobs_per_month = ?, max_customers = ?, active = ?
     WHERE id = ?`,
    Math.max(0, Number(formData.get("price_6m")) || 0),
    Math.max(0, Number(formData.get("price_12m")) || 0),
    Math.max(0, Number(formData.get("discount_percent")) || 0),
    Math.max(0, Number(formData.get("max_staff")) || 0),
    Math.max(0, Number(formData.get("max_storage_mb")) || 0),
    Math.max(0, Number(formData.get("max_jobs_per_month")) || 0),
    Math.max(0, Number(formData.get("max_customers")) || 0),
    formData.get("active") === "on" ? 1 : 0,
    planId,
  );
  logActivity(admin.id, admin.name, "plan.update", "plan", planId);
  revalidatePath("/admin/plans");
  revalidatePath("/shop/subscription");
  revalidatePath("/");
  return { success: "Plan saved. New purchases use the new price immediately." };
}

/* ---------------- Payment methods ---------------- */

export async function updatePaymentMethodAction(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const admin = await requireAdmin("settings.manage");
  const id = Number(formData.get("id"));
  run(
    "UPDATE payment_methods SET receiving_number = ?, instructions_en = ?, instructions_bn = ?, enabled = ? WHERE id = ?",
    String(formData.get("receiving_number") || "").trim(),
    String(formData.get("instructions_en") || "").trim(),
    String(formData.get("instructions_bn") || "").trim(),
    formData.get("enabled") === "on" ? 1 : 0,
    id,
  );
  logActivity(admin.id, admin.name, "payment_method.update", "payment_method", id);
  revalidatePath("/admin/payment-methods");
  revalidatePath("/shop/subscription");
  return { success: "Payment method saved." };
}

/* ---------------- Tools registry ---------------- */

export async function updateToolAction(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const admin = await requireAdmin("tools.publish");
  const id = Number(formData.get("id"));
  const tool = one<{ id: number; key: string }>("SELECT id, key FROM tools WHERE id = ?", id);
  if (!tool) return { error: "Tool not found." };

  const planKeys = formData.getAll("plans").map((value) => String(value));

  run(
    `UPDATE tools SET name_en = ?, name_bn = ?, description_en = ?, description_bn = ?,
       icon_library = ?, icon_name = ?, route = ?, type = ?, link_url = ?, link_target = ?,
       display_order = ?, published = ?, plans = ?, available_in_trial = ?
     WHERE id = ?`,
    String(formData.get("name_en") || "").trim(),
    String(formData.get("name_bn") || "").trim(),
    String(formData.get("description_en") || "").trim(),
    String(formData.get("description_bn") || "").trim(),
    String(formData.get("icon_library") === "fontawesome" ? "fontawesome" : "lucide"),
    String(formData.get("icon_name") || "wrench").trim(),
    String(formData.get("route") || "").trim() || null,
    String(formData.get("type") === "link" ? "link" : "built-in"),
    String(formData.get("link_url") || "").trim() || null,
    String(formData.get("link_target") === "frame" ? "frame" : "new-tab"),
    Number(formData.get("display_order")) || 0,
    formData.get("published") === "on" ? 1 : 0,
    JSON.stringify(planKeys),
    formData.get("available_in_trial") === "on" ? 1 : 0,
    id,
  );

  logActivity(admin.id, admin.name, "tool.update", "tool", id, tool.key);
  revalidatePath("/admin/tools");
  revalidatePath("/shop/tools");
  return { success: "Tool saved and published state applied." };
}

export async function toggleToolPublishedAction(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const admin = await requireAdmin("tools.publish");
  const id = Number(formData.get("id"));
  const tool = one<{ id: number; key: string; published: number }>(
    "SELECT id, key, published FROM tools WHERE id = ?",
    id,
  );
  if (!tool) return { error: "Tool not found." };

  const next = tool.published === 1 ? 0 : 1;
  run("UPDATE tools SET published = ? WHERE id = ?", next, id);
  logActivity(
    admin.id,
    admin.name,
    next ? "tool.publish" : "tool.unpublish",
    "tool",
    id,
    tool.key,
  );
  revalidatePath("/admin/tools");
  revalidatePath("/shop/tools");
  return {
    success:
      next
        ? "Tool is now live in the shops of the included plans."
        : "Tool removed from the menus. Saved outputs stay on customer pages.",
  };
}

/* ---------------- Settings ---------------- */

const NUMERIC_SETTINGS = new Set([
  "trial_days",
  "trial_feature_limit",
  "remember_days",
  "max_bulk_files",
  "max_image_mb",
  "max_pdf_mb",
  "max_pdf_pages",
  "smtp_port",
  "delete_notice_days",
]);

export async function updateSettingsAction(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const admin = await requireAdmin("settings.manage");
  const entries = formData.getAll("setting_key").map((key, index) => [
    String(key),
    String(formData.getAll("setting_value")[index] ?? ""),
  ]) as Array<[string, string]>;

  for (const [key, value] of entries) {
    if (!key) continue;
    if (NUMERIC_SETTINGS.has(key)) {
      setSetting(key, String(Math.max(0, Number(value) || 0)));
    } else {
      setSetting(key, value);
    }
  }

  logActivity(admin.id, admin.name, "settings.update", "settings", undefined, `${entries.length} values`);
  revalidatePath("/admin/settings");
  revalidatePath("/shop");
  revalidatePath("/");
  return { success: "Settings saved." };
}

/* ---------------- Roles & permissions ---------------- */

export async function toggleStaffPermissionAction(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const admin = await requireAdmin("roles.manage");
  const permissionKey = String(formData.get("permission_key"));
  const roleId = Number(formData.get("role_id"));

  const role = one<{ id: number; key: string }>("SELECT id, key FROM roles WHERE id = ?", roleId);
  if (!role || role.key === "super_admin") {
    return { error: "That role cannot be changed." };
  }
  const permission = one<{ id: number }>("SELECT id FROM permissions WHERE key = ?", permissionKey);
  if (!permission) return { error: "Permission not found." };

  const existing = one<{ role_id: number }>(
    "SELECT role_id FROM role_permissions WHERE role_id = ? AND permission_id = ?",
    roleId,
    permission.id,
  );
  if (existing) {
    run(
      "DELETE FROM role_permissions WHERE role_id = ? AND permission_id = ?",
      roleId,
      permission.id,
    );
  } else {
    run(
      "INSERT INTO role_permissions (role_id, permission_id) VALUES (?,?)",
      roleId,
      permission.id,
    );
  }

  logActivity(
    admin.id,
    admin.name,
    "permission.toggle",
    "role",
    roleId,
    `${permissionKey} ${existing ? "removed" : "granted"}`,
  );
  revalidatePath("/admin/roles");
  return { success: "Permission updated." };
}

/* ---------------- Announcements ---------------- */

export async function createAnnouncementAction(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const admin = await requireAdmin("announcements.manage");
  const message = String(formData.get("message") || "").trim();
  if (!message) return { error: "Write the announcement text." };
  const starts = String(formData.get("starts_on") || "");
  const ends = String(formData.get("ends_on") || "");

  run(
    `INSERT INTO notices (shop_id, type, message_en, message_bn, effective_date)
     VALUES (NULL, 'announcement', ?, ?, ?)`,
    message,
    message,
    starts || null,
  );
  run(
    "INSERT INTO settings (key, value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    `announcement_ends_${Date.now()}`,
    ends,
  );
  logActivity(admin.id, admin.name, "announcement.create", "notice", undefined, message);
  revalidatePath("/admin/announcements");
  return { success: "Announcement published to every shop dashboard." };
}
