import { redirect } from "next/navigation";
import { one } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { ShopSettingsForm } from "./shop-settings-form";

export const metadata = { title: "Shop settings — C.shop" };

export default async function ShopSettingsPage() {
  const user = await getCurrentUser();
  if (!user || !user.shopId) redirect("/login");
  if (!user.permissions.includes("shop.settings")) redirect("/shop");

  const shop = one<{
    name: string;
    address: string | null;
    mobile: string | null;
    email: string | null;
  }>("SELECT name, address, mobile, email FROM shops WHERE id = ?", user.shopId);

  if (!shop) redirect("/shop");

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <h1 className="text-xl font-bold">Shop settings</h1>
        <p className="text-sm text-muted-foreground">
          Your shop name and contact details. Your own profile and theme live in Profile /
          Settings.
        </p>
      </div>
      <ShopSettingsForm shop={shop} />
    </div>
  );
}
