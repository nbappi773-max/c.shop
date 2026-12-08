import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { getShopState } from "@/lib/billing";
import { run, storageDir } from "@/lib/db";
import { randomBytes } from "node:crypto";

const ALLOWED = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
  "image/gif",
];

export async function uploadFileAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || !user.shopId) redirect("/login");
  const state = getShopState(user);
  if (state?.locked) {
    return { error: "Your subscription expired. Renew to upload files." };
  }

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Choose a file to upload." };
  }
  if (!ALLOWED.includes(file.type)) {
    return { error: "Only JPG, PNG, WebP, GIF or PDF files are allowed." };
  }
  if (file.size > 10 * 1024 * 1024) {
    return { error: "File is larger than the 10 MB limit." };
  }
  if (state && state.storageLimit && state.storageUsed + file.size > state.storageLimit) {
    return { error: "Storage limit reached. Upgrade your plan to upload more files." };
  }

  const customerId = Number(formData.get("customer_id")) || null;
  const jobId = Number(formData.get("job_id")) || null;

  const bytes = Buffer.from(await file.arrayBuffer());
  const ext = path.extname(file.name) || ".bin";
  const storedName = `${randomBytes(16).toString("hex")}${ext}`;
  const dir = storageDir(user.shopId);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, storedName), bytes);

  const fileId = run(
    `INSERT INTO files (shop_id, customer_id, job_id, stored_path, original_name, mime_type, size_bytes, kind, created_by)
     VALUES (?,?,?,?,?,?,?,'upload',?)`,
    user.shopId,
    customerId,
    jobId,
    storedName,
    file.name,
    file.type,
    file.size,
    user.id,
  ).lastInsertRowid as number;

  run(
    "UPDATE shops SET storage_used_bytes = storage_used_bytes + ? WHERE id = ?",
    file.size,
    user.shopId,
  );

  if (customerId) {
    run(
      `INSERT INTO work_outputs (shop_id, customer_id, job_id, tool_key, title, output_file_id, created_by)
       VALUES (?,?,?,'upload',?,?,?)`,
      user.shopId,
      customerId,
      jobId,
      file.name,
      fileId,
      user.id,
    );
  }

  revalidatePath("/shop/files");
  if (customerId) revalidatePath(`/shop/customers/${customerId}`);
  return { success: "File uploaded." };
}
