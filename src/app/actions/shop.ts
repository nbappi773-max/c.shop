"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { all, one, run, tx } from "@/lib/db";
import {
  clearRememberTokens,
  hashPassword,
  hasPermission,
  logActivity,
  requireUser,
} from "@/lib/auth";
import { getShopState } from "@/lib/billing";

export type ShopActionState = { error?: string; success?: string } | null;

async function requireShop(permission: string) {
  const user = await requireUser();
  if (!user.shopId) throw new Error("FORBIDDEN");
  if (!hasPermission(user, permission)) throw new Error("FORBIDDEN");
  return { ...user, shopId: user.shopId };
}

/* ---------------- Customers ---------------- */

export async function createCustomerAction(
  _prev: ShopActionState,
  formData: FormData,
): Promise<ShopActionState> {
  const user = await requireShop("customers.manage");
  const name = String(formData.get("name") || "").trim();
  const mobile = String(formData.get("mobile") || "").trim();
  if (!name) return { error: "Customer name is required." };

  if (mobile) {
    const duplicate = one<{ id: number; name: string }>(
      "SELECT id, name FROM customers WHERE shop_id = ? AND mobile = ? AND mobile != ''",
      user.shopId,
      mobile,
    );
    if (duplicate && formData.get("confirm_duplicate") !== "yes") {
      return {
        error: `A customer with this mobile number already exists (${duplicate.name}). Save again to add the duplicate.`,
      };
    }
  }

  const id = run(
    "INSERT INTO customers (shop_id, name, mobile, address, note) VALUES (?,?,?,?,?)",
    user.shopId,
    name,
    mobile,
    String(formData.get("address") || "").trim(),
    String(formData.get("note") || "").trim(),
  ).lastInsertRowid as number;

  logActivity(user.id, user.name, "customer.create", "customer", id, name);
  revalidatePath("/shop/customers");
  revalidatePath("/shop");
  return { success: "Customer added." };
}

export async function updateCustomerAction(
  _prev: ShopActionState,
  formData: FormData,
): Promise<ShopActionState> {
  const user = await requireShop("customers.manage");
  const id = Number(formData.get("id"));
  const customer = one<{ id: number }>(
    "SELECT id FROM customers WHERE id = ? AND shop_id = ?",
    id,
    user.shopId,
  );
  if (!customer) return { error: "Customer not found." };

  run(
    "UPDATE customers SET name = ?, mobile = ?, address = ?, note = ? WHERE id = ? AND shop_id = ?",
    String(formData.get("name") || "").trim(),
    String(formData.get("mobile") || "").trim(),
    String(formData.get("address") || "").trim(),
    String(formData.get("note") || "").trim(),
    id,
    user.shopId,
  );
  logActivity(user.id, user.name, "customer.update", "customer", id);
  revalidatePath(`/shop/customers/${id}`);
  return { success: "Customer updated." };
}

export async function deleteCustomerAction(
  _prev: ShopActionState,
  formData: FormData,
): Promise<ShopActionState> {
  const user = await requireShop("customers.delete");
  const id = Number(formData.get("id"));
  const customer = one<{ id: number; name: string }>(
    "SELECT id, name FROM customers WHERE id = ? AND shop_id = ?",
    id,
    user.shopId,
  );
  if (!customer) return { error: "Customer not found." };
  run("DELETE FROM customers WHERE id = ? AND shop_id = ?", id, user.shopId);
  logActivity(user.id, user.name, "customer.delete", "customer", id, customer.name);
  revalidatePath("/shop/customers");
  revalidatePath("/shop");
  return { success: "Customer deleted with their saved work." };
}

/* ---------------- Services ---------------- */

export async function createServiceAction(
  _prev: ShopActionState,
  formData: FormData,
): Promise<ShopActionState> {
  const user = await requireShop("shop.settings");
  const name = String(formData.get("name") || "").trim();
  if (!name) return { error: "Service name is required." };
  run(
    "INSERT INTO services (shop_id, name, unit_en, unit_bn, default_price) VALUES (?,?,?,?,?)",
    user.shopId,
    name,
    String(formData.get("unit_en") || "piece").trim(),
    String(formData.get("unit_bn") || "পিস").trim(),
    Math.max(0, Number(formData.get("default_price")) || 0),
  );
  logActivity(user.id, user.name, "service.create", "service", undefined, name);
  revalidatePath("/shop/services");
  return { success: "Service added." };
}

export async function updateServiceAction(
  _prev: ShopActionState,
  formData: FormData,
): Promise<ShopActionState> {
  const user = await requireShop("shop.settings");
  const id = Number(formData.get("id"));
  run(
    "UPDATE services SET name = ?, unit_en = ?, unit_bn = ?, default_price = ?, active = ? WHERE id = ? AND shop_id = ?",
    String(formData.get("name") || "").trim(),
    String(formData.get("unit_en") || "piece").trim(),
    String(formData.get("unit_bn") || "পিস").trim(),
    Math.max(0, Number(formData.get("default_price")) || 0),
    formData.get("active") === "on" ? 1 : 0,
    id,
    user.shopId,
  );
  revalidatePath("/shop/services");
  return { success: "Service updated." };
}

export async function deleteServiceAction(
  _prev: ShopActionState,
  formData: FormData,
): Promise<ShopActionState> {
  const user = await requireShop("shop.settings");
  run(
    "DELETE FROM services WHERE id = ? AND shop_id = ?",
    Number(formData.get("id")),
    user.shopId,
  );
  revalidatePath("/shop/services");
  return { success: "Service removed." };
}

/* ---------------- Jobs ---------------- */

function nextJobNumber(shopId: number): string {
  const row = one<{ n: number }>(
    "SELECT COUNT(*) AS n FROM jobs WHERE shop_id = ?",
    shopId,
  );
  const count = (row?.n ?? 0) + 1;
  return `J${String(count).padStart(4, "0")}`;
}

export async function createJobAction(
  _prev: ShopActionState,
  formData: FormData,
): Promise<ShopActionState> {
  const user = await requireShop("jobs.manage");
  const state = getShopState(user);
  if (state?.locked) {
    return { error: "Your subscription has expired. Renew to create jobs." };
  }

  const customerId = Number(formData.get("customer_id")) || null;
  const names = formData.getAll("item_name").map((v) => String(v).trim());
  const quantities = formData.getAll("item_qty").map((v) => Number(v) || 0);
  const prices = formData.getAll("item_price").map((v) => Number(v) || 0);
  const serviceIds = formData.getAll("item_service_id").map((v) => Number(v) || 0);

  const items = names
    .map((name, index) => ({
      name,
      quantity: quantities[index] ?? 0,
      price: prices[index] ?? 0,
      serviceId: serviceIds[index] || null,
    }))
    .filter((item) => item.name && item.quantity > 0);

  if (items.length === 0) return { error: "Add at least one service item." };

  const total = items.reduce((sum, item) => sum + item.quantity * item.price, 0);
  const paid = Math.max(0, Number(formData.get("paid")) || 0);

  const jobId = tx(() => {
    const id = run(
      `INSERT INTO jobs (shop_id, customer_id, job_number, status, total, paid, due, delivery_note, created_by)
       VALUES (?,?,?,?,?,?,?,?,?)`,
      user.shopId,
      customerId,
      nextJobNumber(user.shopId),
      "pending",
      total,
      paid,
      Math.max(0, total - paid),
      String(formData.get("delivery_note") || "").trim(),
      user.id,
    ).lastInsertRowid as number;

    for (const item of items) {
      run(
        "INSERT INTO job_items (job_id, service_id, name, unit, quantity, price) VALUES (?,?,?,?,?,?)",
        id,
        item.serviceId,
        item.name,
        "piece",
        item.quantity,
        item.price,
      );
    }
    if (customerId) {
      run(
        "UPDATE customers SET last_visit_at = datetime('now') WHERE id = ? AND shop_id = ?",
        customerId,
        user.shopId,
      );
    }
    return id;
  });

  logActivity(user.id, user.name, "job.create", "job", jobId);
  revalidatePath("/shop/jobs");
  revalidatePath("/shop");
  return { success: "Job created." };
}

export async function updateJobStatusAction(
  _prev: ShopActionState,
  formData: FormData,
): Promise<ShopActionState> {
  const user = await requireShop("jobs.manage");
  const id = Number(formData.get("id"));
  const status = String(formData.get("status"));
  const allowed = ["pending", "in_progress", "ready", "delivered", "cancelled"];
  if (!allowed.includes(status)) return { error: "Invalid status." };

  const job = one<{ id: number }>(
    "SELECT id FROM jobs WHERE id = ? AND shop_id = ?",
    id,
    user.shopId,
  );
  if (!job) return { error: "Job not found." };

  run(
    "UPDATE jobs SET status = ?, delivered_at = CASE WHEN ? = 'delivered' THEN datetime('now') ELSE delivered_at END WHERE id = ? AND shop_id = ?",
    status,
    status,
    id,
    user.shopId,
  );
  logActivity(user.id, user.name, "job.status", "job", id, status);
  revalidatePath("/shop/jobs");
  revalidatePath(`/shop/jobs/${id}`);
  revalidatePath("/shop");
  return { success: `Job marked ${status.replace("_", " ")}.` };
}

export async function deleteJobAction(
  _prev: ShopActionState,
  formData: FormData,
): Promise<ShopActionState> {
  const user = await requireShop("jobs.delete");
  const id = Number(formData.get("id"));
  run("DELETE FROM jobs WHERE id = ? AND shop_id = ?", id, user.shopId);
  logActivity(user.id, user.name, "job.delete", "job", id);
  revalidatePath("/shop/jobs");
  revalidatePath("/shop");
  return { success: "Job deleted." };
}

/* ---------------- Staff ---------------- */

export async function createStaffAction(
  _prev: ShopActionState,
  formData: FormData,
): Promise<ShopActionState> {
  const user = await requireShop("shop.settings");
  const state = getShopState(user);
  const maxStaff = state?.plan?.max_staff ?? 2;
  const current = one<{ n: number }>(
    "SELECT COUNT(*) AS n FROM users WHERE shop_id = ? AND status = 'active'",
    user.shopId,
  );
  if ((current?.n ?? 0) >= maxStaff) {
    return { error: `Your plan allows ${maxStaff} staff accounts.` };
  }

  const name = String(formData.get("name") || "").trim();
  const mobile = String(formData.get("mobile") || "").trim();
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  if (!name || !mobile || !email || password.length < 8) {
    return { error: "All fields are required and the password needs 8+ characters." };
  }
  if (one("SELECT id FROM users WHERE email = ?", email)) {
    return { error: "That email is already registered." };
  }
  const staffRole = one<{ id: number }>("SELECT id FROM roles WHERE key = 'staff'");
  if (!staffRole) return { error: "Staff role missing." };

  run(
    "INSERT INTO users (shop_id, role_id, name, mobile, email, password_hash) VALUES (?,?,?,?,?,?)",
    user.shopId,
    staffRole.id,
    name,
    mobile,
    email,
    hashPassword(password),
  );
  logActivity(user.id, user.name, "staff.create", "user", undefined, name);
  revalidatePath("/shop/staff");
  return { success: "Staff account created." };
}

export async function removeStaffAction(
  _prev: ShopActionState,
  formData: FormData,
): Promise<ShopActionState> {
  const user = await requireShop("shop.settings");
  const id = Number(formData.get("id"));
  const staff = one<{ id: number; name: string }>(
    "SELECT id, name FROM users WHERE id = ? AND shop_id = ?",
    id,
    user.shopId,
  );
  if (!staff) return { error: "Staff account not found." };
  run("UPDATE users SET status = 'disabled' WHERE id = ? AND shop_id = ?", id, user.shopId);
  clearRememberTokens(id);
  logActivity(user.id, user.name, "staff.disable", "user", id, staff.name);
  revalidatePath("/shop/staff");
  return { success: "Staff access removed." };
}

/* ---------------- Shop settings ---------------- */

export async function updateShopSettingsAction(
  _prev: ShopActionState,
  formData: FormData,
): Promise<ShopActionState> {
  const user = await requireShop("shop.settings");
  run(
    "UPDATE shops SET name = ?, address = ?, mobile = ?, email = ? WHERE id = ?",
    String(formData.get("name") || "").trim(),
    String(formData.get("address") || "").trim(),
    String(formData.get("mobile") || "").trim(),
    String(formData.get("email") || "").trim(),
    user.shopId,
  );
  logActivity(user.id, user.name, "shop.settings.update", "shop", user.shopId);
  revalidatePath("/shop/settings");
  revalidatePath("/shop");
  return { success: "Shop settings saved." };
}

/* ---------------- Profile ---------------- */

export async function updateProfileAction(
  _prev: ShopActionState,
  formData: FormData,
): Promise<ShopActionState> {
  const user = await requireUser();
  const name = String(formData.get("name") || "").trim();
  const language = String(formData.get("language") || "bn");
  const theme = String(formData.get("theme") || "system");
  if (!name) return { error: "Name is required." };
  run(
    "UPDATE users SET name = ?, language = ?, theme_preference = ? WHERE id = ?",
    name,
    language === "en" ? "en" : "bn",
    ["system", "light", "dark"].includes(theme) ? theme : "system",
    user.id,
  );
  return { success: "Profile saved." };
}

export async function changePasswordAction(
  _prev: ShopActionState,
  formData: FormData,
): Promise<ShopActionState> {
  const user = await requireUser();
  const current = String(formData.get("current_password") || "");
  const next = String(formData.get("new_password") || "");
  const confirm = String(formData.get("confirm_password") || "");
  if (next.length < 8) return { error: "New password needs at least 8 characters." };
  if (next !== confirm) return { error: "Passwords do not match." };

  const row = one<{ password_hash: string }>(
    "SELECT password_hash FROM users WHERE id = ?",
    user.id,
  );
  if (!row) return { error: "Account not found." };
  const { verifyPassword } = await import("@/lib/auth");
  if (!verifyPassword(current, row.password_hash)) {
    return { error: "Current password is wrong." };
  }
  run(
    "UPDATE users SET password_hash = ? WHERE id = ?",
    hashPassword(next),
    user.id,
  );
  clearRememberTokens(user.id);
  logActivity(user.id, user.name, "auth.password_change", "user", user.id);
  return { success: "Password changed. Saved logins on other browsers were ended." };
}

/* ---------------- Queries used by pages ---------------- */

export async function searchCustomers(shopId: number, query: string) {
  const like = `%${query}%`;
  return all<{
    id: number;
    name: string;
    mobile: string | null;
    last_visit_at: string | null;
    job_count: number;
    last_job: string | null;
  }>(
    `SELECT c.id, c.name, c.mobile, c.last_visit_at,
       (SELECT COUNT(*) FROM jobs j WHERE j.customer_id = c.id) AS job_count,
       (SELECT j.job_number FROM jobs j WHERE j.customer_id = c.id ORDER BY j.id DESC LIMIT 1) AS last_job
     FROM customers c
     WHERE c.shop_id = ? AND (c.name LIKE ? OR IFNULL(c.mobile,'') LIKE ?)
     ORDER BY c.last_visit_at DESC, c.id DESC
     LIMIT 50`,
    shopId,
    like,
    like,
  );
}

export async function redirectToShop() {
  redirect("/shop");
}
