import { redirect } from "next/navigation";
import { all, one } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { Icon } from "@/components/icons";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AdminForm } from "../admin-form";
import { rejectPaymentAction, verifyPaymentAction } from "@/app/actions/admin";

export const metadata = { title: "Payments — Admin" };

export default async function AdminPaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user || user.roleKey !== "super_admin") redirect("/login");
  const { status = "pending" } = await searchParams;

  const payments = all<{
    id: number;
    amount: number;
    method_key: string;
    sender_number: string;
    transaction_id: string;
    status: string;
    rejection_reason: string | null;
    duration_months: number;
    created_at: string;
    shop_name: string;
    shop_id: number;
    plan_name: string | null;
  }>(
    `SELECT p.*, s.name AS shop_name, s.id AS shop_id, pl.name_en AS plan_name
     FROM payments p JOIN shops s ON s.id = p.shop_id LEFT JOIN plans pl ON pl.id = p.plan_id
     WHERE (? = '' OR p.status = ?)
     ORDER BY CASE p.status WHEN 'pending' THEN 0 WHEN 'confirmed' THEN 1 ELSE 2 END, p.id DESC
     LIMIT 100`,
    status,
    status,
  );

  const confirmedTx = new Set(
    all<{ transaction_id: string }>(
      "SELECT transaction_id FROM payments WHERE status = 'confirmed'",
    ).map((row) => row.transaction_id),
  );

  const counts = {
    pending: one<{ n: number }>("SELECT COUNT(*) AS n FROM payments WHERE status='pending'")?.n ?? 0,
    confirmed:
      one<{ n: number }>("SELECT COUNT(*) AS n FROM payments WHERE status='confirmed'")?.n ?? 0,
    rejected:
      one<{ n: number }>("SELECT COUNT(*) AS n FROM payments WHERE status='rejected'")?.n ?? 0,
  };

  const tabs = [
    { value: "pending", label: `Pending (${counts.pending})` },
    { value: "confirmed", label: `Confirmed (${counts.confirmed})` },
    { value: "rejected", label: `Rejected (${counts.rejected})` },
    { value: "", label: "All" },
  ];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold">Payments</h1>
        <p className="text-sm text-muted-foreground">
          Manual mobile banking submissions. Confirming activates the membership
          immediately.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <a
            key={tab.value || "all"}
            href={tab.value ? `/admin/payments?status=${tab.value}` : "/admin/payments"}
            className={`rounded-full border px-3 py-1.5 text-sm ${
              status === tab.value
                ? "border-secondary bg-accent text-accent-foreground"
                : "border-border text-muted-foreground hover:bg-muted"
            }`}
          >
            {tab.label}
          </a>
        ))}
      </div>

      <div className="space-y-3">
        {payments.map((payment) => (
          <Card key={payment.id}>
            <CardContent className="space-y-3 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{payment.shop_name}</p>
                  <p className="text-sm text-muted-foreground">
                    {payment.plan_name ?? "Plan"} · {payment.duration_months} months ·{" "}
                    {payment.method_key}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    From {payment.sender_number} · txid {payment.transaction_id} ·{" "}
                    {payment.created_at.slice(0, 16).replace("T", " ")}
                  </p>
                  {confirmedTx.has(payment.transaction_id) && payment.status !== "confirmed" ? (
                    <p className="mt-1 flex items-center gap-1 text-xs text-destructive">
                      <Icon name="triangle-alert" size={12} />
                      Possible duplicate — this transaction ID was already confirmed.
                    </p>
                  ) : null}
                  {payment.rejection_reason ? (
                    <p className="mt-1 text-xs text-destructive">
                      Rejected: {payment.rejection_reason}
                    </p>
                  ) : null}
                </div>
                <div className="flex flex-col items-end gap-2">
                  <span className="text-lg font-semibold">৳{payment.amount}</span>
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

              {payment.status === "pending" ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-lg border border-border p-3">
                    <p className="mb-2 text-sm font-medium">Confirm</p>
                    <AdminForm action={verifyPaymentAction} submitLabel="Confirm payment">
                      <input type="hidden" name="id" value={payment.id} />
                      <p className="text-xs text-muted-foreground">
                        Activates the membership now and emails the shop the new expiry date.
                      </p>
                    </AdminForm>
                  </div>
                  <div className="rounded-lg border border-border p-3">
                    <p className="mb-2 text-sm font-medium">Reject</p>
                    <AdminForm action={rejectPaymentAction} submitLabel="Reject payment">
                      <input type="hidden" name="id" value={payment.id} />
                      <Label className="text-xs" htmlFor={`reason-${payment.id}`}>
                        Reason (required — the shop sees it)
                      </Label>
                      <Input id={`reason-${payment.id}`} name="reason" required />
                    </AdminForm>
                  </div>
                </div>
              ) : null}
            </CardContent>
          </Card>
        ))}
        {payments.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center text-sm text-muted-foreground">
              No payment in this list.
            </CardContent>
          </Card>
        ) : null}
      </div>
    </div>
  );
}
