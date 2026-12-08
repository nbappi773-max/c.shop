import { redirect } from "next/navigation";
import { all, one } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { Icon } from "@/components/icons";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = { title: "Reports — C.shop" };

export default async function ReportsPage() {
  const user = await getCurrentUser();
  if (!user || !user.shopId) redirect("/login");
  if (!user.permissions.includes("reports.shop")) {
    return (
      <div className="rounded-lg border border-border p-6 text-sm text-muted-foreground">
        Your role cannot view shop money reports.
      </div>
    );
  }

  const daily = all<{ day: string; jobs: number; income: number; due: number }>(
    `SELECT date(created_at) AS day, COUNT(*) AS jobs, COALESCE(SUM(paid),0) AS income,
            COALESCE(SUM(due),0) AS due
     FROM jobs WHERE shop_id = ? AND status != 'cancelled'
     GROUP BY day ORDER BY day DESC LIMIT 30`,
    user.shopId,
  );

  const monthly = all<{ month: string; jobs: number; income: number; due: number }>(
    `SELECT strftime('%Y-%m', created_at) AS month, COUNT(*) AS jobs, COALESCE(SUM(paid),0) AS income,
            COALESCE(SUM(due),0) AS due
     FROM jobs WHERE shop_id = ? AND status != 'cancelled'
     GROUP BY month ORDER BY month DESC LIMIT 12`,
    user.shopId,
  );

  const topServices = all<{ name: string; count: number; total: number }>(
    `SELECT ji.name, SUM(ji.quantity) AS count, SUM(ji.quantity * ji.price) AS total
     FROM job_items ji JOIN jobs j ON j.id = ji.job_id
     WHERE j.shop_id = ? AND j.status != 'cancelled'
     GROUP BY ji.name ORDER BY count DESC LIMIT 10`,
    user.shopId,
  );

  const totals = one<{ income: number; due: number; jobs: number }>(
    `SELECT COALESCE(SUM(paid),0) AS income, COALESCE(SUM(due),0) AS due, COUNT(*) AS jobs
     FROM jobs WHERE shop_id = ? AND status != 'cancelled'`,
    user.shopId,
  );

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div>
        <h1 className="text-xl font-bold">Reports</h1>
        <p className="text-sm text-muted-foreground">
          Your shop&apos;s internal counter record.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "Total income", value: `৳${totals?.income ?? 0}`, icon: "banknote" },
          { label: "Outstanding dues", value: `৳${totals?.due ?? 0}`, icon: "hand-coins" },
          { label: "Jobs", value: String(totals?.jobs ?? 0), icon: "clipboard-list" },
        ].map((stat) => (
          <Card key={stat.label}>
            <CardContent className="flex items-center gap-3 p-4">
              <span className="rounded-lg bg-accent p-2 text-accent-foreground">
                <Icon name={stat.icon} size={18} />
              </span>
              <div>
                <p className="text-sm text-muted-foreground">{stat.label}</p>
                <p className="text-xl font-semibold">{stat.value}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Daily</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <table className="w-full text-sm">
            <thead className="border-b border-border text-left text-muted-foreground">
              <tr>
                <th className="px-4 py-2 font-medium">Date</th>
                <th className="px-4 py-2 font-medium">Jobs</th>
                <th className="px-4 py-2 font-medium">Income</th>
                <th className="px-4 py-2 font-medium">Due</th>
              </tr>
            </thead>
            <tbody>
              {daily.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-6 text-center text-muted-foreground">
                    No jobs yet.
                  </td>
                </tr>
              ) : (
                daily.map((row) => (
                  <tr key={row.day} className="border-b border-border last:border-0">
                    <td className="px-4 py-2">{row.day}</td>
                    <td className="px-4 py-2">{row.jobs}</td>
                    <td className="px-4 py-2">৳{row.income}</td>
                    <td className="px-4 py-2">৳{row.due}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Monthly</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <table className="w-full text-sm">
            <thead className="border-b border-border text-left text-muted-foreground">
              <tr>
                <th className="px-4 py-2 font-medium">Month</th>
                <th className="px-4 py-2 font-medium">Jobs</th>
                <th className="px-4 py-2 font-medium">Income</th>
                <th className="px-4 py-2 font-medium">Due</th>
              </tr>
            </thead>
            <tbody>
              {monthly.map((row) => (
                <tr key={row.month} className="border-b border-border last:border-0">
                  <td className="px-4 py-2">{row.month}</td>
                  <td className="px-4 py-2">{row.jobs}</td>
                  <td className="px-4 py-2">৳{row.income}</td>
                  <td className="px-4 py-2">৳{row.due}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Top services</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <table className="w-full text-sm">
            <thead className="border-b border-border text-left text-muted-foreground">
              <tr>
                <th className="px-4 py-2 font-medium">Service</th>
                <th className="px-4 py-2 font-medium">Count</th>
                <th className="px-4 py-2 font-medium">Total</th>
              </tr>
            </thead>
            <tbody>
              {topServices.map((row) => (
                <tr key={row.name} className="border-b border-border last:border-0">
                  <td className="px-4 py-2">{row.name}</td>
                  <td className="px-4 py-2">{row.count}</td>
                  <td className="px-4 py-2">৳{row.total}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
