import { redirect } from "next/navigation";
import { all } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Icon } from "@/components/icons";
import { AdminForm } from "../admin-form";
import { toggleToolPublishedAction, updateToolAction } from "@/app/actions/admin";

export const metadata = { title: "Tools registry — Admin" };

export default async function AdminToolsPage() {
  const user = await getCurrentUser();
  if (!user || user.roleKey !== "super_admin") redirect("/login");

  const tools = all<{
    id: number;
    key: string;
    name_en: string;
    name_bn: string;
    description_en: string | null;
    description_bn: string | null;
    icon_library: string;
    icon_name: string;
    route: string | null;
    type: string;
    link_url: string | null;
    link_target: string;
    display_order: number;
    published: number;
    plans: string;
    available_in_trial: number;
  }>("SELECT * FROM tools ORDER BY display_order");

  const plans = all<{ key: string; name_en: string }>(
    "SELECT key, name_en FROM plans WHERE active = 1 ORDER BY display_order",
  );

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold">Tools registry</h1>
        <p className="text-sm text-muted-foreground">
          The Shop Panel menu is built from this registry. Publishing a tool makes it
          appear immediately for the included plans — no code change, no redeploy.
        </p>
      </div>

      {tools.map((tool) => {
        let toolPlans: string[] = [];
        try {
          toolPlans = JSON.parse(tool.plans) as string[];
        } catch {
          toolPlans = [];
        }
        return (
          <Card key={tool.id}>
            <CardHeader>
              <CardTitle className="flex flex-wrap items-center gap-2 text-base">
                <Icon
                  library={tool.icon_library}
                  name={tool.icon_name}
                  size={18}
                  className="text-secondary"
                />
                {tool.name_en}
                <span className="text-sm font-normal text-muted-foreground">
                  {tool.name_bn}
                </span>
                <Badge variant={tool.published === 1 ? "secondary" : "destructive"}>
                  {tool.published === 1 ? "published" : "withdrawn"}
                </Badge>
                <Badge>{tool.type}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <AdminForm action={updateToolAction} submitLabel="Save tool">
                <input type="hidden" name="id" value={tool.id} />
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <div className="space-y-1">
                    <Label className="text-xs" htmlFor={`ten-${tool.id}`}>
                      Name (English)
                    </Label>
                    <Input id={`ten-${tool.id}`} name="name_en" defaultValue={tool.name_en} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs" htmlFor={`tbn-${tool.id}`}>
                      Name (Bangla)
                    </Label>
                    <Input id={`tbn-${tool.id}`} name="name_bn" defaultValue={tool.name_bn} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs" htmlFor={`lib-${tool.id}`}>
                      Icon library
                    </Label>
                    <select
                      id={`lib-${tool.id}`}
                      name="icon_library"
                      defaultValue={tool.icon_library}
                      className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
                    >
                      <option value="lucide">Lucide</option>
                      <option value="fontawesome">Font Awesome</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs" htmlFor={`icon-${tool.id}`}>
                      Icon name
                    </Label>
                    <Input id={`icon-${tool.id}`} name="icon_name" defaultValue={tool.icon_name} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs" htmlFor={`route-${tool.id}`}>
                      Route
                    </Label>
                    <Input id={`route-${tool.id}`} name="route" defaultValue={tool.route ?? ""} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs" htmlFor={`type-${tool.id}`}>
                      Type
                    </Label>
                    <select
                      id={`type-${tool.id}`}
                      name="type"
                      defaultValue={tool.type}
                      className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
                    >
                      <option value="built-in">Built-in tool</option>
                      <option value="link">Link tool</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs" htmlFor={`url-${tool.id}`}>
                      Link URL (link tools)
                    </Label>
                    <Input id={`url-${tool.id}`} name="link_url" defaultValue={tool.link_url ?? ""} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs" htmlFor={`target-${tool.id}`}>
                      Link opens
                    </Label>
                    <select
                      id={`target-${tool.id}`}
                      name="link_target"
                      defaultValue={tool.link_target}
                      className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
                    >
                      <option value="new-tab">New tab</option>
                      <option value="frame">Framed view</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs" htmlFor={`order-${tool.id}`}>
                      Display order
                    </Label>
                    <Input
                      id={`order-${tool.id}`}
                      name="display_order"
                      type="number"
                      defaultValue={tool.display_order}
                    />
                  </div>
                  <div className="space-y-1 sm:col-span-2 lg:col-span-3">
                    <Label className="text-xs" htmlFor={`den-${tool.id}`}>
                      Description (English)
                    </Label>
                    <Input
                      id={`den-${tool.id}`}
                      name="description_en"
                      defaultValue={tool.description_en ?? ""}
                    />
                  </div>
                  <div className="space-y-1 sm:col-span-2 lg:col-span-3">
                    <Label className="text-xs" htmlFor={`dbn-${tool.id}`}>
                      Description (Bangla)
                    </Label>
                    <Input
                      id={`dbn-${tool.id}`}
                      name="description_bn"
                      defaultValue={tool.description_bn ?? ""}
                    />
                  </div>
                </div>

                <div className="mt-3 space-y-2">
                  <p className="text-xs font-medium text-muted-foreground">Included plans</p>
                  <div className="flex flex-wrap gap-3">
                    {plans.map((plan) => (
                      <label key={plan.key} className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          name="plans"
                          value={plan.key}
                          defaultChecked={toolPlans.includes(plan.key)}
                          className="size-4 accent-[var(--secondary)]"
                        />
                        {plan.name_en}
                      </label>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-4">
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        name="published"
                        defaultChecked={tool.published === 1}
                        className="size-4 accent-[var(--secondary)]"
                      />
                      published
                    </label>
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        name="available_in_trial"
                        defaultChecked={tool.available_in_trial === 1}
                        className="size-4 accent-[var(--secondary)]"
                      />
                      available during trial
                    </label>
                  </div>
                </div>
              </AdminForm>

              <div className="border-t border-border pt-3">
                <AdminForm action={toggleToolPublishedAction} submitLabel={
                  tool.published === 1 ? "Withdraw from shops" : "Publish to shops"
                }>
                  <input type="hidden" name="id" value={tool.id} />
                </AdminForm>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
