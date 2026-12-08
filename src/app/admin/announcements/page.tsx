import { redirect } from "next/navigation";
import { all } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { AdminForm } from "../admin-form";
import { createAnnouncementAction } from "@/app/actions/admin";

export const metadata = { title: "Announcements — Admin" };

export default async function AdminAnnouncementsPage() {
  const user = await getCurrentUser();
  if (!user || user.roleKey !== "super_admin") redirect("/login");

  const announcements = all<{
    id: number;
    message_en: string | null;
    created_at: string;
    effective_date: string | null;
  }>(
    "SELECT id, message_en, created_at, effective_date FROM notices WHERE type = 'announcement' ORDER BY id DESC LIMIT 30",
  );

  const notices = all<{
    id: number;
    shop_name: string;
    type: string;
    reason: string | null;
    created_at: string;
    effective_date: string | null;
  }>(
    `SELECT n.id, n.type, n.reason, n.created_at, n.effective_date, s.name AS shop_name
     FROM notices n JOIN shops s ON s.id = n.shop_id
     WHERE n.type IN ('suspended','banned','delete')
     ORDER BY n.id DESC LIMIT 30`,
  );

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div>
        <h1 className="text-xl font-bold">Announcements &amp; notices</h1>
        <p className="text-sm text-muted-foreground">
          An announcement appears on every shop dashboard.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">New announcement</CardTitle>
        </CardHeader>
        <CardContent>
          <AdminForm action={createAnnouncementAction} submitLabel="Publish announcement">
            <div className="space-y-3">
              <div className="space-y-1">
                <Label className="text-xs" htmlFor="message">
                  Message
                </Label>
                <Input id="message" name="message" required />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label className="text-xs" htmlFor="starts_on">
                    Start date
                  </Label>
                  <Input id="starts_on" name="starts_on" type="date" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs" htmlFor="ends_on">
                    End date
                  </Label>
                  <Input id="ends_on" name="ends_on" type="date" />
                </div>
              </div>
            </div>
          </AdminForm>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Published announcements</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {announcements.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">None yet.</p>
          ) : (
            <ul className="divide-y divide-border">
              {announcements.map((item) => (
                <li key={item.id} className="px-4 py-3 text-sm">
                  <p>{item.message_en}</p>
                  <p className="text-xs text-muted-foreground">
                    {item.created_at.slice(0, 16).replace("T", " ")}
                    {item.effective_date ? ` · from ${item.effective_date}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Ban / suspend notices</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {notices.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">None yet.</p>
          ) : (
            <ul className="divide-y divide-border">
              {notices.map((notice) => (
                <li key={notice.id} className="px-4 py-3 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-medium">{notice.shop_name}</p>
                    <Badge>{notice.type}</Badge>
                  </div>
                  <p className="text-muted-foreground">{notice.reason}</p>
                  <p className="text-xs text-muted-foreground">
                    {notice.created_at.slice(0, 16).replace("T", " ")}
                    {notice.effective_date ? ` · effective ${notice.effective_date}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
