"use client";

import { useActionState, useState } from "react";
import { submitPaymentAction, type PaymentActionState } from "@/app/actions/payment";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Icon } from "@/components/icons";

type Method = {
  key: string;
  name_en: string;
  name_bn: string;
  receiving_number: string | null;
  instructions_en: string | null;
  instructions_bn: string | null;
};

export function PaymentForm({
  planKey,
  planName,
  prices,
  methods,
}: {
  planKey: string;
  planName: string;
  prices: { six: number; twelve: number };
  methods: Method[];
}) {
  const [state, formAction, pending] = useActionState<PaymentActionState, FormData>(
    submitPaymentAction,
    null,
  );
  const [duration, setDuration] = useState<"6" | "12">("6");
  const [methodKey, setMethodKey] = useState(methods[0]?.key ?? "");
  const method = methods.find((m) => m.key === methodKey);
  const amount = duration === "12" ? prices.twelve : prices.six;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">
          Submit payment — {planName}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form action={formAction} className="space-y-4">
          <input type="hidden" name="plan_key" value={planKey} />
          <input type="hidden" name="duration_months" value={duration} />

          <div className="space-y-2">
            <Label>Duration</Label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setDuration("6")}
                className={`rounded-lg border px-3 py-2.5 text-sm ${
                  duration === "6"
                    ? "border-secondary bg-accent text-accent-foreground"
                    : "border-border text-muted-foreground"
                }`}
              >
                6 months — ৳{prices.six}
              </button>
              <button
                type="button"
                onClick={() => setDuration("12")}
                className={`rounded-lg border px-3 py-2.5 text-sm ${
                  duration === "12"
                    ? "border-secondary bg-accent text-accent-foreground"
                    : "border-border text-muted-foreground"
                }`}
              >
                1 year — ৳{prices.twelve}
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="method_key">Payment method</Label>
            <Select value={methodKey} onValueChange={setMethodKey} name="method_key">
              <SelectTrigger id="method_key">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {methods.map((item) => (
                  <SelectItem key={item.key} value={item.key}>
                    {item.name_en} · {item.name_bn}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {method ? (
            <div className="rounded-lg border border-secondary/40 bg-accent/40 p-4">
              <p className="text-sm text-muted-foreground">
                Send exactly <span className="font-semibold text-foreground">৳{amount}</span> to
              </p>
              <p className="text-2xl font-semibold tracking-wide">
                {method.receiving_number}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {method.instructions_en}
              </p>
              <p className="text-sm text-muted-foreground">{method.instructions_bn}</p>
            </div>
          ) : null}

          <div className="space-y-2">
            <Label htmlFor="sender_number">Your sending number</Label>
            <Input
              id="sender_number"
              name="sender_number"
              inputMode="tel"
              required
              placeholder="01700000000"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="transaction_id">Transaction ID</Label>
            <Input id="transaction_id" name="transaction_id" required />
          </div>

          {state?.error ? (
            <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {state.error}
            </p>
          ) : null}
          {state?.success ? (
            <p className="rounded-md bg-secondary/10 px-3 py-2 text-sm text-secondary">
              {state.success}
            </p>
          ) : null}

          <Button type="submit" disabled={pending || !method}>
            <Icon name="send" size={16} className="mr-2" />
            {pending ? "Submitting…" : "I have sent the payment"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
