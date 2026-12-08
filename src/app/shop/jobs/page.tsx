import Link from "next/link";
import { redirect } from "next/navigation";
import { all, one } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { JobStatusPicker } from "./job-status-picker";

export const metadata = { title: "Job queue — C.shop" };

const FILTERS = [
  { value: "", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "in_progress", label: "In progress" },
  { value: "ready", label: "Ready" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
];

export default async function JobsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user || !user.shopId) redirect("/login");
  const { status = "", q = "" } = await searchParams;
  const like = `%${q}%`;

  const jobs = all<{
    id: number;
    job_number: string;
    status: string;
    total: number;
    paid: number;
    due: number;
    created_at: string;
    customer_name: string | null;
    customer_mobile: string | null;
  }>(
    `SELECT j.id, j.job_number, j.status, j.total, j.paid, j.due, j.created_at,
            c.name AS customer_name, c.mobile AS customer_mobile
     FROM jobs j LEFT JOIN customers c ON c.id = j.customer_id
     WHERE j.shop_id = ?
       AND (? = '' OR j.status = ?)
       AND (? = '' OR j.job_number LIKE ? OR IFNULL(c.name,'') LIKE ? OR IFNULL(c.mobile,'') LIKE ?)
     ORDER BY
       CASE j.status WHEN 'ready' THEN 0 WHEN 'in_progress' THEN 1 WHEN 'pending' THEN 2 ELSE 3 END,
       j.id DESC
     LIMIT 100`,
    user.shopId,
    status,
    status,
    q,
    like,
    like,
    like,
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">Job queue</h1>
          <p className="text-sm text-muted-foreground">{jobs.length} job(s)</p>
        </div>
        <Button asChild>
          <Link href="/shop/jobs/new">
            <Icon name="plus" size={16} className="mr-2" />
            New job
          </Link>
        </Button>
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((filter) => (
          <Link
            key={filter.value || "all"}
            href={filter.value ? `/shop/jobs?status=${filter.value}` : "/shop/jobs"}
            className={`rounded-full border px-3 py-1.5 text-sm transition-colors ${
              status === filter.value
                ? "border-secondary bg-accent text-accent-foreground"
                : "border-border text-muted-foreground hover:bg-muted"
            }`}
          >
            {filter.label}
          </Link>
        ))}
      </div>

      <form className="flex gap-2">
        <Input name="q" defaultValue={q} placeholder="Job number, customer, mobile…" />
        <Button type="submit" variant="secondary">
          <Icon name="search" size={16} className="mr-2" />
          Search
        </Button>
      </form>

      {jobs.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 p-10 text-center">
            <Icon name="clipboard-list" size={32} className="text-muted-foreground" />
            <p className="font-medium">No job here</p>
            <p className="text-sm text-muted-foreground">
              Change the filter, or create a new job.
            </p>
          </CardContent>
        </Card>
      ) : (
        <ul className="space-y-3">
          {jobs.map((job) => (
            <li key={job.id}>
              <Card>
                <CardContent className="space-y-3 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <Link
                        href={`/shop/jobs/${job.id}`}
                        className="text-base font-semibold hover:underline"
                      >
                        {job.job_number}
                      </Link>
                      <p className="text-sm text-muted-foreground">
                        {job.customer_name ?? "Walk-in customer"}
                        {job.customer_mobile ? ` · ${job.customer_mobile}` : ""}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {job.created_at.slice(0, 16).replace("T", " ")}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-semibold">৳{job.total}</p>
                      <p className="text-xs text-muted-foreground">
                        paid ৳{job.paid}
                        {job.due > 0 ? ` · due ৳${job.due}` : ""}
                      </p>
                      <Badge
                        className="mt-1"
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
                    </div>
                  </div>
                  <JobStatusPicker jobId={job.id} current={job.status} compact />
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
