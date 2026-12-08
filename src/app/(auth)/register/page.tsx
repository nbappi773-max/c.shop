import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { RegisterForm } from "./register-form";

export default async function RegisterPage() {
  const user = await getCurrentUser();
  if (user) redirect(user.roleKey === "super_admin" ? "/admin" : "/shop");
  return <RegisterForm />;
}
