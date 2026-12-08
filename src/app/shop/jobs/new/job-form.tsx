"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { createJobAction, type ShopActionState } from "@/app/actions/shop";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Icon } from "@/components/icons";

type Service = {
  id: number;
  name: string;
  unit_en: string;
  default_price: number;
};

type Customer = { id: number; name: string; mobile: string | null };

export function NewJobForm({
  services,
  customers,
  initialCustomerId,
}: {
  services: Service[];
  customers: Customer[];
  initialCustomerId?: number;
}) {
  const [state, formAction, pending] = useActionState<ShopActionState, FormData>(
    createJobAction,
    null,
  );
  const router = useRouter();
  const [items, setItems] = useState([
    { serviceId: "", name: "", quantity: 1, price: 0 },
  ]);

  function updateItem(index: number, patch: Partial<(typeof items)[number]>) {
    setItems((current) =>
      current.map((item, i) => (i === index ? { ...item, ...patch } : item)),
    );
  }

  function addItem() {
    setItems((current) => [...current, { serviceId: "", name: "", quantity: 1, price: 0 }]);
  }

  function removeItem(index: number) {
    setItems((current) => current.filter((_, i) => i !== index));
  }

  const total = items.reduce((sum, item) => sum + item.quantity * item.price, 0);

  return (
    <form action={formAction} className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Customer</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <Label htmlFor="customer_id">Customer (optional for walk-in)</Label>
          <Select name="customer_id" defaultValue={initialCustomerId ? String(initialCustomerId) : "none"}>
            <SelectTrigger id="customer_id">
              <SelectValue placeholder="Walk-in customer" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Walk-in customer</SelectItem>
              {customers.map((customer) => (
                <SelectItem key={customer.id} value={String(customer.id)}>
                  {customer.name}
                  {customer.mobile ? ` · ${customer.mobile}` : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Service items</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {items.map((item, index) => (
            <div key={index} className="grid gap-3 rounded-lg border border-border p-3 sm:grid-cols-12">
              <div className="sm:col-span-5">
                <Label className="text-xs">Service</Label>
                <Select
                  value={item.serviceId}
                  onValueChange={(value) => {
                    const service = services.find((s) => String(s.id) === value);
                    updateItem(index, {
                      serviceId: value,
                      name: service?.name ?? item.name,
                      price: service?.default_price ?? item.price,
                    });
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Pick from price list" />
                  </SelectTrigger>
                  <SelectContent>
                    {services.map((service) => (
                      <SelectItem key={service.id} value={String(service.id)}>
                        {service.name} · ৳{service.default_price}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="sm:col-span-4">
                <Label className="text-xs" htmlFor={`item_name_${index}`}>
                  Item name
                </Label>
                <Input
                  id={`item_name_${index}`}
                  name="item_name"
                  value={item.name}
                  onChange={(event) => updateItem(index, { name: event.target.value })}
                  placeholder="Photocopy"
                  required
                />
                <input type="hidden" name="item_service_id" value={item.serviceId} />
              </div>
              <div className="sm:col-span-1">
                <Label className="text-xs" htmlFor={`item_qty_${index}`}>
                  Qty
                </Label>
                <Input
                  id={`item_qty_${index}`}
                  name="item_qty"
                  type="number"
                  min={1}
                  value={item.quantity}
                  onChange={(event) =>
                    updateItem(index, { quantity: Number(event.target.value) || 1 })
                  }
                />
              </div>
              <div className="sm:col-span-1">
                <Label className="text-xs" htmlFor={`item_price_${index}`}>
                  Price
                </Label>
                <Input
                  id={`item_price_${index}`}
                  name="item_price"
                  type="number"
                  min={0}
                  value={item.price}
                  onChange={(event) =>
                    updateItem(index, { price: Number(event.target.value) || 0 })
                  }
                />
              </div>
              <div className="sm:col-span-1 flex items-end">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => removeItem(index)}
                  aria-label="Remove item"
                >
                  <Icon name="trash-2" size={16} />
                </Button>
              </div>
            </div>
          ))}

          <Button type="button" variant="outline" size="sm" onClick={addItem}>
            <Icon name="plus" size={14} className="mr-1" />
            Add item
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Payment</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="paid">Amount paid</Label>
            <Input id="paid" name="paid" type="number" min={0} defaultValue={0} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="delivery_note">Delivery note</Label>
            <Textarea id="delivery_note" name="delivery_note" rows={2} />
          </div>
          <div className="sm:col-span-2 flex items-center justify-between rounded-lg bg-muted px-4 py-3">
            <span className="text-sm text-muted-foreground">Total</span>
            <span className="text-lg font-semibold">৳{total}</span>
          </div>
        </CardContent>
      </Card>

      {state?.error ? (
        <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {state.error}
        </p>
      ) : null}

      <div className="flex gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Create job"}
        </Button>
        <Button type="button" variant="ghost" onClick={() => router.back()}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
