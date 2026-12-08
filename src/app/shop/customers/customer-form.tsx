"use client";

import { useActionState, useState } from "react";
import { createCustomerAction, type ShopActionState } from "@/app/actions/shop";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Icon } from "@/components/icons";

export function CustomerForm() {
  const [state, formAction, pending] = useActionState<ShopActionState, FormData>(
    createCustomerAction,
    null,
  );
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button onClick={() => setOpen((v) => !v)} variant="secondary">
        <Icon name="user-plus" size={16} className="mr-2" />
        Add customer
      </Button>
      {open ? (
        <Card className="mt-4">
          <CardHeader>
            <CardTitle className="text-base">New customer</CardTitle>
          </CardHeader>
          <CardContent>
            <form action={formAction} className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="name">Name</Label>
                <Input id="name" name="name" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="mobile">Mobile</Label>
                <Input id="mobile" name="mobile" inputMode="tel" />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="address">Address</Label>
                <Input id="address" name="address" />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="note">Note</Label>
                <Textarea id="note" name="note" rows={2} />
              </div>
              {state?.error ? (
                <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive sm:col-span-2">
                  {state.error}
                  <input type="hidden" name="confirm_duplicate" value="yes" readOnly />
                </p>
              ) : null}
              {state?.success ? (
                <p className="rounded-md bg-secondary/10 px-3 py-2 text-sm text-secondary sm:col-span-2">
                  {state.success}
                </p>
              ) : null}
              <div className="sm:col-span-2">
                <Button type="submit" disabled={pending}>
                  {pending ? "Saving…" : "Save customer"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}
    </>
  );
}
