"use client";

import { useActionState } from "react";
import { createStaffAction, removeStaffAction, type ShopActionState } from "@/app/actions/shop";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Icon } from "@/components/icons";

type Staff = { id: number; name: string; mobile: string | null; email: string; status: string };

export function StaffManager({ staff }: { staff: Staff[] }) {
  const [createState, createAction, creating] = useActionState<ShopActionState, FormData>(
    createStaffAction,
    null,
  );
  const [removeState, removeAction, removing] = useActionState<ShopActionState, FormData>(
    removeStaffAction,
    null,
  );

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Add a staff account</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={createAction} className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input id="name" name="name" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="mobile">Mobile</Label>
              <Input id="mobile" name="mobile" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input id="password" name="password" type="password" minLength={8} required />
            </div>
            <div className="sm:col-span-2">
              <Button type="submit" disabled={creating}>
                <Icon name="user-plus" size={16} className="mr-2" />
                Add staff
              </Button>
              {createState?.error ? (
                <p className="mt-2 text-sm text-destructive">{createState.error}</p>
              ) : null}
              {createState?.success ? (
                <p className="mt-2 text-sm text-secondary">{createState.success}</p>
              ) : null}
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Team</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {staff.length === 0 ? (
            <p className="text-sm text-muted-foreground">No staff accounts yet.</p>
          ) : (
            staff.map((member) => (
              <div
                key={member.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-border p-3 text-sm"
              >
                <div>
                  <p className="font-medium">{member.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {member.email}
                    {member.mobile ? ` · ${member.mobile}` : ""}
                  </p>
                </div>
                {member.status === "active" ? (
                  <form action={removeAction}>
                    <input type="hidden" name="id" value={member.id} />
                    <Button type="submit" size="sm" variant="ghost" disabled={removing}>
                      <Icon name="user-minus" size={14} className="mr-1" />
                      Remove
                    </Button>
                  </form>
                ) : (
                  <span className="text-xs text-muted-foreground">disabled</span>
                )}
              </div>
            ))
          )}
          {removeState?.error ? (
            <p className="text-sm text-destructive">{removeState.error}</p>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
