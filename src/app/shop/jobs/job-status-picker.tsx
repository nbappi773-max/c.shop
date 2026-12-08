"use client";

import { useActionState } from "react";
import { updateJobStatusAction, type ShopActionState } from "@/app/actions/shop";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/icons";

const STATUSES = [
  { value: "pending", label: "Pending", icon: "clock" },
  { value: "in_progress", label: "In progress", icon: "loader" },
  { value: "ready", label: "Ready", icon: "package-check" },
  { value: "delivered", label: "Delivered", icon: "circle-check" },
  { value: "cancelled", label: "Cancelled", icon: "circle-x" },
];

export function JobStatusPicker({
  jobId,
  current,
  compact,
}: {
  jobId: number;
  current: string;
  compact?: boolean;
}) {
  const [state, formAction, pending] = useActionState<ShopActionState, FormData>(
    updateJobStatusAction,
    null,
  );

  return (
    <div className="flex flex-wrap items-center gap-2">
      {STATUSES.map((status) => (
        <form key={status.value} action={formAction}>
          <input type="hidden" name="id" value={jobId} />
          <input type="hidden" name="status" value={status.value} />
          <Button
            type="submit"
            size="sm"
            variant={current === status.value ? "secondary" : "outline"}
            disabled={pending}
          >
            <Icon name={status.icon} size={14} className="mr-1" />
            {status.label}
          </Button>
        </form>
      ))}
      {state?.error ? (
        <span className="text-sm text-destructive">{state.error}</span>
      ) : null}
    </div>
  );
}
