import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { all, one } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";

export const metadata = { title: "Customer workspace — C.shop" };

export default async function CustomerWorkspacePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user || !user.shopId) redirect("/login");
  const { id } = await params;
  const customerId = Number(id);

  const customer = one<{
    id: number;
    name: string;
    mobile: string | null;
    address: string | null;
    note: string | null;
    last_visit_at: string | null;
    created_at: string;
  }>("SELECT * FROM customers WHERE id = ? AND shop_id = ?", customerId, user.shopId);

  if (!customer) notFound();

  const jobs = all<{
    id: number;
    job_number: string;
    status: string;
    total: number;
    paid: number;
    due: number;
    created_at: string;
    delivered_at: string | null;
  }>(
    "SELECT * FROM jobs WHERE customer_id = ? AND shop_id = ? ORDER BY id DESC",
    customerId,
    user.shopId,
  );

  const outputs = all<{
    id: number;
    title: string;
    tool_key: string;
    created_at: string;
    file_id: number | null;
    original_name: string | null;
    stored_path: string | null;
    size_bytes: number | null;
    kind: string;
  }>(
    `SELECT w.id, w.title, w.tool_key, w.created_at, w.output_file_id AS file_id,
            f.original_name, f.stored_path, f.size_bytes, f.kind
     FROM work_outputs w
     LEFT JOIN files f ON f.id = w.output_file_id
     WHERE w.customer_id = ? AND w.shop_id = ?
     ORDER BY w.id DESC`,
    customerId,
    user.shopId,
  );

  const files = all<{
    id: number;
    original_name: string;
    kind: string;
    tool_key: string | null;
    size_bytes: number;
    created_at: string;
  }>(
    "SELECT id, original_name, kind, tool_key, size_bytes, created_at FROM files WHERE customer_id = ? AND shop_id = ? ORDER BY id DESC",
    customerId,
    user.shopId,
  );

  const due = jobs.reduce((sum, job) => sum + (job.status === "cancelled" ? 0 : job.due), 0);

  const grouped = new Map<string, typeof outputs>();
  for (const output of outputs) {
    const list = grouped.get(output.tool_key) ?? [];
    list.push(output);
    grouped.set(output.tool_key, list);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            href="/shop/customers"
            className="mb-1 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          >
            <Icon name="arrow-left" size={14} />
            Customers
          </Link>
          <h1 className="text-xl font-bold">{customer.name}</h1>
          <p className="text-sm text-muted-foreground">
            {customer.mobile || "No mobile"}
            {customer.address ? ` · ${customer.address}` : ""}
          </p>
          {customer.note ? (
            <p className="mt-1 text-sm text-muted-foreground">Note: {customer.note}</p>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <Link href={`/shop/jobs/new?customer=${customer.id}`}>
              <Icon name="plus" size={16} className="mr-2" />
              New job
            </Link>
          </Button>
          {due > 0 ? (
            <Badge className="h-fit bg-destructive/15 px-3 py-1.5 text-destructive">
              ৳{due} due
            </Badge>
          ) : (
            <Badge className="h-fit bg-secondary/15 px-3 py-1.5 text-secondary">
              No dues
            </Badge>
          )}
        </div>
      </div>

      <Tabs defaultValue="work">
        <TabsList className="flex-wrap">
          <TabsTrigger value="work">Saved work</TabsTrigger>
          <TabsTrigger value="jobs">Jobs ({jobs.length})</TabsTrigger>
          <TabsTrigger value="files">Files ({files.length})</TabsTrigger>
          <TabsTrigger value="details">Details</TabsTrigger>
        </TabsList>

        <TabsContent value="work" className="space-y-4">
          {outputs.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center gap-2 p-10 text-center">
                <Icon name="folder-open" size={32} className="text-muted-foreground" />
                <p className="font-medium">No saved work yet</p>
                <p className="text-sm text-muted-foreground">
                  Outputs produced by the studio tools for this customer appear here, so
                  nothing has to be collected again next visit.
                </p>
              </CardContent>
            </Card>
          ) : (
            [...grouped.entries()].map(([toolKey, list]) => (
              <Card key={toolKey}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base capitalize">
                    <Icon name="sparkles" size={16} className="text-secondary" />
                    {toolKey.replace(/_/g, " ")}
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <ul className="divide-y divide-border">
                    {list.map((output) => (
                      <li
                        key={output.id}
                        className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium">{output.title}</p>
                          <p className="text-xs text-muted-foreground">
                            {output.created_at.slice(0, 16).replace("T", " ")}
                            {output.size_bytes
                              ? ` · ${Math.round(output.size_bytes / 1024)} KB`
                              : ""}
                          </p>
                        </div>
                        {output.file_id ? (
                          <Button variant="outline" size="sm" asChild>
                            <Link href={`/api/files/${output.file_id}`}>
                              <Icon name="download" size={14} className="mr-1" />
                              Download
                            </Link>
                          </Button>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="jobs">
          <Card>
            <CardContent className="p-0">
              {jobs.length === 0 ? (
                <p className="p-8 text-center text-sm text-muted-foreground">
                  No jobs for this customer yet.
                </p>
              ) : (
                <ul className="divide-y divide-border">
                  {jobs.map((job) => (
                    <li key={job.id}>
                      <Link
                        href={`/shop/jobs/${job.id}`}
                        className="flex items-center justify-between gap-3 px-4 py-3 text-sm hover:bg-muted/60"
                      >
                        <div>
                          <p className="font-medium">{job.job_number}</p>
                          <p className="text-muted-foreground">
                            {job.created_at.slice(0, 10)} · ৳{job.total}
                            {job.due > 0 ? ` · ৳${job.due} due` : ""}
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
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="files">
          <Card>
            <CardContent className="p-0">
              {files.length === 0 ? (
                <p className="p-8 text-center text-sm text-muted-foreground">
                  No files uploaded for this customer.
                </p>
              ) : (
                <ul className="divide-y divide-border">
                  {files.map((file) => (
                    <li
                      key={file.id}
                      className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium">{file.original_name}</p>
                        <p className="text-xs text-muted-foreground">
                          {file.kind}
                          {file.tool_key ? ` · ${file.tool_key}` : ""} ·{" "}
                          {Math.round(file.size_bytes / 1024)} KB
                        </p>
                      </div>
                      <Button variant="outline" size="sm" asChild>
                        <Link href={`/api/files/${file.id}`}>
                          <Icon name="download" size={14} className="mr-1" />
                          Download
                        </Link>
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="details">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Customer details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p>
                <span className="text-muted-foreground">Name: </span>
                {customer.name}
              </p>
              <p>
                <span className="text-muted-foreground">Mobile: </span>
                {customer.mobile || "—"}
              </p>
              <p>
                <span className="text-muted-foreground">Address: </span>
                {customer.address || "—"}
              </p>
              <p>
                <span className="text-muted-foreground">Note: </span>
                {customer.note || "—"}
              </p>
              <Separator />
              <p>
                <span className="text-muted-foreground">Added: </span>
                {customer.created_at.slice(0, 10)}
              </p>
              <p>
                <span className="text-muted-foreground">Last visit: </span>
                {customer.last_visit_at?.slice(0, 10) ?? "—"}
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
