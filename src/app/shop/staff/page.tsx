import { redirect } from "next/navigation";
import { all } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { StaffManager } from "./staff-manager";

export const metadata = { title: "Staff — C.shop" };

export default async function StaffPage() {
  const user = await getCurrentUser();
  if (!user || !user.shopId) redirect("/login");
  if (!user.permissions.includes("shop.settings") && user.roleKey !== "shop_owner") {
    redirect("/shop");
  }

  const staff = all<{
    id: number;
    name: string;
    mobile: string | null;
    email: string;
    status: string;
  }>(
    "SELECT id, name, mobile, email, status FROM users WHERE shop_id = ? ORDER BY id",
    user.shopId,
  );

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <h1 className="text-xl font-bold">Staff accounts</h1>
        <p className="text-sm text-muted-foreground">
          Staff can create jobs, use studio tools and update job status. They cannot see
          shop money settings or manage the subscription.
        </p>
      </div>
      <StaffManager staff={staff} />
    </div>
  );
}
