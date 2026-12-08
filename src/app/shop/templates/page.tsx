import { redirect } from "next/navigation";
import { all } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { Icon } from "@/components/icons";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = { title: "Templates — C.shop" };

export default async function TemplatesPage() {
  const user = await getCurrentUser();
  if (!user || !user.shopId) redirect("/login");

  const categories = all<{
    id: number;
    key: string;
    name_en: string;
    name_bn: string;
  }>("SELECT * FROM template_categories ORDER BY display_order");

  const templates = all<{
    id: number;
    category_id: number;
    name_en: string;
    name_bn: string;
    icon_library: string;
    icon_name: string;
  }>("SELECT * FROM templates WHERE active = 1 ORDER BY category_id, id");

  const shopTemplates = all<{ id: number; name: string; category_key: string }>(
    "SELECT id, name, category_key FROM shop_templates WHERE shop_id = ? ORDER BY id DESC",
    user.shopId,
  );

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div>
        <h1 className="text-xl font-bold">Template library</h1>
        <p className="text-sm text-muted-foreground">
          {categories.length} ready-made categories. Your own saved templates are private
          to your shop.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {categories.map((category) => {
          const items = templates.filter((t) => t.category_id === category.id);
          return (
            <Card key={category.id}>
              <CardHeader>
                <CardTitle className="text-base">{category.name_en}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <p className="text-sm text-muted-foreground">{category.name_bn}</p>
                {items.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No ready template in this category yet.
                  </p>
                ) : (
                  <ul className="space-y-1">
                    {items.map((template) => (
                      <li key={template.id} className="flex items-center gap-2 text-sm">
                        <Icon
                          library={template.icon_library}
                          name={template.icon_name}
                          size={16}
                          className="text-secondary"
                        />
                        {template.name_en}
                        <span className="text-muted-foreground">· {template.name_bn}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">My saved templates</CardTitle>
        </CardHeader>
        <CardContent>
          {shopTemplates.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              You have not saved a template yet. Copy a system template from a category to
              make your own.
            </p>
          ) : (
            <ul className="space-y-1 text-sm">
              {shopTemplates.map((template) => (
                <li key={template.id} className="flex items-center gap-2">
                  <Icon name="layout-template" size={16} className="text-secondary" />
                  {template.name}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
