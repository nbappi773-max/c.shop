import { redirect } from "next/navigation";
import { all } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AdminForm } from "../admin-form";
import { updatePaymentMethodAction } from "@/app/actions/admin";

export const metadata = { title: "Payment methods — Admin" };

export default async function PaymentMethodsPage() {
  const user = await getCurrentUser();
  if (!user || user.roleKey !== "super_admin") redirect("/login");

  const methods = all<{
    id: number;
    key: string;
    name_en: string;
    name_bn: string;
    receiving_number: string | null;
    instructions_en: string | null;
    instructions_bn: string | null;
    enabled: number;
  }>("SELECT * FROM payment_methods ORDER BY display_order");

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div>
        <h1 className="text-xl font-bold">Payment methods</h1>
        <p className="text-sm text-muted-foreground">
          bKash, Nagad, Upay and Rocket. Switching a method off removes it from the shop
          payment screen at once; payments already submitted stay in the queue.
        </p>
      </div>

      {methods.map((method) => (
        <Card key={method.id}>
          <CardHeader>
            <CardTitle className="text-base">
              {method.name_en} · {method.name_bn}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <AdminForm action={updatePaymentMethodAction}>
              <input type="hidden" name="id" value={method.id} />
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label className="text-xs" htmlFor={`num-${method.id}`}>
                    Receiving number
                  </Label>
                  <Input
                    id={`num-${method.id}`}
                    name="receiving_number"
                    defaultValue={method.receiving_number ?? ""}
                  />
                </div>
                <div className="flex items-end">
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      name="enabled"
                      defaultChecked={method.enabled === 1}
                      className="size-4 accent-[var(--secondary)]"
                    />
                    enabled
                  </label>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs" htmlFor={`ien-${method.id}`}>
                    Instructions (English)
                  </Label>
                  <Input
                    id={`ien-${method.id}`}
                    name="instructions_en"
                    defaultValue={method.instructions_en ?? ""}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs" htmlFor={`ibn-${method.id}`}>
                    Instructions (Bangla)
                  </Label>
                  <Input
                    id={`ibn-${method.id}`}
                    name="instructions_bn"
                    defaultValue={method.instructions_bn ?? ""}
                  />
                </div>
              </div>
            </AdminForm>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
