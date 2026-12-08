"use client";

import { useActionState } from "react";
import { updateShopSettingsAction, type ShopActionState } from "@/app/actions/shop";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Icon } from "@/components/icons";

export function ShopSettingsForm({
  shop,
}: {
  shop: { name: string; address: string | null; mobile: string | null; email: string | null };
}) {
  const [state, formAction, pending] = useActionState<ShopActionState, FormData>(
    updateShopSettingsAction,
    null,
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Shop details</CardTitle>
      </CardHeader>
      <CardContent>
        <form action={formAction} className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="name">Shop name</Label>
            <Input id="name" name="name" defaultValue={shop.name} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="mobile">Mobile</Label>
            <Input id="mobile" name="mobile" defaultValue={shop.mobile ?? ""} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" defaultValue={shop.email ?? ""} />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="address">Address</Label>
            <Textarea id="address" name="address" rows={2} defaultValue={shop.address ?? ""} />
          </div>
          {state?.error ? (
            <p className="text-sm text-destructive sm:col-span-2">{state.error}</p>
          ) : null}
          {state?.success ? (
            <p className="text-sm text-secondary sm:col-span-2">{state.success}</p>
          ) : null}
          <div className="sm:col-span-2">
            <Button type="submit" disabled={pending}>
              <Icon name="save" size={16} className="mr-2" />
              {pending ? "Saving…" : "Save"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
