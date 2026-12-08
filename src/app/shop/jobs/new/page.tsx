import Link from "next/link";
import { redirect } from "next/navigation";
import { all } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { Icon } from "@/components/icons";
import { NewJobForm } from "./job-form";

export const metadata = { title: "New job — C.shop" };

export default async function NewJobPage({
  searchParams,
}: {
  searchParams: Promise<{ customer?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user || !user.shopId) redirect("/login");
  const { customer } = await searchParams;

  const services = all<{
    id: number;
    name: string;
    unit_en: string;
    default_price: number;
  }>(
    "SELECT id, name, unit_en, default_price FROM services WHERE shop_id = ? AND active = 1 ORDER BY name",
    user.shopId,
  );

  const customers = all<{ id: number; name: string; mobile: string | null }>(
    "SELECT id, name, mobile FROM customers WHERE shop_id = ? ORDER BY name LIMIT 200",
    user.shopId,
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
      <h1 className="text-xl font-bold">New job</h1>
      <NewJobForm
        services={services}
        customers={customers}
        initialCustomerId={customer ? Number(customer) : undefined}
      />
    </div>
  );
}
