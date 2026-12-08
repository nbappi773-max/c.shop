import { cookies } from "next/headers";
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { all, one, run } from "@/lib/db";

export type RoleKey = "super_admin" | "shop_owner" | "staff";

export type SessionUser = {
  id: number;
  shopId: number | null;
  roleId: number;
  roleKey: RoleKey;
  name: string;
  mobile: string | null;
  email: string;
  status: string;
  language: string;
  themePreference: string;
  permissions: string[];
};

const SESSION_COOKIE = "cshop_session";
const REMEMBER_COOKIE = "cshop_remember";

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [scheme, salt, hash] = stored.split("$");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  const candidate = scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  if (candidate.length !== expected.length) return false;
  return timingSafeEqual(candidate, expected);
}

function hashToken(token: string): string {
  return scryptSync(token, "cshop-token", 32).toString("hex");
}

export function permissionsForRole(roleId: number): string[] {
  return all<{ key: string }>(
    `SELECT p.key FROM permissions p
     JOIN role_permissions rp ON rp.permission_id = p.id
     WHERE rp.role_id = ?`,
    roleId,
  ).map((r) => r.key);
}

export function roleKeyFor(roleId: number): RoleKey {
  const row = one<{ key: RoleKey }>("SELECT key FROM roles WHERE id = ?", roleId);
  return row?.key ?? "staff";
}

export async function createSession(userId: number, remember: boolean) {
  const store = await cookies();
  const token = randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + 7 * 24 * 3600 * 1000);
  run(
    "INSERT INTO sessions (user_id, token_hash, expires_at) VALUES (?,?,?)",
    userId,
    hashToken(token),
    expires.toISOString(),
  );
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires,
  });

  if (remember) {
    const rememberToken = randomBytes(32).toString("hex");
    const days = Number(getSetting("remember_days", "30")) || 30;
    const rememberExpiry = new Date(Date.now() + days * 24 * 3600 * 1000);
    run(
      "INSERT INTO remember_tokens (user_id, token_hash, expires_at) VALUES (?,?,?)",
      userId,
      hashToken(rememberToken),
      rememberExpiry.toISOString(),
    );
    store.set(REMEMBER_COOKIE, rememberToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      expires: rememberExpiry,
    });
  }
}

export async function destroySession() {
  const store = await cookies();
  const sessionToken = store.get(SESSION_COOKIE)?.value;
  const rememberToken = store.get(REMEMBER_COOKIE)?.value;
  if (sessionToken) {
    run("DELETE FROM sessions WHERE token_hash = ?", hashToken(sessionToken));
  }
  if (rememberToken) {
    run("DELETE FROM remember_tokens WHERE token_hash = ?", hashToken(rememberToken));
  }
  store.delete(SESSION_COOKIE);
  store.delete(REMEMBER_COOKIE);
}

export function clearRememberTokens(userId: number) {
  run("DELETE FROM remember_tokens WHERE user_id = ?", userId);
}

type UserRow = {
  id: number;
  shop_id: number | null;
  role_id: number;
  name: string;
  mobile: string | null;
  email: string;
  status: string;
  language: string;
  theme_preference: string;
};

function toUser(row: UserRow): SessionUser {
  return {
    id: row.id,
    shopId: row.shop_id,
    roleId: row.role_id,
    roleKey: roleKeyFor(row.role_id),
    name: row.name,
    mobile: row.mobile,
    email: row.email,
    status: row.status,
    language: row.language,
    themePreference: row.theme_preference,
    permissions: permissionsForRole(row.role_id),
  };
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const sessionToken = store.get(SESSION_COOKIE)?.value;
  if (sessionToken) {
    const row = one<UserRow>(
      `SELECT u.* FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > ?`,
      hashToken(sessionToken),
      new Date().toISOString(),
    );
    if (row) {
      if (row.status !== "active") return null;
      return toUser(row);
    }
  }

  const rememberToken = store.get(REMEMBER_COOKIE)?.value;
  if (rememberToken) {
    const row = one<UserRow & { token_id: number }>(
      `SELECT u.*, rt.id AS token_id FROM remember_tokens rt
       JOIN users u ON u.id = rt.user_id
       WHERE rt.token_hash = ? AND rt.expires_at > ?`,
      hashToken(rememberToken),
      new Date().toISOString(),
    );
    if (row) {
      if (row.status !== "active") return null;
      await createSession(row.id, false);
      return toUser(row);
    }
  }
  return null;
}

export function hasPermission(user: SessionUser, permission: string): boolean {
  if (user.roleKey === "super_admin") return true;
  return user.permissions.includes(permission);
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) throw new Error("UNAUTHENTICATED");
  return user;
}

export async function requirePermission(permission: string): Promise<SessionUser> {
  const user = await requireUser();
  if (!hasPermission(user, permission)) throw new Error("FORBIDDEN");
  return user;
}

export function logActivity(
  actorId: number | null,
  actorName: string | null,
  action: string,
  targetType?: string,
  targetId?: string | number,
  detail?: string,
) {
  run(
    "INSERT INTO activity_logs (actor_id, actor_name, action, target_type, target_id, detail) VALUES (?,?,?,?,?,?)",
    actorId,
    actorName,
    action,
    targetType ?? null,
    targetId != null ? String(targetId) : null,
    detail ?? null,
  );
}

export function getSetting(key: string, fallback = ""): string {
  const row = one<{ value: string }>("SELECT value FROM settings WHERE key = ?", key);
  return row ? row.value : fallback;
}

export function getSettingNumber(key: string, fallback: number): number {
  const value = Number(getSetting(key, String(fallback)));
  return Number.isFinite(value) ? value : fallback;
}

export function setSetting(key: string, value: string) {
  run(
    "INSERT INTO settings (key, value, updated_at) VALUES (?,?,datetime('now')) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')",
    key,
    value,
  );
}
