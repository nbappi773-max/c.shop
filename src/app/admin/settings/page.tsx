import { redirect } from "next/navigation";
import { all } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AdminForm } from "../admin-form";
import { updateSettingsAction } from "@/app/actions/admin";

export const metadata = { title: "Settings — Admin" };

type Field = {
  key: string;
  label: string;
  type?: "text" | "number";
  hint?: string;
};

const GROUPS: Array<{ title: string; fields: Field[] }> = [
  {
    title: "General",
    fields: [
      { key: "site_name", label: "Site name" },
      { key: "site_tagline", label: "Site tagline" },
      { key: "currency", label: "Currency symbol" },
      { key: "support_whatsapp", label: "Support WhatsApp number" },
      { key: "support_email", label: "Support email" },
      { key: "remember_days", label: "Saved login duration (days)", type: "number" },
      { key: "maintenance_mode", label: "Maintenance mode (1 = on)" },
      { key: "delete_notice_days", label: "Notice period before deletion (days)", type: "number" },
    ],
  },
  {
    title: "Trial",
    fields: [
      { key: "trial_days", label: "Trial length (days)", type: "number" },
      {
        key: "trial_feature_limit",
        label: "Uses per feature during trial",
        type: "number",
        hint: "Default 15. A completed bulk batch counts as one use.",
      },
      {
        key: "trial_feature_set",
        label: "Trial feature set (plan id: 1 starter, 2 pro, 3 business)",
        type: "number",
      },
    ],
  },
  {
    title: "Tools",
    fields: [
      { key: "gov_photo_size", label: "Government photo size preset" },
      { key: "gov_signature_size", label: "Government signature size preset" },
      { key: "gov_photo_kb", label: "Default photo KB target", type: "number" },
      { key: "gov_signature_kb", label: "Default signature KB target", type: "number" },
      { key: "max_bulk_files", label: "Max files per bulk batch", type: "number" },
      { key: "max_image_mb", label: "Max image size (MB)", type: "number" },
      { key: "max_pdf_mb", label: "Max PDF size (MB)", type: "number" },
      { key: "max_pdf_pages", label: "Max PDF pages", type: "number" },
    ],
  },
  {
    title: "Email (SMTP)",
    fields: [
      { key: "smtp_host", label: "SMTP host" },
      { key: "smtp_port", label: "SMTP port", type: "number" },
      { key: "smtp_user", label: "SMTP user" },
      { key: "smtp_from_email", label: "Sender email" },
      { key: "smtp_from_name", label: "Sender name" },
      { key: "smtp_secure", label: "Use TLS (1 = yes)" },
    ],
  },
];

export default async function AdminSettingsPage() {
  const user = await getCurrentUser();
  if (!user || user.roleKey !== "super_admin") redirect("/login");

  const settings = new Map(
    all<{ key: string; value: string }>("SELECT key, value FROM settings").map((row) => [
      row.key,
      row.value,
    ]),
  );

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div>
        <h1 className="text-xl font-bold">Global settings</h1>
        <p className="text-sm text-muted-foreground">
          Nothing commercial is hard-coded: every price, limit, trial rule and feature
          switch lives here and in the plans.
        </p>
      </div>

      {GROUPS.map((group) => (
        <Card key={group.title}>
          <CardHeader>
            <CardTitle className="text-base">{group.title}</CardTitle>
          </CardHeader>
          <CardContent>
            <AdminForm action={updateSettingsAction} submitLabel="Save settings">
              <div className="grid gap-3 sm:grid-cols-2">
                {group.fields.map((field) => (
                  <div key={field.key} className="space-y-1">
                    <Label className="text-xs" htmlFor={field.key}>
                      {field.label}
                    </Label>
                    <Input
                      id={field.key}
                      name="setting_value"
                      type={field.type === "number" ? "number" : "text"}
                      defaultValue={settings.get(field.key) ?? ""}
                    />
                    <input type="hidden" name="setting_key" value={field.key} />
                    {field.hint ? (
                      <p className="text-xs text-muted-foreground">{field.hint}</p>
                    ) : null}
                  </div>
                ))}
              </div>
            </AdminForm>
          </CardContent>
        </Card>
      ))}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent failed emails</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {all<{ id: number; recipient: string; subject: string; error: string }>(
            "SELECT id, recipient, subject, error FROM email_log WHERE status = 'failed' ORDER BY id DESC LIMIT 10",
          ).map((log) => (
            <div key={log.id} className="rounded-lg border border-border p-3 text-sm">
              <p className="font-medium">{log.recipient}</p>
              <p className="text-muted-foreground">{log.subject}</p>
              <p className="text-xs text-destructive">{log.error}</p>
            </div>
          ))}
          {all("SELECT id FROM email_log WHERE status = 'failed' LIMIT 1").length === 0 ? (
            <p className="text-sm text-muted-foreground">No failed email.</p>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
