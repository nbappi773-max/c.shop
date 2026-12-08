import { all, one, run } from "@/lib/db";
import { getSettingNumber, type SessionUser } from "@/lib/auth";

export type ShopPlan = {
  id: number;
  key: string;
  name_en: string;
  name_bn: string;
  price_6m: number;
  price_12m: number;
  discount_percent: number;
  max_staff: number;
  max_storage_mb: number;
  max_jobs_per_month: number;
  max_customers: number;
  features: string;
  active: number;
};

export type ShopState = {
  shopId: number;
  shopName: string;
  status: string;
  trialEndsAt: string | null;
  expiresAt: string | null;
  plan: ShopPlan | null;
  onTrial: boolean;
  daysRemaining: number;
  locked: boolean;
  lockReason: string | null;
  storageUsed: number;
  storageLimit: number;
};

function planById(id: number | null): ShopPlan | null {
  if (!id) return null;
  return (
    one<ShopPlan>("SELECT * FROM plans WHERE id = ?", id) ?? null
  );
}

export function getShopState(user: SessionUser): ShopState | null {
  if (!user.shopId) return null;
  const shop = one<{
    id: number;
    name: string;
    status: string;
    trial_ends_at: string | null;
    current_plan_id: number | null;
    subscription_expires_at: string | null;
    storage_used_bytes: number;
  }>("SELECT * FROM shops WHERE id = ?", user.shopId);
  if (!shop) return null;

  const plan = planById(shop.current_plan_id);
  const now = new Date();
  const trialEnd = shop.trial_ends_at ? new Date(shop.trial_ends_at) : null;
  const subEnd = shop.subscription_expires_at
    ? new Date(shop.subscription_expires_at)
    : null;

  const onTrial = Boolean(trialEnd && trialEnd > now && !subEnd);
  const activeEnd = onTrial ? trialEnd : subEnd;
  const daysRemaining = activeEnd
    ? Math.max(0, Math.ceil((activeEnd.getTime() - now.getTime()) / 86400000))
    : 0;
  const paid = Boolean(subEnd && subEnd > now);
  const expired = !onTrial && !paid;

  let locked = false;
  let lockReason: string | null = null;
  if (shop.status === "suspended" || shop.status === "banned") {
    locked = true;
    lockReason = shop.status;
  } else if (expired) {
    locked = true;
    lockReason = "expired";
  }

  return {
    shopId: shop.id,
    shopName: shop.name,
    status: shop.status,
    trialEndsAt: shop.trial_ends_at,
    expiresAt: shop.subscription_expires_at,
    plan,
    onTrial,
    daysRemaining,
    locked,
    lockReason,
    storageUsed: shop.storage_used_bytes,
    storageLimit: (plan?.max_storage_mb ?? 512) * 1024 * 1024,
  };
}

export type ToolEntry = {
  id: number;
  key: string;
  name_en: string;
  name_bn: string;
  description_en: string | null;
  description_bn: string | null;
  icon_library: string;
  icon_name: string;
  route: string | null;
  type: string;
  link_url: string | null;
  link_target: string;
  display_order: number;
  published: number;
  plans: string;
  available_in_trial: number;
};

export function toolsForShop(user: SessionUser, state: ShopState | null): ToolEntry[] {
  const rows = all<ToolEntry>(
    "SELECT * FROM tools WHERE published = 1 ORDER BY display_order ASC",
  );
  const planKey = state?.plan?.key ?? null;
  const trialSet = getSettingNumber("trial_feature_set", 0);
  return rows.filter((tool) => {
    let plans: string[] = [];
    try {
      plans = JSON.parse(tool.plans) as string[];
    } catch {
      plans = [];
    }
    if (state?.onTrial) {
      const trialPlan = trialSet ? planKeyForNumber(trialSet) : null;
      return tool.available_in_trial === 1 || (trialPlan ? plans.includes(trialPlan) : true);
    }
    if (!planKey) return false;
    return plans.includes(planKey);
  });
}

function planKeyForNumber(id: number): string | null {
  const row = one<{ key: string }>("SELECT key FROM plans WHERE id = ?", id);
  return row?.key ?? null;
}

export function toolAllowed(user: SessionUser, toolKey: string): boolean {
  const tool = one<ToolEntry>("SELECT * FROM tools WHERE key = ?", toolKey);
  if (!tool || !tool.published) return false;
  const state = getShopState(user);
  if (!state) return false;
  if (state.onTrial) {
    const trialSet = getSettingNumber("trial_feature_set", 0);
    if (tool.available_in_trial === 1) return true;
    const trialPlan = trialSet ? planKeyForNumber(trialSet) : null;
    if (!trialPlan) return false;
    let plans: string[] = [];
    try {
      plans = JSON.parse(tool.plans) as string[];
    } catch {
      plans = [];
    }
    return plans.includes(trialPlan);
  }
  if (!state.plan) return false;
  let plans: string[] = [];
  try {
    plans = JSON.parse(tool.plans) as string[];
  } catch {
    plans = [];
  }
  return plans.includes(state.plan.key);
}

export function featureUses(shopId: number, featureKey: string): number {
  const row = one<{ uses: number }>(
    "SELECT uses FROM feature_usage WHERE shop_id = ? AND feature_key = ?",
    shopId,
    featureKey,
  );
  return row?.uses ?? 0;
}

export function featureLimit(): number {
  return getSettingNumber("trial_feature_limit", 15);
}

export function incrementFeatureUse(shopId: number, featureKey: string) {
  run(
    `INSERT INTO feature_usage (shop_id, feature_key, uses) VALUES (?,?,1)
     ON CONFLICT(shop_id, feature_key) DO UPDATE SET uses = uses + 1, updated_at = datetime('now')`,
    shopId,
    featureKey,
  );
}

export function allFeatureUsage(shopId: number) {
  return all<{ feature_key: string; uses: number }>(
    "SELECT feature_key, uses FROM feature_usage WHERE shop_id = ?",
    shopId,
  );
}
