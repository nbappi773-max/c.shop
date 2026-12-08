import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { all, one } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { JobStatusPicker } from "../job-status-picker";

export const metadata = { title: "Job — C.shop" };

export default async function JobDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user || !user.shopId) redirect("/login");
  const { id } = await params;
  const jobId = Number(id);

  const job = one<{
    id: number;
    job_number: string;
    status: string;
    total: number;
    paid: number;
    due: number;
    delivery_note: string | null;
    created_at: string;
    delivered_at: string | null;
    customer_id: number | null;
    customer_name: string | null;
    customer_mobile: string | null;
    shop_name: string;
  }>(
    `SELECT j.*, c.name AS customer_name, c.mobile AS customer_mobile, s.name AS shop_name
     FROM jobs j LEFT JOIN customers c ON c.id = j.customer_id JOIN shops s ON s.id = j.shop_id
     WHERE j.id = ? AND j.shop_id = ?`,
    jobId,
    user.shopId,
  );

  if (!job) notFound();

  const items = all<{
    id: number;
    name: string;
    unit: string;
    quantity: number;
    price: number;
  }>("SELECT * FROM job_items WHERE job_id = ?", jobId);

  const outputs = all<{
    id: number;
    title: string;
    tool_key: string;
    created_at: string;
    file_id: number | null;
  }>(
    `SELECT w.id, w.title, w.tool_key, w.created_at, w.output_file_id AS file_id
     FROM work_outputs w WHERE w.job_id = ? ORDER BY w.id DESC`,
    jobId,
  );

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Link
        href="/shop/jobs"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <Icon name="arrow-left" size={14} />
        Job queue
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">{job.job_number}</h1>
          <p className="text-sm text-muted-foreground">
            {job.customer_name ? (
              <Link href={`/shop/customers/${job.customer_id}`} className="hover:underline">
                {job.customer_name}
                {job.customer_mobile ? ` · ${job.customer_mobile}` : ""}
              </Link>
            ) : (
              "Walk-in customer"
            )}
          </p>
          <p className="text-xs text-muted-foreground">
            Created {job.created_at.slice(0, 16).replace("T", " ")}
            {job.delivered_at
              ? ` · delivered ${job.delivered_at.slice(0, 16).replace("T", " ")}`
              : ""}
          </p>
        </div>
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
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Status</CardTitle>
        </CardHeader>
        <CardContent>
          <JobStatusPicker jobId={job.id} current={job.status} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Items</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {items.map((item) => (
            <div key={item.id} className="flex items-center justify-between text-sm">
              <span>
                {item.name} × {item.quantity}
              </span>
              <span className="font-medium">৳{item.quantity * item.price}</span>
            </div>
          ))}
          <Separator />
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Total</span>
            <span className="font-semibold">৳{job.total}</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Paid</span>
            <span>৳{job.paid}</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Due</span>
            <span className={job.due > 0 ? "font-semibold text-destructive" : ""}>
              ৳{job.due}
            </span>
          </div>
          {job.delivery_note ? (
            <>
              <Separator />
              <p className="text-sm text-muted-foreground">
                Note: {job.delivery_note}
              </p>
            </>
          ) : null}
        </CardContent>
      </Card>

      {outputs.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Saved outputs</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {outputs.map((output) => (
              <div key={output.id} className="flex items-center justify-between text-sm">
                <span className="capitalize">{output.title}</span>
                {output.file_id ? (
                  <Button variant="outline" size="sm" asChild>
                    <Link href={`/api/files/${output.file_id}`}>Download</Link>
                  </Button>
                ) : null}
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
