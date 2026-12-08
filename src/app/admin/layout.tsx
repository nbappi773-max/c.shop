import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { PanelNav } from "@/components/panel-nav";
import { Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { logoutAction } from "@/app/actions/auth";

const NAV = [
  { href: "/admin", label: "Dashboard", labelBn: "ড্যাশবোর্ড", icon: "layout-dashboard" },
  { href: "/admin/shops", label: "Shops", labelBn: "শপ", icon: "store" },
  { href: "/admin/plans", label: "Plans", labelBn: "প্ল্যান", icon: "badge-dollar-sign" },
  { href: "/admin/payments", label: "Payments", labelBn: "পেমেন্ট", icon: "credit-card" },
  {
    href: "/admin/payment-methods",
    label: "Payment Methods",
    labelBn: "পেমেন্ট মেথড",
    icon: "wallet",
  },
  { href: "/admin/tools", label: "Tools Registry", labelBn: "টুল রেজিস্ট্রি", icon: "wrench" },
  { href: "/admin/settings", label: "Settings", labelBn: "সেটিংস", icon: "settings" },
  { href: "/admin/roles", label: "Roles & Permissions", labelBn: "রোল ও পারমিশন", icon: "shield-check" },
  {
    href: "/admin/announcements",
    label: "Announcements",
    labelBn: "ঘোষণা",
    icon: "megaphone",
  },
  { href: "/admin/activity", label: "Activity Log", labelBn: "অ্যাক্টিভিটি লগ", icon: "scroll-text" },
  { href: "/admin/profile", label: "Profile / Settings", labelBn: "প্রোফাইল / সেটিংস", icon: "circle-user" },
];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.roleKey !== "super_admin") redirect("/shop");

  return (
    <div className="flex min-h-dvh flex-col bg-background lg:flex-row">
      <PanelNav items={NAV} lang="en" />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="hidden items-center justify-between gap-3 border-b border-border px-6 py-3 lg:flex">
          <div className="flex items-center gap-2 font-semibold">
            <Icon name="shield-check" size={18} className="text-secondary" />
            Super Admin Panel
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" asChild>
              <Link href="/admin/profile">{user.name}</Link>
            </Button>
            <form action={logoutAction}>
              <Button variant="ghost" size="sm" type="submit">
                <Icon name="log-out" size={16} className="mr-2" />
                Log out
              </Button>
            </form>
          </div>
        </header>
        <main className="flex-1 px-4 py-5 lg:px-6">{children}</main>
      </div>
    </div>
  );
}
