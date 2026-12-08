import { redirect } from "next/navigation";
import { all } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { ServiceManager } from "./service-manager";

export const metadata = { title: "Services & prices — C.shop" };

export default async function ServicesPage() {
  const user = await getCurrentUser();
  if (!user || !user.shopId) redirect("/login");

  const services = all<{
    id: number;
    name: string;
    unit_en: string;
    unit_bn: string;
    default_price: number;
    active: number;
  }>("SELECT * FROM services WHERE shop_id = ? ORDER BY active DESC, name", user.shopId);

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div>
        <h1 className="text-xl font-bold">Services & prices</h1>
        <p className="text-sm text-muted-foreground">
          These are your shop&apos;s own prices. Platform plan prices are separate.
        </p>
      </div>
      <ServiceManager services={services} />
    </div>
  );
}
