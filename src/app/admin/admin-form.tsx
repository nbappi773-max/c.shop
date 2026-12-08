"use client";

import { useActionState } from "react";
import type { AdminActionState } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/icons";

export function AdminForm({
  action,
  children,
  submitLabel = "Save",
  className,
}: {
  action: (state: AdminActionState, formData: FormData) => Promise<AdminActionState>;
  children: React.ReactNode;
  submitLabel?: string;
  className?: string;
}) {
  const [state, formAction, pending] = useActionState<AdminActionState, FormData>(
    action,
    null,
  );

  return (
    <form action={formAction} className={className}>
      {children}
      {state?.error ? (
        <p className="mt-2 rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {state.error}
        </p>
      ) : null}
      {state?.success ? (
        <p className="mt-2 rounded-md bg-secondary/10 px-3 py-2 text-sm text-secondary">
          {state.success}
        </p>
      ) : null}
      <Button type="submit" size="sm" disabled={pending} className="mt-2">
        <Icon name="save" size={14} className="mr-1" />
        {pending ? "Saving…" : submitLabel}
      </Button>
    </form>
  );
}
