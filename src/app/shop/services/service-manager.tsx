"use client";

import { useActionState } from "react";
import {
  createServiceAction,
  updateServiceAction,
  deleteServiceAction,
  type ShopActionState,
} from "@/app/actions/shop";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Icon } from "@/components/icons";

type Service = {
  id: number;
  name: string;
  unit_en: string;
  unit_bn: string;
  default_price: number;
  active: number;
};

export function ServiceManager({ services }: { services: Service[] }) {
  const [createState, createAction, creating] = useActionState<
    ShopActionState,
    FormData
  >(createServiceAction, null);
  const [updateState, updateAction, updating] = useActionState<
    ShopActionState,
    FormData
  >(updateServiceAction, null);
  const [deleteState, deleteAction, deleting] = useActionState<
    ShopActionState,
    FormData
  >(deleteServiceAction, null);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Add a service</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={createAction} className="grid gap-3 sm:grid-cols-5">
            <div className="sm:col-span-2">
              <Label className="text-xs" htmlFor="name">
                Name
              </Label>
              <Input id="name" name="name" required />
            </div>
            <div>
              <Label className="text-xs" htmlFor="unit_en">
                Unit (en)
              </Label>
              <Input id="unit_en" name="unit_en" defaultValue="piece" />
            </div>
            <div>
              <Label className="text-xs" htmlFor="unit_bn">
                Unit (bn)
              </Label>
              <Input id="unit_bn" name="unit_bn" defaultValue="পিস" />
            </div>
            <div>
              <Label className="text-xs" htmlFor="default_price">
                Price
              </Label>
              <Input
                id="default_price"
                name="default_price"
                type="number"
                min={0}
                defaultValue={0}
              />
            </div>
            <div className="sm:col-span-5">
              <Button type="submit" disabled={creating}>
                <Icon name="plus" size={16} className="mr-2" />
                Add service
              </Button>
              {createState?.error ? (
                <p className="mt-2 text-sm text-destructive">{createState.error}</p>
              ) : null}
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Your price list</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {services.length === 0 ? (
            <p className="text-sm text-muted-foreground">No services yet.</p>
          ) : (
            services.map((service) => (
              <div
                key={service.id}
                className="grid items-end gap-3 rounded-lg border border-border p-3 sm:grid-cols-12"
              >
                <form
                  action={updateAction}
                  className="contents"
                  key={`form-${service.id}`}
                >
                  <input type="hidden" name="id" value={service.id} />
                  <div className="sm:col-span-3">
                    <Label className="text-xs" htmlFor={`s-name-${service.id}`}>
                      Name
                    </Label>
                    <Input
                      id={`s-name-${service.id}`}
                      name="name"
                      defaultValue={service.name}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Label className="text-xs" htmlFor={`s-unit-${service.id}`}>
                      Unit (en)
                    </Label>
                    <Input
                      id={`s-unit-${service.id}`}
                      name="unit_en"
                      defaultValue={service.unit_en}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Label className="text-xs" htmlFor={`s-unitbn-${service.id}`}>
                      Unit (bn)
                    </Label>
                    <Input
                      id={`s-unitbn-${service.id}`}
                      name="unit_bn"
                      defaultValue={service.unit_bn}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Label className="text-xs" htmlFor={`s-price-${service.id}`}>
                      Price
                    </Label>
                    <Input
                      id={`s-price-${service.id}`}
                      name="default_price"
                      type="number"
                      min={0}
                      defaultValue={service.default_price}
                    />
                  </div>
                  <div className="flex items-center gap-2 sm:col-span-3">
                    <label className="flex items-center gap-1.5 text-sm">
                      <input
                        type="checkbox"
                        name="active"
                        defaultChecked={service.active === 1}
                        className="size-4 accent-[var(--secondary)]"
                      />
                      active
                    </label>
                    <Button type="submit" size="sm" variant="secondary" disabled={updating}>
                      Save
                    </Button>
                  </div>
                </form>
                <form action={deleteAction} className="sm:col-span-12">
                  <input type="hidden" name="id" value={service.id} />
                  <Button
                    type="submit"
                    size="sm"
                    variant="ghost"
                    disabled={deleting}
                    className="text-destructive"
                  >
                    <Icon name="trash-2" size={14} className="mr-1" />
                    Remove
                  </Button>
                </form>
              </div>
            ))
          )}
          {updateState?.error ? (
            <p className="text-sm text-destructive">{updateState.error}</p>
          ) : null}
          {deleteState?.success ? (
            <p className="text-sm text-secondary">{deleteState.success}</p>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
