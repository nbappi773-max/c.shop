import { redirect } from "next/navigation";
import { all } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Icon } from "@/components/icons";
import { AdminForm } from "../admin-form";
import { toggleStaffPermissionAction } from "@/app/actions/admin";

export const metadata = { title: "Roles & permissions — Admin" };

export default async function AdminRolesPage() {
  const user = await getCurrentUser();
  if (!user || user.roleKey !== "super_admin") redirect("/login");

  const roles = all<{ id: number; key: string; name_en: string; name_bn: string }>(
    "SELECT id, key, name_en, name_bn FROM roles ORDER BY id",
  );
  const permissions = all<{
    id: number;
    key: string;
    label_en: string;
    label_bn: string;
    group_name: string;
  }>("SELECT * FROM permissions ORDER BY group_name, id");

  const grants = new Set(
    all<{ role_id: number; permission_id: number }>(
      "SELECT role_id, permission_id FROM role_permissions",
    ).map((row) => `${row.role_id}:${row.permission_id}`),
  );

  const groups = [...new Set(permissions.map((p) => p.group_name))];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold">Roles &amp; permissions</h1>
        <p className="text-sm text-muted-foreground">
          Permissions are data, not code. Switching one here applies immediately to every
          account with that role.
        </p>
      </div>

      {roles.map((role) => (
        <Card key={role.id}>
          <CardHeader>
            <CardTitle className="text-base">
              {role.name_en} <span className="text-sm font-normal text-muted-foreground">{role.name_bn}</span>
              {role.key === "super_admin" ? (
                <span className="ml-2 text-xs text-muted-foreground">
                  (always holds every permission)
                </span>
              ) : null}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {groups.map((group) => {
              const items = permissions.filter((p) => p.group_name === group);
              if (items.length === 0) return null;
              return (
                <div key={group}>
                  <p className="mb-2 text-xs font-semibold uppercase text-muted-foreground">
                    {group}
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {items.map((permission) => {
                      const held = grants.has(`${role.id}:${permission.id}`);
                      const locked = role.key === "super_admin";
                      return (
                        <div
                          key={permission.id}
                          className="flex items-start justify-between gap-2 rounded-lg border border-border p-2 text-sm"
                        >
                          <div className="min-w-0">
                            <p className="truncate">{permission.label_en}</p>
                            <p className="truncate text-xs text-muted-foreground">
                              {permission.label_bn}
                            </p>
                          </div>
                          {locked ? (
                            <Icon name="lock" size={14} className="mt-1 text-muted-foreground" />
                          ) : (
                            <AdminForm
                              action={toggleStaffPermissionAction}
                              submitLabel="Apply"
                              className="shrink-0"
                            >
                              <input type="hidden" name="role_id" value={role.id} />
                              <input
                                type="hidden"
                                name="permission_key"
                                value={permission.key}
                              />
                              <label className="flex cursor-pointer items-center gap-2 text-xs">
                                <input
                                  type="checkbox"
                                  defaultChecked={held}
                                  className="size-4 accent-[var(--secondary)]"
                                />
                                {held ? "granted" : "not granted"}
                              </label>
                            </AdminForm>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
