import { redirect } from "next/navigation";
import { all } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

export const metadata = { title: "Activity log — Admin" };

export default async function AdminActivityPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user || user.roleKey !== "super_admin") redirect("/login");
  const { q = "" } = await searchParams;
  const like = `%${q}%`;

  const logs = all<{
    id: number;
    actor_name: string | null;
    action: string;
    target_type: string | null;
    target_id: string | null;
    detail: string | null;
    created_at: string;
  }>(
    `SELECT id, actor_name, action, target_type, target_id, detail, created_at
     FROM activity_logs
     WHERE (? = '' OR action LIKE ? OR IFNULL(detail,'') LIKE ? OR IFNULL(actor_name,'') LIKE ?)
     ORDER BY id DESC LIMIT 100`,
    q,
    like,
    like,
    like,
  );

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold">Activity log</h1>
        <p className="text-sm text-muted-foreground">
          Logins, plan and price changes, payment confirmations, tool publishing, shop
          suspensions and deletions.
        </p>
      </div>

      <form className="flex gap-2">
        <Input name="q" defaultValue={q} placeholder="Search action, actor, detail…" className="max-w-md" />
        <button type="submit" className="rounded-lg border border-border px-3 text-sm">
          Search
        </button>
      </form>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{logs.length} entries</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <ul className="divide-y divide-border">
            {logs.map((log) => (
              <li key={log.id} className="px-4 py-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-medium">{log.action}</p>
                  <Badge variant="outline">{log.created_at.slice(0, 16).replace("T", " ")}</Badge>
                </div>
                <p className="text-muted-foreground">
                  {log.actor_name ?? "system"}
                  {log.target_type ? ` · ${log.target_type} ${log.target_id ?? ""}` : ""}
                </p>
                {log.detail ? <p className="text-xs text-muted-foreground">{log.detail}</p> : null}
              </li>
            ))}
            {logs.length === 0 ? (
              <li className="p-6 text-center text-sm text-muted-foreground">No entry.</li>
            ) : null}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
