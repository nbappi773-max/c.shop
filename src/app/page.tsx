import Link from "next/link";
import { redirect } from "next/navigation";
import { all } from "@/lib/db";
import { getCurrentUser, getSetting } from "@/lib/auth";
import { Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function LandingPage() {
  const user = await getCurrentUser();
  if (user) {
    redirect(user.roleKey === "super_admin" ? "/admin" : "/shop");
  }

  const plans = all<{
    key: string;
    name_en: string;
    name_bn: string;
    price_6m: number;
    price_12m: number;
    max_staff: number;
    max_storage_mb: number;
  }>("SELECT * FROM plans WHERE active = 1 ORDER BY display_order");

  const trialDays = getSetting("trial_days", "7");
  const siteName = getSetting("site_name", "C.shop");
  const tagline = getSetting("site_tagline", "");
  const featureLimit = getSetting("trial_feature_limit", "15");

  const features = [
    { icon: "users", en: "Customer workspace", bn: "কাস্টমার ওয়ার্কস্পেস" },
    { icon: "clipboard-list", en: "Job queue with dues", bn: "জব কিউ ও বাকি" },
    { icon: "image", en: "Passport, ID & A4 tools", bn: "পাসপোর্ট, আইডি ও A4 টুল" },
    { icon: "file-type", en: "PDF suite (7 tools)", bn: "পিডিএফ স্যুট (৭টি টুল)" },
    { icon: "languages", en: "Bijoy–Unicode converter", bn: "বিজয়-ইউনিকোড কনভার্টার" },
    { icon: "languages", en: "Bangla + English", bn: "বাংলা + ইংরেজি" },
  ];

  return (
    <main className="min-h-dvh bg-background">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-2 text-lg font-bold">
            <Icon name="store" className="text-secondary" size={22} />
            {siteName}
          </div>
          <nav className="flex items-center gap-2">
            <Button variant="ghost" asChild>
              <Link href="/login">Sign in</Link>
            </Button>
            <Button asChild>
              <Link href="/register">Start free trial</Link>
            </Button>
          </nav>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-4 py-12 md:py-20">
        <div className="max-w-2xl">
          <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-accent px-3 py-1 text-sm text-accent-foreground">
            <Icon name="sparkles" size={16} />
            {trialDays} day free trial · every feature {featureLimit} times
          </p>
          <h1 className="text-3xl font-bold tracking-tight md:text-5xl">
            {tagline ||
              "Run your photocopy and photo studio from one phone-friendly app."}
          </h1>
          <p className="mt-4 text-muted-foreground md:text-lg">
            Customers, jobs, dues, print-ready studio tools and saved work for every
            customer — all in Bangla and English.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button size="lg" asChild>
              <Link href="/register">
                Create your shop
                <Icon name="arrow-right" size={18} className="ml-2" />
              </Link>
            </Button>
            <Button size="lg" variant="secondary" asChild>
              <Link href="/login">Sign in</Link>
            </Button>
          </div>
        </div>

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <Card key={f.en}>
              <CardContent className="flex items-start gap-3 p-4">
                <span className="rounded-lg bg-accent p-2 text-accent-foreground">
                  <Icon name={f.icon} size={20} />
                </span>
                <div>
                  <p className="font-medium">{f.en}</p>
                  <p className="text-sm text-muted-foreground">{f.bn}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="border-t border-border bg-card/40">
        <div className="mx-auto max-w-6xl px-4 py-12">
          <h2 className="text-2xl font-bold">Packages</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Prices are shown live from the platform settings.
          </p>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {plans.map((plan) => (
              <Card key={plan.key}>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    {plan.name_en}
                    <span className="text-sm text-muted-foreground">{plan.name_bn}</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <p className="text-2xl font-semibold">৳{plan.price_6m} / 6 months</p>
                  <p className="text-2xl font-semibold">৳{plan.price_12m} / 1 year</p>
                  <p className="text-muted-foreground">
                    {plan.max_staff} staff · {plan.max_storage_mb} MB storage
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-border py-8 text-center text-sm text-muted-foreground">
        C.shop — presented by OpenIntelix
      </footer>
    </main>
  );
}
