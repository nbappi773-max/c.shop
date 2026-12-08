import Link from "next/link";
import { redirect } from "next/navigation";
import { all, one } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { CustomerForm } from "./customer-form";

export const metadata = { title: "Customers — C.shop" };

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user || !user.shopId) redirect("/login");
  const { q } = await searchParams;
  const query = (q ?? "").trim();

  const like = `%${query}%`;
  const customers = all<{
    id: number;
    name: string;
    mobile: string | null;
    address: string | null;
    last_visit_at: string | null;
    job_count: number;
    last_job: string | null;
    due: number;
  }>(
    `SELECT c.id, c.name, c.mobile, c.address, c.last_visit_at,
       (SELECT COUNT(*) FROM jobs j WHERE j.customer_id = c.id) AS job_count,
       (SELECT j.job_number FROM jobs j WHERE j.customer_id = c.id ORDER BY j.id DESC LIMIT 1) AS last_job,
       (SELECT COALESCE(SUM(j.due),0) FROM jobs j WHERE j.customer_id = c.id AND j.status != 'cancelled') AS due
     FROM customers c
     WHERE c.shop_id = ? AND (? = '' OR c.name LIKE ? OR IFNULL(c.mobile,'') LIKE ?)
     ORDER BY c.last_visit_at DESC, c.id DESC
     LIMIT 100`,
    user.shopId,
    query,
    like,
    like,
  );

  const totalCustomers = one<{ n: number }>(
    "SELECT COUNT(*) AS n FROM customers WHERE shop_id = ?",
    user.shopId,
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">Customers</h1>
          <p className="text-sm text-muted-foreground">
            {totalCustomers?.n ?? 0} customers · search by name or mobile number
          </p>
        </div>
        <CustomerForm />
      </div>

      <form className="flex gap-2">
        <Input
          name="q"
          defaultValue={query}
          placeholder="Search name or mobile…"
          className="max-w-md"
        />
        <Button type="submit" variant="secondary">
          <Icon name="search" size={16} className="mr-2" />
          Search
        </Button>
      </form>

      {customers.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 p-10 text-center">
            <Icon name="user-round-search" size={32} className="text-muted-foreground" />
            <p className="font-medium">No customer found</p>
            <p className="text-sm text-muted-foreground">
              {query
                ? "Try a different name or mobile number."
                : "Add your first customer to start creating jobs."}
            </p>
          </CardContent>
        </Card>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {customers.map((customer) => (
            <li key={customer.id}>
              <Link href={`/shop/customers/${customer.id}`}>
                <Card className="transition-colors hover:border-secondary/50">
                  <CardContent className="flex items-start justify-between gap-3 p-4">
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 font-medium">
                        <Icon name="user" size={16} className="text-secondary" />
                        {customer.name}
                      </p>
                      <p className="truncate text-sm text-muted-foreground">
                        {customer.mobile || "No mobile"}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {customer.job_count} job(s)
                        {customer.last_job ? ` · last ${customer.last_job}` : ""}
                        {customer.last_visit_at
                          ? ` · ${customer.last_visit_at.slice(0, 10)}`
                          : ""}
                      </p>
                    </div>
                    {customer.due > 0 ? (
                      <Badge className="bg-destructive/15 text-destructive">
                        ৳{customer.due} due
                      </Badge>
                    ) : null}
                  </CardContent>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
