"use client";

import { useActionState } from "react";
import { updateProfileAction, changePasswordAction, type ShopActionState } from "@/app/actions/shop";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { ThemePicker } from "@/components/theme-picker";
import { Icon } from "@/components/icons";

export function ProfileForms({
  user,
}: {
  user: {
    name: string;
    email: string;
    mobile: string | null;
    language: string;
    themePreference: string;
  };
}) {
  const [profileState, profileAction, savingProfile] = useActionState<ShopActionState, FormData>(
    updateProfileAction,
    null,
  );
  const [passwordState, passwordAction, savingPassword] = useActionState<ShopActionState, FormData>(
    changePasswordAction,
    null,
  );

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Account details</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={profileAction} className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input id="name" name="name" defaultValue={user.name} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" value={user.email} disabled />
            </div>
            <div className="space-y-2">
              <Label htmlFor="mobile">Mobile</Label>
              <Input id="mobile" defaultValue={user.mobile ?? ""} disabled />
            </div>
            <div className="space-y-2">
              <Label htmlFor="language">Language</Label>
              <select
                id="language"
                name="language"
                defaultValue={user.language}
                className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
              >
                <option value="bn">বাংলা (Bangla)</option>
                <option value="en">English</option>
              </select>
            </div>
            <div className="sm:col-span-2 space-y-3">
              <Separator />
              <ThemePicker />
              <input type="hidden" name="theme" value={user.themePreference} />
            </div>
            {profileState?.error ? (
              <p className="text-sm text-destructive sm:col-span-2">{profileState.error}</p>
            ) : null}
            {profileState?.success ? (
              <p className="text-sm text-secondary sm:col-span-2">{profileState.success}</p>
            ) : null}
            <div className="sm:col-span-2">
              <Button type="submit" disabled={savingProfile}>
                <Icon name="save" size={16} className="mr-2" />
                {savingProfile ? "Saving…" : "Save"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Change password</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={passwordAction} className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="current_password">Current password</Label>
              <Input
                id="current_password"
                name="current_password"
                type="password"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="new_password">New password</Label>
              <Input id="new_password" name="new_password" type="password" minLength={8} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm_password">Confirm new password</Label>
              <Input
                id="confirm_password"
                name="confirm_password"
                type="password"
                minLength={8}
                required
              />
            </div>
            {passwordState?.error ? (
              <p className="text-sm text-destructive sm:col-span-2">{passwordState.error}</p>
            ) : null}
            {passwordState?.success ? (
              <p className="text-sm text-secondary sm:col-span-2">{passwordState.success}</p>
            ) : null}
            <div className="sm:col-span-2">
              <Button type="submit" variant="secondary" disabled={savingPassword}>
                {savingPassword ? "Updating…" : "Update password"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
