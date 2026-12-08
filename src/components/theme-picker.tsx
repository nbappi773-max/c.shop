"use client";

import { useTransition } from "react";
import { useTheme, type ThemePreference } from "@/lib/theme";
import { saveThemeAction } from "@/app/actions/profile";
import { Icon } from "@/components/icons";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

const OPTIONS: Array<{ value: ThemePreference; label: string; icon: string }> = [
  { value: "system", label: "System", icon: "monitor" },
  { value: "light", label: "Light", icon: "sun" },
  { value: "dark", label: "Dark", icon: "moon" },
];

export function ThemePicker() {
  const { preference, setPreference } = useTheme();
  const [pending, startTransition] = useTransition();

  function pick(value: ThemePreference) {
    // Instant client-side switch, then persisted on the account.
    setPreference(value);
    startTransition(async () => {
      await saveThemeAction(value);
    });
  }

  return (
    <div className="space-y-3">
      <Label className="text-sm font-medium">
        Theme {pending ? <span className="text-xs text-muted-foreground">saving…</span> : null}
      </Label>
      <RadioGroup
        value={preference}
        onValueChange={(value) => pick(value as ThemePreference)}
        className="flex flex-wrap gap-2"
      >
        {OPTIONS.map((option) => (
          <label
            key={option.value}
            htmlFor={`theme-${option.value}`}
            className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors ${
              preference === option.value
                ? "border-secondary bg-accent text-accent-foreground"
                : "border-border text-muted-foreground hover:bg-muted"
            }`}
          >
            <RadioGroupItem id={`theme-${option.value}`} value={option.value} />
            <Icon name={option.icon} size={16} />
            {option.label}
          </label>
        ))}
      </RadioGroup>
    </div>
  );
}
