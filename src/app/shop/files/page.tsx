import Link from "next/link";
import { redirect } from "next/navigation";
import { all } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FileUploader } from "./file-uploader";

export const metadata = { title: "Files — C.shop" };

export default async function FilesPage() {
  const user = await getCurrentUser();
  if (!user || !user.shopId) redirect("/login");

  const files = all<{
    id: number;
    original_name: string;
    kind: string;
    tool_key: string | null;
    size_bytes: number;
    created_at: string;
    customer_name: string | null;
    customer_id: number | null;
  }>(
    `SELECT f.id, f.original_name, f.kind, f.tool_key, f.size_bytes, f.created_at,
            f.customer_id, c.name AS customer_name
     FROM files f LEFT JOIN customers c ON c.id = f.customer_id
     WHERE f.shop_id = ? ORDER BY f.id DESC LIMIT 100`,
    user.shopId,
  );

  const customers = all<{ id: number; name: string }>(
    "SELECT id, name FROM customers WHERE shop_id = ? ORDER BY name LIMIT 200",
    user.shopId,
  );

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div>
        <h1 className="text-xl font-bold">Files</h1>
        <p className="text-sm text-muted-foreground">
          Uploads and tool outputs for your shop. Only your signed-in team can download
          them.
        </p>
      </div>

      <FileUploader customers={customers} />

      <Card>
        <CardContent className="p-0">
          {files.length === 0 ? (
            <p className="p-8 text-center text-sm text-muted-foreground">
              No files yet.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {files.map((file) => (
                <li
                  key={file.id}
                  className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">{file.original_name}</p>
                    <p className="text-xs text-muted-foreground">
                      {file.kind}
                      {file.tool_key ? ` · ${file.tool_key}` : ""} ·{" "}
                      {Math.round(file.size_bytes / 1024)} KB ·{" "}
                      {file.created_at.slice(0, 10)}
                      {file.customer_name ? ` · ${file.customer_name}` : ""}
                    </p>
                  </div>
                  <Button variant="outline" size="sm" asChild>
                    <Link href={`/api/files/${file.id}`}>
                      <Icon name="download" size={14} className="mr-1" />
                      Download
                    </Link>
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
