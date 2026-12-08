import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { getShopState } from "@/lib/billing";
import { PanelNav } from "@/components/panel-nav";
import { Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { logoutAction } from "@/app/actions/auth";
import { LanguageSwitcher } from "@/components/language-switcher";

const NAV = [
  { href: "/shop", label: "Dashboard", labelBn: "ড্যাশবোর্ড", icon: "layout-dashboard" },
  { href: "/shop/customers", label: "Customers", labelBn: "কাস্টমার", icon: "users" },
  { href: "/shop/jobs", label: "Jobs", labelBn: "জব", icon: "clipboard-list" },
  { href: "/shop/services", label: "Services & Prices", labelBn: "সার্ভিস ও মূল্য", icon: "receipt" },
  { href: "/shop/tools", label: "Studio Tools", labelBn: "স্টুডিও টুল", icon: "wrench" },
  { href: "/shop/templates", label: "Templates", labelBn: "টেমপ্লেট", icon: "layout-template" },
  { href: "/shop/files", label: "Files", labelBn: "ফাইল", icon: "folder-open" },
  { href: "/shop/reports", label: "Reports", labelBn: "রিপোর্ট", icon: "chart-line" },
  { href: "/shop/staff", label: "Staff", labelBn: "স্টাফ", icon: "user-cog" },
  { href: "/shop/subscription", label: "Subscription", labelBn: "সাবস্ক্রিপশন", icon: "credit-card" },
  { href: "/shop/settings", label: "Shop Settings", labelBn: "শপ সেটিংস", icon: "settings" },
  { href: "/shop/profile", label: "Profile / Settings", labelBn: "প্রোফাইল / সেটিংস", icon: "circle-user" },
];

export default async function ShopLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.roleKey === "super_admin") redirect("/admin");

  const state = getShopState(user);
  const lang = user.language === "en" ? "en" : "bn";

  return (
    <div className="flex min-h-dvh flex-col bg-background lg:flex-row">
      <PanelNav items={NAV} lang={lang} />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="hidden items-center justify-between gap-3 border-b border-border px-6 py-3 lg:flex">
          <div className="flex items-center gap-3">
            <span className="font-semibold">{state?.shopName}</span>
            {state?.onTrial ? (
              <Badge className="bg-accent text-accent-foreground">
                Trial · {state.daysRemaining} days left
              </Badge>
            ) : state?.plan ? (
              <Badge className="bg-accent text-accent-foreground">
                {state.plan.name_en} · {state.daysRemaining} days left
              </Badge>
            ) : null}
            {state?.locked ? (
              <Badge className="bg-destructive/15 text-destructive">
                <Icon name="lock" size={14} className="mr-1" />
                Locked
              </Badge>
            ) : null}
          </div>
          <div className="flex items-center gap-2">
            <LanguageSwitcher userId={user.id} current={lang} />
            <Button variant="ghost" size="sm" asChild>
              <Link href="/shop/profile">
                <Icon name="circle-user" size={16} className="mr-2" />
                {user.name}
              </Link>
            </Button>
            <form action={logoutAction}>
              <Button variant="ghost" size="sm" type="submit">
                <Icon name="log-out" size={16} className="mr-2" />
                Log out
              </Button>
            </form>
          </div>
        </header>

        {state?.locked ? (
          <div className="flex items-start gap-3 border-b border-destructive/30 bg-destructive/10 px-4 py-3 text-sm">
            <Icon name="triangle-alert" className="mt-0.5 text-destructive" size={18} />
            <div className="flex-1">
              <p className="font-medium">Subscription expired — read-only mode</p>
              <p className="text-muted-foreground">
                Existing customers, jobs and files stay visible. Creating jobs, uploading
                files and using studio tools resume after renewal.
              </p>
            </div>
            <Button size="sm" asChild>
              <Link href="/shop/subscription">Renew now</Link>
            </Button>
          </div>
        ) : null}

        <main className="flex-1 px-4 py-5 lg:px-6">{children}</main>
      </div>
    </div>
  );
}
