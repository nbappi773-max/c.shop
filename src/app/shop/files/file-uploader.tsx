"use client";

import { useState } from "react";
import { uploadFileAction } from "@/app/actions/files";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Icon } from "@/components/icons";

export function FileUploader({
  customers,
  customerId,
  jobId,
}: {
  customers: Array<{ id: number; name: string }>;
  customerId?: number;
  jobId?: number;
}) {
  const [customer, setCustomer] = useState(customerId ? String(customerId) : "");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage(null);
    const formData = new FormData(event.currentTarget);
    if (customer) formData.set("customer_id", customer);
    if (jobId) formData.set("job_id", String(jobId));
    const result = await uploadFileAction(formData);
    setPending(false);
    if (result?.error) setMessage({ ok: false, text: result.error });
    else {
      setMessage({ ok: true, text: result?.success ?? "Uploaded." });
      event.currentTarget.reset();
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Upload a file</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-2">
            <Label htmlFor="customer_id">Save under customer (optional)</Label>
            <select
              id="customer_id"
              value={customer}
              onChange={(event) => setCustomer(event.target.value)}
              className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
            >
              <option value="">Not linked to a customer</option>
              {customers.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="file">File (JPG, PNG, WebP, GIF, PDF — max 10 MB)</Label>
            <Input id="file" name="file" type="file" required />
          </div>
          {message ? (
            <p
              className={`rounded-md px-3 py-2 text-sm ${
                message.ok ? "bg-secondary/10 text-secondary" : "bg-destructive/10 text-destructive"
              }`}
            >
              {message.text}
            </p>
          ) : null}
          <Button type="submit" disabled={pending}>
            <Icon name="upload" size={16} className="mr-2" />
            {pending ? "Uploading…" : "Upload"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
