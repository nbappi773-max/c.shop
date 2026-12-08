"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { setLanguageAction } from "@/app/actions/profile";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/icons";

export function LanguageSwitcher({
  userId,
  current,
}: {
  userId: number;
  current: "bn" | "en";
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function pick(language: "bn" | "en") {
    startTransition(async () => {
      await setLanguageAction(userId, language);
      router.refresh();
    });
  }

  return (
    <div className="flex items-center gap-1 rounded-lg border border-border p-0.5">
      <Button
        variant={current === "bn" ? "secondary" : "ghost"}
        size="sm"
        disabled={pending}
        onClick={() => pick("bn")}
        aria-label="Switch to Bangla"
      >
        <Icon name="languages" size={14} className="mr-1" />
        বাংলা
      </Button>
      <Button
        variant={current === "en" ? "secondary" : "ghost"}
        size="sm"
        disabled={pending}
        onClick={() => pick("en")}
        aria-label="Switch to English"
      >
        EN
      </Button>
    </div>
  );
}
