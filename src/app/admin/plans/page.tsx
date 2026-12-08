import { redirect } from "next/navigation";
import { all } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AdminForm } from "../admin-form";
import { updatePlanAction } from "@/app/actions/admin";

export const metadata = { title: "Plans — Admin" };

export default async function AdminPlansPage() {
  const user = await getCurrentUser();
  if (!user || user.roleKey !== "super_admin") redirect("/login");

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
    max_jobs_per_month: number;
    max_customers: number;
    active: number;
  }>("SELECT * FROM plans ORDER BY display_order");

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold">Plans</h1>
        <p className="text-sm text-muted-foreground">
          Prices, limits and feature switches. A change applies to new purchases
          immediately; shops already on a plan keep their terms until renewal.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {plans.map((plan) => (
          <Card key={plan.id}>
            <CardHeader>
              <CardTitle className="text-base">
                {plan.name_en} <span className="text-sm font-normal text-muted-foreground">{plan.name_bn}</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <AdminForm action={updatePlanAction}>
                <input type="hidden" name="id" value={plan.id} />
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs" htmlFor={`p6-${plan.id}`}>
                      Price 6 months
                    </Label>
                    <Input
                      id={`p6-${plan.id}`}
                      name="price_6m"
                      type="number"
                      min={0}
                      defaultValue={plan.price_6m}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs" htmlFor={`p12-${plan.id}`}>
                      Price 1 year
                    </Label>
                    <Input
                      id={`p12-${plan.id}`}
                      name="price_12m"
                      type="number"
                      min={0}
                      defaultValue={plan.price_12m}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs" htmlFor={`disc-${plan.id}`}>
                      1-year discount %
                    </Label>
                    <Input
                      id={`disc-${plan.id}`}
                      name="discount_percent"
                      type="number"
                      min={0}
                      max={100}
                      defaultValue={plan.discount_percent}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs" htmlFor={`staff-${plan.id}`}>
                      Max staff
                    </Label>
                    <Input
                      id={`staff-${plan.id}`}
                      name="max_staff"
                      type="number"
                      min={0}
                      defaultValue={plan.max_staff}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs" htmlFor={`storage-${plan.id}`}>
                      Storage MB
                    </Label>
                    <Input
                      id={`storage-${plan.id}`}
                      name="max_storage_mb"
                      type="number"
                      min={0}
                      defaultValue={plan.max_storage_mb}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs" htmlFor={`jobs-${plan.id}`}>
                      Jobs / month (0 = unlimited)
                    </Label>
                    <Input
                      id={`jobs-${plan.id}`}
                      name="max_jobs_per_month"
                      type="number"
                      min={0}
                      defaultValue={plan.max_jobs_per_month}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs" htmlFor={`cust-${plan.id}`}>
                      Max customers (0 = unlimited)
                    </Label>
                    <Input
                      id={`cust-${plan.id}`}
                      name="max_customers"
                      type="number"
                      min={0}
                      defaultValue={plan.max_customers}
                    />
                  </div>
                  <div className="flex items-end">
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        name="active"
                        defaultChecked={plan.active === 1}
                        className="size-4 accent-[var(--secondary)]"
                      />
                      active
                    </label>
                  </div>
                </div>
              </AdminForm>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
