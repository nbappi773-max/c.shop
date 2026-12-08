import { redirect } from "next/navigation";
import { all, one } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { Icon } from "@/components/icons";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export const metadata = { title: "Admin dashboard — C.shop" };

export default async function AdminDashboard() {
  const user = await getCurrentUser();
  if (!user || user.roleKey !== "super_admin") redirect("/login");

  const shops = one<{ total: number; trial: number; paid: number; expired: number; banned: number }>(
    `SELECT COUNT(*) AS total,
       SUM(CASE WHEN subscription_expires_at IS NULL AND trial_ends_at > datetime('now') THEN 1 ELSE 0 END) AS trial,
       SUM(CASE WHEN subscription_expires_at > datetime('now') THEN 1 ELSE 0 END) AS paid,
       SUM(CASE WHEN (trial_ends_at < datetime('now') OR trial_ends_at IS NULL) AND (subscription_expires_at IS NULL OR subscription_expires_at < datetime('now')) THEN 1 ELSE 0 END) AS expired,
       SUM(CASE WHEN status IN ('banned','suspended') THEN 1 ELSE 0 END) AS banned
     FROM shops`,
  );

  const pendingPayments = one<{ n: number }>(
    "SELECT COUNT(*) AS n FROM payments WHERE status = 'pending'",
  );
  const revenue = one<{ n: number }>(
    "SELECT COALESCE(SUM(amount),0) AS n FROM payments WHERE status = 'confirmed'",
  );
  const newSignups = one<{ n: number }>(
    "SELECT COUNT(*) AS n FROM shops WHERE date(created_at) = date('now')",
  );
  const failedEmails = one<{ n: number }>(
    "SELECT COUNT(*) AS n FROM email_log WHERE status = 'failed'",
  );

  const pendingList = all<{
    id: number;
    amount: number;
    method_key: string;
    sender_number: string;
    transaction_id: string;
    created_at: string;
    shop_name: string;
    plan_name: string | null;
    duration_months: number;
  }>(
    `SELECT p.id, p.amount, p.method_key, p.sender_number, p.transaction_id, p.created_at,
            p.duration_months, s.name AS shop_name, pl.name_en AS plan_name
     FROM payments p JOIN shops s ON s.id = p.shop_id LEFT JOIN plans pl ON pl.id = p.plan_id
     WHERE p.status = 'pending' ORDER BY p.id DESC LIMIT 10`,
  );

  const stats = [
    { label: "Total shops", value: shops?.total ?? 0, icon: "store" },
    { label: "On trial", value: shops?.trial ?? 0, icon: "clock" },
    { label: "Paid shops", value: shops?.paid ?? 0, icon: "badge-check" },
    { label: "Expired", value: shops?.expired ?? 0, icon: "lock" },
    { label: "New signups today", value: newSignups?.n ?? 0, icon: "user-plus" },
    { label: "Platform revenue", value: `৳${revenue?.n ?? 0}`, icon: "banknote" },
    { label: "Payments awaiting confirmation", value: pendingPayments?.n ?? 0, icon: "clock-4" },
    { label: "Failed emails", value: failedEmails?.n ?? 0, icon: "mail-warning" },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold">Platform dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Shops, subscriptions, payments and the platform at a glance.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardContent className="flex items-center gap-3 p-4">
              <span className="rounded-lg bg-accent p-2 text-accent-foreground">
                <Icon name={stat.icon} size={18} />
              </span>
              <div>
                <p className="text-xs text-muted-foreground">{stat.label}</p>
                <p className="text-xl font-semibold">{stat.value}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <p className="flex items-center gap-2 font-medium">
              <Icon name="clock-4" size={16} className="text-secondary" />
              Payments awaiting confirmation
            </p>
            <Button variant="outline" size="sm" asChild>
              <Link href="/admin/payments">Open queue</Link>
            </Button>
          </div>
          {pendingList.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">
              Nothing waiting for verification.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {pendingList.map((payment) => (
                <li key={payment.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                  <div>
                    <p className="font-medium">{payment.shop_name}</p>
                    <p className="text-xs text-muted-foreground">
                      {payment.plan_name ?? "Plan"} · {payment.duration_months} months ·{" "}
                      {payment.method_key} · from {payment.sender_number} · txid{" "}
                      {payment.transaction_id}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">৳{payment.amount}</span>
                    <Badge>{payment.created_at.slice(0, 10)}</Badge>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
