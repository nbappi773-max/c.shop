"use server";

import { revalidatePath } from "next/cache";
import { all, one, run } from "@/lib/db";
import { requireUser, logActivity } from "@/lib/auth";
import { mailer } from "@/lib/mail";

export type PaymentActionState = { error?: string; success?: string } | null;

export async function submitPaymentAction(
  _prev: PaymentActionState,
  formData: FormData,
): Promise<PaymentActionState> {
  const user = await requireUser();
  if (!user.shopId) return { error: "No shop attached to this account." };

  const planKey = String(formData.get("plan_key") || "");
  const duration = Number(formData.get("duration_months"));
  const methodKey = String(formData.get("method_key") || "");
  const senderNumber = String(formData.get("sender_number") || "").trim();
  const transactionId = String(formData.get("transaction_id") || "").trim();

  if (!planKey || ![6, 12].includes(duration)) {
    return { error: "Choose a plan and a duration." };
  }
  if (!methodKey || !senderNumber || !transactionId) {
    return { error: "Payment method, sender number and transaction ID are required." };
  }

  const plan = one<{ id: number; price_6m: number; price_12m: number }>(
    "SELECT id, price_6m, price_12m FROM plans WHERE key = ? AND active = 1",
    planKey,
  );
  if (!plan) return { error: "That plan is not available." };

  const method = one<{ id: number; enabled: number }>(
    "SELECT id, enabled FROM payment_methods WHERE key = ?",
    methodKey,
  );
  if (!method || !method.enabled) {
    return { error: "That payment method is not available." };
  }

  const duplicate = one<{ id: number; status: string }>(
    "SELECT id, status FROM payments WHERE transaction_id = ? LIMIT 1",
    transactionId,
  );
  if (duplicate) {
    return {
      error:
        duplicate.status === "confirmed"
          ? "This transaction ID was already used for a confirmed payment."
          : "This transaction ID was already submitted. It is waiting for verification.",
    };
  }

  const amount = duration === 12 ? plan.price_12m : plan.price_6m;

  const paymentId = run(
    `INSERT INTO payments (shop_id, plan_id, duration_months, amount, method_key, sender_number, transaction_id, status)
     VALUES (?,?,?,?,?,?,?,'pending')`,
    user.shopId,
    plan.id,
    duration,
    amount,
    methodKey,
    senderNumber,
    transactionId,
  ).lastInsertRowid as number;

  logActivity(user.id, user.name, "payment.submit", "payment", paymentId, `৳${amount}`);
  await mailer.paymentReceived(user.email, `৳${amount}`);

  revalidatePath("/shop/subscription");
  return { success: "Payment submitted — waiting for admin verification." };
}
