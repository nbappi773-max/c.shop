import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { getCurrentUser } from "@/lib/auth";
import { one, storageDir } from "@/lib/db";

/**
 * Private file delivery (FR-FILE-03): a file is downloadable only by a
 * signed-in user of the owning shop, or by the Super Admin for support.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }
  const { id } = await params;
  const fileId = Number(id);

  const file = one<{
    id: number;
    shop_id: number;
    stored_path: string;
    original_name: string;
    mime_type: string;
  }>("SELECT * FROM files WHERE id = ?", fileId);

  if (!file) {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }
  const isOwnerShop = user.shopId === file.shop_id;
  if (!isOwnerShop && user.roleKey !== "super_admin") {
    return NextResponse.json({ error: "Not permitted" }, { status: 403 });
  }

  try {
    const data = await readFile(path.join(storageDir(file.shop_id), file.stored_path));
    return new NextResponse(new Uint8Array(data), {
      headers: {
        "Content-Type": file.mime_type || "application/octet-stream",
        "Content-Disposition": `attachment; filename="${encodeURIComponent(file.original_name)}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return NextResponse.json({ error: "File is missing on the server" }, { status: 404 });
  }
}
