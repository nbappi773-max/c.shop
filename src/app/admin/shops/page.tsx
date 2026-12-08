import { redirect } from "next/navigation";
import { all } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { Icon } from "@/components/icons";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AdminForm } from "../admin-form";
import { updateShopStatusAction } from "@/app/actions/admin";

export const metadata = { title: "Shops — Admin" };

export default async function AdminShopsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user || user.roleKey !== "super_admin") redirect("/login");
  const { q = "" } = await searchParams;
  const like = `%${q}%`;

  const shops = all<{
    id: number;
    name: string;
    mobile: string | null;
    email: string | null;
    status: string;
    trial_ends_at: string | null;
    subscription_expires_at: string | null;
    created_at: string;
    plan_name: string | null;
    customer_count: number;
  }>(
    `SELECT s.id, s.name, s.mobile, s.email, s.status, s.trial_ends_at, s.subscription_expires_at, s.created_at,
            p.name_en AS plan_name,
            (SELECT COUNT(*) FROM customers c WHERE c.shop_id = s.id) AS customer_count
     FROM shops s LEFT JOIN plans p ON p.id = s.current_plan_id
     WHERE (? = '' OR s.name LIKE ? OR IFNULL(s.mobile,'') LIKE ? OR IFNULL(s.email,'') LIKE ?)
     ORDER BY s.id DESC LIMIT 100`,
    q,
    like,
    like,
    like,
  );

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold">Shops</h1>
        <p className="text-sm text-muted-foreground">
          New shops are active immediately — there is no approval step.
        </p>
      </div>

      <form className="flex gap-2">
        <Input name="q" defaultValue={q} placeholder="Search shop, mobile, email…" className="max-w-md" />
        <button type="submit" className="rounded-lg border border-border px-3 text-sm">
          <Icon name="search" size={16} />
        </button>
      </form>

      <div className="space-y-3">
        {shops.map((shop) => {
          const expired =
            (shop.subscription_expires_at ?? shop.trial_ends_at ?? "") <
            new Date().toISOString();
          return (
            <Card key={shop.id}>
              <CardContent className="space-y-3 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">{shop.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {shop.mobile || "—"} · {shop.email || "—"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {shop.customer_count} customers · joined{" "}
                      {shop.created_at.slice(0, 10)} ·{" "}
                      {shop.subscription_expires_at
                        ? `expires ${shop.subscription_expires_at.slice(0, 10)}`
                        : shop.trial_ends_at
                          ? `trial ends ${shop.trial_ends_at.slice(0, 10)}`
                          : "no trial"}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Badge
                      variant={
                        shop.status === "active"
                          ? "secondary"
                          : shop.status === "banned"
                            ? "destructive"
                            : "default"
                      }
                    >
                      {shop.status}
                    </Badge>
                    {shop.plan_name ? <Badge>{shop.plan_name}</Badge> : null}
                    {expired && shop.status === "active" ? (
                      <Badge className="bg-destructive/15 text-destructive">expired</Badge>
                    ) : null}
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-lg border border-border p-3">
                    <p className="mb-2 text-sm font-medium">Extend membership</p>
                    <AdminForm action={updateShopStatusAction} submitLabel="Extend">
                      <input type="hidden" name="shop_id" value={shop.id} />
                      <input type="hidden" name="action" value="extend" />
                      <div className="flex items-end gap-2">
                        <div className="flex-1">
                          <Label className="text-xs" htmlFor={`days-${shop.id}`}>
                            Days
                          </Label>
                          <Input
                            id={`days-${shop.id}`}
                            name="days"
                            type="number"
                            defaultValue={30}
                            min={1}
                          />
                        </div>
                      </div>
                    </AdminForm>
                  </div>

                  <div className="rounded-lg border border-border p-3">
                    <p className="mb-2 text-sm font-medium">Moderation</p>
                    {shop.status !== "active" ? (
                      <AdminForm action={updateShopStatusAction} submitLabel="Reactivate">
                        <input type="hidden" name="shop_id" value={shop.id} />
                        <input type="hidden" name="action" value="reactivate" />
                        <p className="text-xs text-muted-foreground">
                          Reactivating keeps every record. The shop&apos;s data is unchanged.
                        </p>
                      </AdminForm>
                    ) : (
                      <AdminForm action={updateShopStatusAction} submitLabel="Suspend">
                        <input type="hidden" name="shop_id" value={shop.id} />
                        <input type="hidden" name="action" value="suspend" />
                        <Label className="text-xs" htmlFor={`reason-${shop.id}`}>
                          Reason (shown to the shop and emailed)
                        </Label>
                        <Input id={`reason-${shop.id}`} name="reason" required />
                        <p className="mt-2 text-xs text-muted-foreground">
                          A suspended shop cannot sign in and any saved login stops working.
                        </p>
                      </AdminForm>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
        {shops.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center text-sm text-muted-foreground">
              No shop found.
            </CardContent>
          </Card>
        ) : null}
      </div>
    </div>
  );
}
