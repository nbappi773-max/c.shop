import { notFound, redirect } from "next/navigation";
import { all, one } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { PaymentForm } from "./payment-form";

export const metadata = { title: "Pay — C.shop" };

export default async function PayPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user || !user.shopId) redirect("/login");
  const { plan: planKey } = await searchParams;
  if (!planKey) redirect("/shop/subscription");

  const plan = one<{ key: string; name_en: string; price_6m: number; price_12m: number }>(
    "SELECT key, name_en, price_6m, price_12m FROM plans WHERE key = ? AND active = 1",
    planKey,
  );
  if (!plan) notFound();

  const methods = all<{
    key: string;
    name_en: string;
    name_bn: string;
    receiving_number: string | null;
    instructions_en: string | null;
    instructions_bn: string | null;
  }>("SELECT * FROM payment_methods WHERE enabled = 1 ORDER BY display_order");

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <PaymentForm
        planKey={plan.key}
        planName={plan.name_en}
        prices={{ six: plan.price_6m, twelve: plan.price_12m }}
        methods={methods}
      />
    </div>
  );
}
