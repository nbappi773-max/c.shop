import Link from "next/link";
import { redirect } from "next/navigation";
import { all } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { getShopState, toolsForShop, featureLimit, allFeatureUsage } from "@/lib/billing";
import { Icon } from "@/components/icons";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const metadata = { title: "Studio tools — C.shop" };

export default async function ToolsPage() {
  const user = await getCurrentUser();
  if (!user || !user.shopId) redirect("/login");
  const state = getShopState(user);
  const tools = toolsForShop(user, state);
  const limit = featureLimit();
  const usage = new Map(
    allFeatureUsage(user.shopId).map((row) => [row.feature_key, row.uses]),
  );

  const groups = [
    { key: "photo", title: "Photo & document", icon: "image" },
    { key: "pdf", title: "PDF tools", icon: "file-text" },
    { key: "image", title: "Image tools", icon: "crop" },
    { key: "text", title: "Text & conversion", icon: "languages" },
    { key: "other", title: "Templates & more", icon: "layout-template" },
  ];

  function groupFor(toolKey: string) {
    if (toolKey.startsWith("pdf_")) return "pdf";
    if (toolKey.startsWith("image_")) return "image";
    if (toolKey === "bijoy_unicode" || toolKey === "ocr" || toolKey === "cv_builder")
      return "text";
    if (toolKey === "templates") return "other";
    return "photo";
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold">Studio tools</h1>
        <p className="text-sm text-muted-foreground">
          {state?.onTrial
            ? `Every tool can be used ${limit} times during the trial.`
            : "Tools included in your plan."}
        </p>
      </div>

      {groups.map((group) => {
        const items = tools.filter((tool) => groupFor(tool.key) === group.key);
        if (items.length === 0) return null;
        return (
          <section key={group.key} className="space-y-2">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
              <Icon name={group.icon} size={16} className="text-secondary" />
              {group.title}
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((tool) => {
                const used = usage.get(tool.key) ?? 0;
                const exhausted = state?.onTrial && used >= limit;
                const locked = state?.locked || exhausted;
                const href = tool.type === "link" ? (tool.link_url ?? "#") : tool.route ?? "#";
                const external = tool.type === "link" && tool.link_target === "new-tab";
                return (
                  <Link
                    key={tool.key}
                    href={href}
                    target={external ? "_blank" : undefined}
                    rel={external ? "noreferrer noopener" : undefined}
                    className={locked ? "pointer-events-none opacity-60" : undefined}
                  >
                    <Card className="h-full transition-colors hover:border-secondary/50">
                      <CardContent className="flex h-full flex-col gap-2 p-4">
                        <div className="flex items-start justify-between gap-2">
                          <span className="rounded-lg bg-accent p-2 text-accent-foreground">
                            <Icon
                              library={tool.icon_library}
                              name={tool.icon_name}
                              size={20}
                            />
                          </span>
                          {locked ? (
                            <Badge className="bg-destructive/15 text-destructive">
                              <Icon name="lock" size={12} className="mr-1" />
                              {exhausted ? `${limit}/${limit} used` : "Locked"}
                            </Badge>
                          ) : state?.onTrial ? (
                            <Badge className="bg-accent text-accent-foreground">
                              {limit - used} left
                            </Badge>
                          ) : null}
                        </div>
                        <div>
                          <p className="font-medium">{tool.name_en}</p>
                          <p className="text-sm text-muted-foreground">{tool.name_bn}</p>
                        </div>
                        {tool.description_en ? (
                          <p className="text-xs text-muted-foreground">
                            {tool.description_en}
                          </p>
                        ) : null}
                        {tool.type === "link" ? (
                          <p className="mt-auto text-xs text-secondary">
                            Opens an external site
                          </p>
                        ) : null}
                      </CardContent>
                    </Card>
                  </Link>
                );
              })}
            </div>
          </section>
        );
      })}

      {tools.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-sm text-muted-foreground">
            No tools are published for your plan yet.
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
