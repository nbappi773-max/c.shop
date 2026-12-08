import Link from "next/link";
import { redirect } from "next/navigation";
import { all, one } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { getShopState } from "@/lib/billing";
import { Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

export const metadata = { title: "Subscription — C.shop" };

export default async function SubscriptionPage() {
  const user = await getCurrentUser();
  if (!user || !user.shopId) redirect("/login");
  const state = getShopState(user);

  const plans = all<{
    id: number;
    key: string;
    name_en: string;
    name_bn: string;
    price_6m: number;
    price_12m: number;
    discount_percent: number;
    max_staff: number;
    max_storage_mb: number;
  }>("SELECT * FROM plans WHERE active = 1 ORDER BY display_order");

  const methods = all<{
    id: number;
    key: string;
    name_en: string;
    name_bn: string;
    receiving_number: string | null;
    instructions_en: string | null;
  }>("SELECT * FROM payment_methods WHERE enabled = 1 ORDER BY display_order");

  const history = all<{
    id: number;
    plan_name: string | null;
    duration_months: number;
    amount: number;
    status: string;
    method_key: string;
    sender_number: string;
    transaction_id: string;
    rejection_reason: string | null;
    created_at: string;
  }>(
    `SELECT p.id, pl.name_en AS plan_name, p.duration_months, p.amount, p.status,
            p.method_key, p.sender_number, p.transaction_id, p.rejection_reason, p.created_at
     FROM payments p LEFT JOIN plans pl ON pl.id = p.plan_id
     WHERE p.shop_id = ? ORDER BY p.id DESC LIMIT 50`,
    user.shopId,
  );

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div>
        <h1 className="text-xl font-bold">Subscription</h1>
        <p className="text-sm text-muted-foreground">
          {state?.onTrial
            ? `Trial active — ${state.daysRemaining} days remaining.`
            : state?.plan
              ? `${state.plan.name_en} plan — ${state.daysRemaining} days remaining.`
              : "No active subscription."}
        </p>
      </div>

      {state?.locked ? (
        <Card className="border-destructive/40">
          <CardContent className="flex items-start gap-3 p-4">
            <Icon name="lock" className="mt-0.5 text-destructive" size={20} />
            <div>
              <p className="font-medium">Your shop is locked</p>
              <p className="text-sm text-muted-foreground">
                Send the payment for a plan below and the admin will verify it. Your shop
                unlocks as soon as the payment is confirmed.
              </p>
            </div>
          </CardContent>
        </Card>
      ) : null}

      <section className="space-y-2">
        <h2 className="text-sm font-semibold text-muted-foreground">Plans</h2>
        <div className="grid gap-3 md:grid-cols-3">
          {plans.map((plan) => (
            <Card key={plan.key} className={state?.plan?.key === plan.key ? "border-secondary" : undefined}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between text-base">
                  {plan.name_en}
                  <span className="text-sm font-normal text-muted-foreground">
                    {plan.name_bn}
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <p className="text-xl font-semibold">৳{plan.price_6m}</p>
                <p className="text-xs text-muted-foreground">for 6 months</p>
                <p className="text-xl font-semibold">৳{plan.price_12m}</p>
                <p className="text-xs text-muted-foreground">
                  for 1 year ({plan.discount_percent}% off two 6-month terms)
                </p>
                <Separator />
                <p className="text-xs text-muted-foreground">
                  {plan.max_staff} staff · {plan.max_storage_mb} MB storage
                </p>
                <Button asChild size="sm" className="w-full">
                  <Link href={`/shop/subscription/pay?plan=${plan.key}`}>Choose plan</Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-semibold text-muted-foreground">Payment methods</h2>
        {methods.length === 0 ? (
          <Card>
            <CardContent className="p-4 text-sm text-muted-foreground">
              No payment method is enabled right now. Please contact support.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {methods.map((method) => (
              <Card key={method.key}>
                <CardContent className="space-y-1 p-4">
                  <p className="font-medium">
                    {method.name_en} · {method.name_bn}
                  </p>
                  <p className="text-2xl font-semibold tracking-wide">
                    {method.receiving_number}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {method.instructions_en}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-semibold text-muted-foreground">Payment history</h2>
        <Card>
          <CardContent className="p-0">
            {history.length === 0 ? (
              <p className="p-8 text-center text-sm text-muted-foreground">
                No payment submitted yet.
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {history.map((payment) => (
                  <li key={payment.id} className="px-4 py-3 text-sm">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="font-medium">
                          {payment.plan_name ?? "Plan"} · {payment.duration_months} months
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {payment.method_key} · from {payment.sender_number} · txid{" "}
                          {payment.transaction_id} · {payment.created_at.slice(0, 10)}
                        </p>
                        {payment.rejection_reason ? (
                          <p className="text-xs text-destructive">
                            Rejected: {payment.rejection_reason}
                          </p>
                        ) : null}
                      </div>
                      <div className="text-right">
                        <p className="font-semibold">৳{payment.amount}</p>
                        <Badge
                          variant={
                            payment.status === "confirmed"
                              ? "secondary"
                              : payment.status === "rejected"
                                ? "destructive"
                                : "default"
                          }
                        >
                          {payment.status}
                        </Badge>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
