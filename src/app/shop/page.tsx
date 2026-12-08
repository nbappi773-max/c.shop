import Link from "next/link";
import { redirect } from "next/navigation";
import { all, one } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { getShopState, allFeatureUsage, featureLimit } from "@/lib/billing";
import { Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

export default async function ShopDashboard() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const state = getShopState(user);
  if (!state) redirect("/login");

  const today = new Date().toISOString().slice(0, 10);
  const month = today.slice(0, 7);

  const todayJobs = one<{ n: number; income: number }>(
    "SELECT COUNT(*) AS n, COALESCE(SUM(paid),0) AS income FROM jobs WHERE shop_id = ? AND date(created_at) = ?",
    state.shopId,
    today,
  );
  const pendingJobs = one<{ n: number }>(
    "SELECT COUNT(*) AS n FROM jobs WHERE shop_id = ? AND status IN ('pending','in_progress')",
    state.shopId,
  );
  const readyJobs = one<{ n: number }>(
    "SELECT COUNT(*) AS n FROM jobs WHERE shop_id = ? AND status = 'ready'",
    state.shopId,
  );
  const monthJobs = one<{ n: number }>(
    "SELECT COUNT(*) AS n FROM jobs WHERE shop_id = ? AND strftime('%Y-%m', created_at) = ?",
    state.shopId,
    month,
  );
  const customerCount = one<{ n: number }>(
    "SELECT COUNT(*) AS n FROM customers WHERE shop_id = ?",
    state.shopId,
  );
  const outstanding = one<{ n: number }>(
    "SELECT COALESCE(SUM(due),0) AS n FROM jobs WHERE shop_id = ? AND status != 'cancelled'",
    state.shopId,
  );

  const usage = allFeatureUsage(state.shopId);
  const limit = featureLimit();

  const recentJobs = all<{
    id: number;
    job_number: string;
    status: string;
    total: number;
    due: number;
    created_at: string;
    customer_name: string | null;
  }>(
    `SELECT j.id, j.job_number, j.status, j.total, j.due, j.created_at, c.name AS customer_name
     FROM jobs j LEFT JOIN customers c ON c.id = j.customer_id
     WHERE j.shop_id = ? ORDER BY j.id DESC LIMIT 8`,
    state.shopId,
  );

  const storagePercent = state.storageLimit
    ? Math.min(100, Math.round((state.storageUsed / state.storageLimit) * 100))
    : 0;

  const stats = [
    {
      label: "Today's jobs",
      labelBn: "আজকের জব",
      value: String(todayJobs?.n ?? 0),
      icon: "clipboard-list",
      href: "/shop/jobs",
    },
    {
      label: "Pending jobs",
      labelBn: "অপেক্ষমাণ জব",
      value: String(pendingJobs?.n ?? 0),
      icon: "clock",
      href: "/shop/jobs?status=pending",
    },
    {
      label: "Ready for delivery",
      labelBn: "ডেলিভারির জন্য প্রস্তুত",
      value: String(readyJobs?.n ?? 0),
      icon: "package-check",
      href: "/shop/jobs?status=ready",
    },
    {
      label: "Today's income",
      labelBn: "আজকের আয়",
      value: `৳${todayJobs?.income ?? 0}`,
      icon: "banknote",
      href: "/shop/reports",
    },
    {
      label: "Outstanding dues",
      labelBn: "বকেয়া",
      value: `৳${outstanding?.n ?? 0}`,
      icon: "hand-coins",
      href: "/shop/reports",
    },
    {
      label: "Customers",
      labelBn: "কাস্টমার",
      value: String(customerCount?.n ?? 0),
      icon: "users",
      href: "/shop/customers",
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold md:text-2xl">{state.shopName}</h1>
          <p className="text-sm text-muted-foreground">
            {state.onTrial
              ? `Free trial — ${state.daysRemaining} days remaining`
              : state.plan
                ? `${state.plan.name_en} plan — ${state.daysRemaining} days remaining`
                : "No active plan"}
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild>
            <Link href="/shop/jobs/new">
              <Icon name="plus" size={16} className="mr-2" />
              New job
            </Link>
          </Button>
          <Button variant="secondary" asChild>
            <Link href="/shop/customers">
              <Icon name="user-plus" size={16} className="mr-2" />
              New customer
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {stats.map((stat) => (
          <Link key={stat.label} href={stat.href}>
            <Card className="transition-colors hover:border-secondary/50">
              <CardContent className="flex items-center gap-4 p-4">
                <span className="rounded-lg bg-accent p-2.5 text-accent-foreground">
                  <Icon name={stat.icon} size={20} />
                </span>
                <div>
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                  <p className="text-2xl font-semibold">{stat.value}</p>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Icon name="gauge" size={18} className="text-secondary" />
              Trial feature usage
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {state.onTrial ? (
              <>
                <p className="text-sm text-muted-foreground">
                  Each feature can be used {limit} times during the trial. A completed
                  bulk batch counts as one use.
                </p>
                {usage.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No feature used yet. Open a studio tool to start.
                  </p>
                ) : (
                  usage.map((row) => (
                    <div key={row.feature_key} className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span className="capitalize">{row.feature_key.replace(/_/g, " ")}</span>
                        <span className="text-muted-foreground">
                          {row.uses} / {limit} used
                        </span>
                      </div>
                      <Progress value={(row.uses / limit) * 100} />
                    </div>
                  ))
                )}
              </>
            ) : (
              <p className="text-sm text-muted-foreground">
                Per-feature trial caps are removed on a paid plan.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Icon name="hard-drive" size={18} className="text-secondary" />
              Storage
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Progress value={storagePercent} />
            <p className="text-sm text-muted-foreground">
              {Math.round(state.storageUsed / 1024 / 1024)} MB used of{" "}
              {Math.round(state.storageLimit / 1024 / 1024)} MB
            </p>
            {storagePercent >= 90 ? (
              <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                Storage is nearly full. Upgrade the plan to keep uploading.
              </p>
            ) : null}
            <p className="text-sm text-muted-foreground">
              Jobs this month: {monthJobs?.n ?? 0}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between text-base">
            <span className="flex items-center gap-2">
              <Icon name="clipboard-list" size={18} className="text-secondary" />
              Recent jobs
            </span>
            <Link href="/shop/jobs" className="text-sm text-secondary hover:underline">
              View all
            </Link>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {recentJobs.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">
              No jobs yet. Create the first job for a customer.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {recentJobs.map((job) => (
                <li key={job.id}>
                  <Link
                    href={`/shop/jobs/${job.id}`}
                    className="flex items-center justify-between gap-3 px-4 py-3 text-sm hover:bg-muted/60"
                  >
                    <div>
                      <p className="font-medium">{job.job_number}</p>
                      <p className="text-muted-foreground">
                        {job.customer_name ?? "Walk-in customer"}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge
                        variant={
                          job.status === "delivered"
                            ? "secondary"
                            : job.status === "cancelled"
                              ? "destructive"
                              : "default"
                        }
                      >
                        {job.status.replace("_", " ")}
                      </Badge>
                      <span className="font-medium">৳{job.total}</span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
