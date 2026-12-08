import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { ProfileForms } from "@/app/shop/profile/profile-forms";

export const metadata = { title: "Profile / Settings — Admin" };

export default async function AdminProfilePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <h1 className="text-xl font-bold">Profile / Settings</h1>
        <p className="text-sm text-muted-foreground">
          The same System / Light / Dark theme choice is available here as in the Shop
          Panel.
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
