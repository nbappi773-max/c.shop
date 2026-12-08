import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { ProfileForms } from "./profile-forms";

export const metadata = { title: "Profile / Settings — C.shop" };

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <h1 className="text-xl font-bold">Profile / Settings</h1>
        <p className="text-sm text-muted-foreground">
          Your own account details, language and theme. The theme follows you to every
          device you sign in on.
        </p>
      </div>
      <ProfileForms
        user={{
          name: user.name,
          email: user.email,
          mobile: user.mobile,
          language: user.language,
          themePreference: user.themePreference,
        }}
      />
    </div>
  );
}
