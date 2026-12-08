import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";

const DATA_DIR = process.env.CSHOP_DATA_DIR || path.join(process.cwd(), ".data");
const DB_FILE = path.join(DATA_DIR, "cshop.db");

let instance: DatabaseSync | null = null;

const SCHEMA = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS roles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  key TEXT NOT NULL UNIQUE,
  name_en TEXT NOT NULL,
  name_bn TEXT NOT NULL,
  is_system INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS permissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  key TEXT NOT NULL UNIQUE,
  label_en TEXT NOT NULL,
  label_bn TEXT NOT NULL,
  group_name TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS role_permissions (
  role_id INTEGER NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  permission_id INTEGER NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
  PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  shop_id INTEGER REFERENCES shops(id) ON DELETE CASCADE,
  role_id INTEGER NOT NULL REFERENCES roles(id),
  name TEXT NOT NULL,
  mobile TEXT,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  photo_path TEXT,
  language TEXT NOT NULL DEFAULT 'bn',
  theme_preference TEXT NOT NULL DEFAULT 'system',
  last_login_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_users_shop ON users(shop_id);

CREATE TABLE IF NOT EXISTS shops (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  address TEXT,
  mobile TEXT,
  email TEXT,
  logo_path TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  trial_ends_at TEXT,
  current_plan_id INTEGER REFERENCES plans(id) ON DELETE SET NULL,
  subscription_expires_at TEXT,
  storage_used_bytes INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS plans (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  key TEXT NOT NULL UNIQUE,
  name_en TEXT NOT NULL,
  name_bn TEXT NOT NULL,
  price_6m INTEGER NOT NULL DEFAULT 0,
  price_12m INTEGER NOT NULL DEFAULT 0,
  discount_percent INTEGER NOT NULL DEFAULT 15,
  max_staff INTEGER NOT NULL DEFAULT 2,
  max_storage_mb INTEGER NOT NULL DEFAULT 512,
  max_jobs_per_month INTEGER NOT NULL DEFAULT 200,
  max_customers INTEGER NOT NULL DEFAULT 500,
  features TEXT NOT NULL DEFAULT '{}',
  active INTEGER NOT NULL DEFAULT 1,
  display_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS subscriptions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  shop_id INTEGER NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  plan_id INTEGER REFERENCES plans(id) ON DELETE SET NULL,
  duration_months INTEGER NOT NULL,
  amount INTEGER NOT NULL,
  starts_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_subs_shop ON subscriptions(shop_id);

CREATE TABLE IF NOT EXISTS payment_methods (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  key TEXT NOT NULL UNIQUE,
  name_en TEXT NOT NULL,
  name_bn TEXT NOT NULL,
  receiving_number TEXT,
  instructions_en TEXT,
  instructions_bn TEXT,
  enabled INTEGER NOT NULL DEFAULT 1,
  display_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  shop_id INTEGER NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  subscription_id INTEGER REFERENCES subscriptions(id) ON DELETE SET NULL,
  plan_id INTEGER REFERENCES plans(id) ON DELETE SET NULL,
  duration_months INTEGER NOT NULL,
  amount INTEGER NOT NULL,
  method_key TEXT NOT NULL,
  sender_number TEXT NOT NULL,
  transaction_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  rejection_reason TEXT,
  verified_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  verified_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_payments_shop ON payments(shop_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);

CREATE TABLE IF NOT EXISTS tools (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  key TEXT NOT NULL UNIQUE,
  name_en TEXT NOT NULL,
  name_bn TEXT NOT NULL,
  description_en TEXT,
  description_bn TEXT,
  icon_library TEXT NOT NULL DEFAULT 'lucide',
  icon_name TEXT NOT NULL DEFAULT 'wrench',
  route TEXT,
  type TEXT NOT NULL DEFAULT 'built-in',
  link_url TEXT,
  link_target TEXT NOT NULL DEFAULT 'new-tab',
  display_order INTEGER NOT NULL DEFAULT 0,
  published INTEGER NOT NULL DEFAULT 1,
  plans TEXT NOT NULL DEFAULT '[]',
  available_in_trial INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS feature_usage (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  shop_id INTEGER NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  feature_key TEXT NOT NULL,
  uses INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (shop_id, feature_key)
);

CREATE TABLE IF NOT EXISTS template_categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  key TEXT NOT NULL UNIQUE,
  name_en TEXT NOT NULL,
  name_bn TEXT NOT NULL,
  display_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS templates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  category_id INTEGER NOT NULL REFERENCES template_categories(id) ON DELETE CASCADE,
  key TEXT NOT NULL UNIQUE,
  name_en TEXT NOT NULL,
  name_bn TEXT NOT NULL,
  icon_library TEXT NOT NULL DEFAULT 'lucide',
  icon_name TEXT NOT NULL DEFAULT 'layout-template',
  layout TEXT NOT NULL DEFAULT '{}',
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS shop_templates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  shop_id INTEGER NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  category_key TEXT NOT NULL,
  layout TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_shop_tpl ON shop_templates(shop_id);

CREATE TABLE IF NOT EXISTS customers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  shop_id INTEGER NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  mobile TEXT,
  address TEXT,
  note TEXT,
  last_visit_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_customers_shop ON customers(shop_id);

CREATE TABLE IF NOT EXISTS work_outputs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  shop_id INTEGER NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  customer_id INTEGER REFERENCES customers(id) ON DELETE CASCADE,
  job_id INTEGER,
  tool_key TEXT NOT NULL,
  title TEXT NOT NULL,
  input_file_id INTEGER,
  output_file_id INTEGER,
  settings TEXT NOT NULL DEFAULT '{}',
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_outputs_shop ON work_outputs(shop_id);
CREATE INDEX IF NOT EXISTS idx_outputs_customer ON work_outputs(customer_id);

CREATE TABLE IF NOT EXISTS services (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  shop_id INTEGER NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  unit_en TEXT NOT NULL DEFAULT 'piece',
  unit_bn TEXT NOT NULL DEFAULT 'পিস',
  default_price INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_services_shop ON services(shop_id);

CREATE TABLE IF NOT EXISTS jobs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  shop_id INTEGER NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
  job_number TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  total INTEGER NOT NULL DEFAULT 0,
  paid INTEGER NOT NULL DEFAULT 0,
  due INTEGER NOT NULL DEFAULT 0,
  delivery_note TEXT,
  delivered_at TEXT,
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_jobs_shop ON jobs(shop_id);
CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs(shop_id, status);

CREATE TABLE IF NOT EXISTS job_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  job_id INTEGER NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  service_id INTEGER REFERENCES services(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  unit TEXT NOT NULL DEFAULT 'piece',
  quantity INTEGER NOT NULL DEFAULT 1,
  price INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_job_items_job ON job_items(job_id);

CREATE TABLE IF NOT EXISTS files (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  shop_id INTEGER NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  customer_id INTEGER REFERENCES customers(id) ON DELETE CASCADE,
  job_id INTEGER REFERENCES jobs(id) ON DELETE CASCADE,
  stored_path TEXT NOT NULL,
  original_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL DEFAULT 0,
  kind TEXT NOT NULL DEFAULT 'upload',
  tool_key TEXT,
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_files_shop ON files(shop_id);
CREATE INDEX IF NOT EXISTS idx_files_customer ON files(customer_id);

CREATE TABLE IF NOT EXISTS remember_tokens (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_remember_user ON remember_tokens(user_id);

CREATE TABLE IF NOT EXISTS notices (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  shop_id INTEGER REFERENCES shops(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  reason TEXT,
  message_en TEXT,
  message_bn TEXT,
  effective_date TEXT,
  seen_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_notices_shop ON notices(shop_id);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS activity_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  actor_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  actor_name TEXT,
  action TEXT NOT NULL,
  target_type TEXT,
  target_id TEXT,
  detail TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_activity_created ON activity_logs(created_at);

CREATE TABLE IF NOT EXISTS email_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  recipient TEXT NOT NULL,
  subject TEXT NOT NULL,
  status TEXT NOT NULL,
  error TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
`;

export function getDb(): DatabaseSync {
  if (instance) return instance;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const db = new DatabaseSync(DB_FILE);
  db.exec(SCHEMA);
  instance = db;
  seed(db);
  return db;
}

export function dataDir() {
  return DATA_DIR;
}

export function storageDir(shopId: number) {
  const dir = path.join(DATA_DIR, "storage", String(shopId));
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

type Row = Record<string, unknown>;

export function all<T = Row>(sql: string, ...params: unknown[]): T[] {
  return getDb()
    .prepare(sql)
    .all(...(params as never[])) as T[];
}

export function one<T = Row>(sql: string, ...params: unknown[]): T | undefined {
  return getDb()
    .prepare(sql)
    .get(...(params as never[])) as T | undefined;
}

export function run(sql: string, ...params: unknown[]) {
  return getDb()
    .prepare(sql)
    .run(...(params as never[]));
}

export function scalar<T = unknown>(sql: string, ...params: unknown[]): T | undefined {
  const row = one<Row>(sql, ...params);
  if (!row) return undefined;
  const values = Object.values(row);
  return values.length ? (values[0] as T) : undefined;
}

export function tx<T>(fn: () => T): T {
  const db = getDb();
  db.exec("BEGIN");
  try {
    const result = fn();
    db.exec("COMMIT");
    return result;
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

function seed(db: DatabaseSync) {
  const hasRole = db
    .prepare("SELECT id FROM roles LIMIT 1")
    .get() as { id: number } | undefined;
  if (hasRole) return;

  db.exec("BEGIN");
  try {
    const role = db.prepare(
      "INSERT INTO roles (key, name_en, name_bn, is_system) VALUES (?,?,?,?)",
    );
    const superRole = role.run("super_admin", "Super Admin", "সুপার অ্যাডমিন", 1)
      .lastInsertRowid as number;
    const ownerRole = role.run("shop_owner", "Shop Owner", "শপ মালিক", 1)
      .lastInsertRowid as number;
    const staffRole = role.run("staff", "Staff", "স্টাফ", 1)
      .lastInsertRowid as number;

    const perm = db.prepare(
      "INSERT INTO permissions (key, label_en, label_bn, group_name) VALUES (?,?,?,?)",
    );
    const permissionRows: Array<[string, string, string, string]> = [
      ["plans.manage", "Manage plans and prices", "প্ল্যান ও মূল্য ব্যবস্থাপনা", "admin"],
      ["shops.manage", "Manage shops", "শপ ব্যবস্থাপনা", "admin"],
      ["payments.verify", "Verify payments", "পেমেন্ট যাচাই", "admin"],
      ["tools.publish", "Publish and manage tools", "টুল প্রকাশ ও ব্যবস্থাপনা", "admin"],
      ["templates.manage", "Manage system templates", "সিস্টেম টেমপ্লেট ব্যবস্থাপনা", "admin"],
      ["settings.manage", "Manage global settings", "গ্লোবাল সেটিংস", "admin"],
      ["reports.platform", "View platform reports", "প্ল্যাটফর্ম রিপোর্ট", "admin"],
      ["activity.view", "View activity log", "অ্যাক্টিভিটি লগ", "admin"],
      ["roles.manage", "Manage roles and permissions", "রোল ও পারমিশন ব্যবস্থাপনা", "admin"],
      ["announcements.manage", "Post announcements", "ঘোষণা প্রকাশ", "admin"],
      ["shop.settings", "Manage shop settings and staff", "শপ সেটিংস ও স্টাফ", "shop"],
      ["subscription.manage", "Manage subscription and payments", "সাবস্ক্রিপশন ও পেমেন্ট", "shop"],
      ["customers.manage", "Customers and workspace", "কাস্টমার ও ওয়ার্কস্পেস", "shop"],
      ["customers.delete", "Delete customers", "কাস্টমার মুছুন", "shop"],
      ["jobs.manage", "Jobs and job queue", "জব ও জব কিউ", "shop"],
      ["jobs.delete", "Delete jobs", "জব মুছুন", "shop"],
      ["tools.use", "Use studio tools", "স্টুডিও টুল ব্যবহার", "shop"],
      ["files.manage", "Upload and download files", "ফাইল আপলোড ও ডাউনলোড", "shop"],
      ["reports.shop", "View shop money and reports", "শপের হিসাব ও রিপোর্ট", "shop"],
    ];

    const permIds = new Map<string, number>();
    for (const [key, en, bn, group] of permissionRows) {
      const id = perm.run(key, en, bn, group).lastInsertRowid as number;
      permIds.set(key, id);
    }

    const ownerPermissions = [
      "shop.settings",
      "subscription.manage",
      "customers.manage",
      "customers.delete",
      "jobs.manage",
      "jobs.delete",
      "tools.use",
      "files.manage",
      "reports.shop",
    ];
    const staffPermissions = [
      "customers.manage",
      "jobs.manage",
      "tools.use",
      "files.manage",
    ];

    const grant = db.prepare(
      "INSERT INTO role_permissions (role_id, permission_id) VALUES (?,?)",
    );
    for (const key of permissionRows.map((p) => p[0])) {
      grant.run(superRole, permIds.get(key));
    }
    for (const key of ownerPermissions) grant.run(ownerRole, permIds.get(key));
    for (const key of staffPermissions) grant.run(staffRole, permIds.get(key));

    const cat = db.prepare(
      "INSERT INTO template_categories (key, name_en, name_bn, display_order) VALUES (?,?,?,?)",
    );
    const categories: Array<[string, string, string, number]> = [
      ["passport_sheets", "Passport and stamp photo sheets", "পাসপোর্ট ও স্ট্যাম্প ছবির শিট", 1],
      ["id_cards", "ID card layouts", "আইডি কার্ড লেআউট", 2],
      ["cv_resume", "CV and resume", "সিভি ও রিজিউমে", 3],
      ["certificates", "Certificates", "সার্টিফিকেট", 4],
      ["invitation_cards", "Invitation cards", "আমন্ত্রণ কার্ড", 5],
      ["business_cards", "Business cards", "বিজনেস কার্ড", 6],
      ["banners_posters", "Banners and posters", "ব্যানার ও পোস্টার", 7],
      ["flyers_leaflets", "Flyers and leaflets", "ফ্লায়ার ও লিফলেট", 8],
      ["social_posts", "Social media posts", "সোশ্যাল মিডিয়া পোস্ট", 9],
      ["document_forms", "Document and form layouts", "ডকুমেন্ট ও ফর্ম লেআউট", 10],
    ];
    for (const c of categories) cat.run(...c);

    const tool = db.prepare(
      `INSERT INTO tools (key, name_en, name_bn, description_en, description_bn, icon_library, icon_name, route, type, display_order, published, plans, available_in_trial)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    );
    const tools: Array<[string, string, string, string, string, string, string, string, number, string[]]> = [
      ["passport_sheet", "Passport photo sheet", "পাসপোর্ট ছবির শিট", "Passport photos laid out on A4 with cut guides", "কাট গাইডসহ A4 শিটে পাসপোর্ট ছবি", "lucide", "contact", "/shop/tools/passport-sheet", 1, ["starter", "pro", "business"]],
      ["id_card", "ID card layout", "আইডি কার্ড লেআউট", "Front and back of an ID on one A4 page", "এক A4 পেজে আইডির সামনে ও পিছন", "lucide", "credit-card", "/shop/tools/id-card", 2, ["starter", "pro", "business"]],
      ["a4_document", "Clean A4 document", "পরিষ্কার A4 ডকুমেন্ট", "Turn a phone photo into a clean A4 document", "ফোনের ছবি থেকে পরিষ্কার A4 ডকুমেন্ট", "lucide", "file-scan", "/shop/tools/a4-document", 3, ["pro", "business"]],
      ["cv_builder", "CV builder", "সিভি বিল্ডার", "Build a CV from 4 ready designs", "৪টি ডিজাইন থেকে সিভি তৈরি", "lucide", "file-text", "/shop/tools/cv-builder", 4, ["starter", "pro", "business"]],
      ["ready_documents", "Ready-made documents", "প্রস্তুত ডকুমেন্ট", "Dolil, applications and attestation certificates", "দলিল, আবেদন ও প্রত্যয়ন পত্র", "lucide", "scroll-text", "/shop/tools/ready-documents", 5, ["pro", "business"]],
      ["gov_photo_signature", "Government photo & signature", "সরকারি ছবি ও স্বাক্ষর", "300x300 photo and 300x80 signature with KB limit", "৩০০x৩০০ ছবি ও ৩০০x৮০ স্বাক্ষর", "lucide", "badge-check", "/shop/tools/gov-photo", 6, ["starter", "pro", "business"]],
      ["bijoy_unicode", "Bijoy - Unicode converter", "বিজয়-ইউনিকোড কনভার্টার", "Convert Bangla text and Word files", "বাংলা টেক্সট ও ওয়ার্ড ফাইল রূপান্তর", "lucide", "languages", "/shop/tools/bijoy", 7, ["starter", "pro", "business"]],
      ["pdf_merge", "Merge PDF", "PDF মার্জ", "Combine several PDFs into one", "একাধিক PDF একসাথে মার্জ", "lucide", "combine", "/shop/tools/pdf/merge", 8, ["pro", "business"]],
      ["pdf_split", "Split PDF", "PDF স্প্লিট", "Split a PDF by page range or per page", "পেজ রেঞ্জ বা প্রতি পেজে PDF ভাগ", "lucide", "split", "/shop/tools/pdf/split", 9, ["pro", "business"]],
      ["pdf_reorder", "Reorder pages", "পেজ রি-অর্ডার", "Drag pages into a new order", "পেজগুলো নতুন ক্রমে সাজান", "lucide", "list-ordered", "/shop/tools/pdf/reorder", 10, ["pro", "business"]],
      ["pdf_compress", "Compress PDF", "PDF কমপ্রেস", "Reduce PDF size for sharing", "ফাইল সাইজ কমান", "lucide", "minimize-2", "/shop/tools/pdf/compress", 11, ["pro", "business"]],
      ["pdf_to_image", "PDF to image", "PDF থেকে ছবি", "Export every PDF page as JPG or PNG", "প্রতিটি পেজ ছবি হিসেবে নিন", "lucide", "image", "/shop/tools/pdf/to-image", 12, ["pro", "business"]],
      ["pdf_to_text", "PDF to text", "PDF থেকে টেক্সট", "Extract text from a text-based PDF", "টেক্সট PDF থেকে লেখা বের করুন", "lucide", "file-type", "/shop/tools/pdf/to-text", 13, ["pro", "business"]],
      ["pdf_page_numbers", "Add page numbers", "পেজ নম্বর যোগ", "Stamp page numbers on every page", "প্রতিটি পেজে নম্বর বসান", "lucide", "hash", "/shop/tools/pdf/page-numbers", 14, ["pro", "business"]],
      ["image_resize", "Image resize", "ছবির সাইজ পরিবর্তন", "Resize by pixels or percentage", "পিক্সেল বা শতাংশে সাইজ পরিবর্তন", "lucide", "crop", "/shop/tools/image/resize", 15, ["starter", "pro", "business"]],
      ["image_compress", "Compress to KB", "KB কমপ্রেস", "Compress an image to a target KB", "নির্দিষ্ট KB-তে ছবি কমপ্রেস", "lucide", "archive", "/shop/tools/image/compress", 16, ["starter", "pro", "business"]],
      ["image_convert", "Convert image format", "ছবি ফরম্যাট রূপান্তর", "Convert between JPG, PNG and WebP", "JPG, PNG ও WebP এর মধ্যে রূপান্তর", "lucide", "repeat", "/shop/tools/image/convert", 17, ["starter", "pro", "business"]],
      ["image_to_pdf", "Image to PDF", "ছবি থেকে PDF", "Combine images into A4 PDF pages", "ছবি মিলিয়ে A4 PDF বানান", "lucide", "file-output", "/shop/tools/image/to-pdf", 18, ["starter", "pro", "business"]],
      ["ocr", "Photo to editable document", "ছবি থেকে এডিটেবল ডকুমেন্ট", "OCR handwriting or printed text", "হাতের লেখা বা মুদ্রিত লেখা OCR", "lucide", "scan-text", "/shop/tools/ocr", 19, ["pro", "business"]],
      ["templates", "Template library", "টেমপ্লেট লাইব্রেরি", "10 categories of ready-made layouts", "১০টি ক্যাটাগরির টেমপ্লেট", "lucide", "layout-template", "/shop/templates", 20, ["starter", "pro", "business"]],
    ];
    for (const [key, en, bn, den, dbn, lib, icon, route, order, plans] of tools) {
      tool.run(
        key,
        en,
        bn,
        den,
        dbn,
        lib,
        icon,
        route,
        "built-in",
        order,
        1,
        JSON.stringify(plans),
        1,
      );
    }

    const plan = db.prepare(
      `INSERT INTO plans (key, name_en, name_bn, price_6m, price_12m, discount_percent, max_staff, max_storage_mb, max_jobs_per_month, max_customers, features, display_order)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
    );
    plan.run("starter", "Starter", "স্টার্টার", 499, 899, 15, 2, 512, 200, 500, JSON.stringify({}), 1);
    plan.run("pro", "Pro", "প্রো", 899, 1599, 15, 5, 2048, 1000, 2000, JSON.stringify({}), 2);
    plan.run("business", "Business", "বিজনেস", 1099, 1999, 15, 15, 10240, 0, 0, JSON.stringify({}), 3);

    const method = db.prepare(
      `INSERT INTO payment_methods (key, name_en, name_bn, receiving_number, instructions_en, instructions_bn, enabled, display_order)
       VALUES (?,?,?,?,?,?,?,?)`,
    );
    method.run("bkash", "bKash", "বিকাশ", "01700000000", "Send the exact amount to this number and submit the transaction ID.", "এই নম্বরে নির্দিষ্ট টাকা পাঠিয়ে ট্রানজেকশন আইডি দিন।", 1, 1);
    method.run("nagad", "Nagad", "নগদ", "01700000000", "Send the exact amount to this number and submit the transaction ID.", "এই নম্বরে নির্দিষ্ট টাকা পাঠিয়ে ট্রানজেকশন আইডি দিন।", 1, 2);
    method.run("upay", "Upay", "উপায়", "01700000000", "Send the exact amount to this number and submit the transaction ID.", "এই নম্বরে নির্দিষ্ট টাকা পাঠিয়ে ট্রানজেকশন আইডি দিন।", 1, 3);
    method.run("rocket", "Rocket", "রকেট", "01700000000", "Send the exact amount to this number and submit the transaction ID.", "এই নম্বরে নির্দিষ্ট টাকা পাঠিয়ে ট্রানজেকশন আইডি দিন।", 1, 4);

    const setting = db.prepare("INSERT INTO settings (key, value) VALUES (?,?)");
    const defaults: Array<[string, string]> = [
      ["trial_days", "7"],
      ["trial_feature_limit", "15"],
      ["trial_feature_set", "pro"],
      ["currency", "৳"],
      ["site_name", "C.shop"],
      ["site_tagline", "Studio software for Bangladeshi photocopy and photo shops"],
      ["support_whatsapp", "01700000000"],
      ["support_email", "support@cshop.test"],
      ["remember_days", "30"],
      ["max_bulk_files", "50"],
      ["max_image_mb", "10"],
      ["max_pdf_mb", "25"],
      ["max_pdf_pages", "200"],
      ["gov_photo_size", "300x300"],
      ["gov_signature_size", "300x80"],
      ["gov_photo_kb", "100"],
      ["gov_signature_kb", "60"],
      ["smtp_host", ""],
      ["smtp_port", "587"],
      ["smtp_user", ""],
      ["smtp_pass", ""],
      ["smtp_secure", "0"],
      ["smtp_from_email", ""],
      ["smtp_from_name", "C.shop"],
      ["maintenance_mode", "0"],
      ["delete_notice_days", "7"],
      ["renewal_from", "expiry"],
    ];
    for (const [k, v] of defaults) setting.run(k, v);

    const adminEmail = process.env.ADMIN_EMAIL || "admin@cshop.test";
    const adminPassword = process.env.ADMIN_PASSWORD || "Admin@12345";
    const adminId = db
      .prepare(
        "INSERT INTO users (shop_id, role_id, name, mobile, email, password_hash, status) VALUES (NULL,?,?,?,?,?, 'active')",
      )
      .run(superRole, "Platform Admin", "01700000000", adminEmail, hashPasswordSync(adminPassword))
      .lastInsertRowid as number;
    db.prepare("INSERT INTO activity_logs (actor_id, actor_name, action, detail) VALUES (?,?,?,?)").run(
      adminId,
      "Platform Admin",
      "system.seed",
      "Initial roles, permissions, tools, plans and settings created",
    );

    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function hashPasswordSync(password: string): string {
  const salt = require("node:crypto").randomBytes(16).toString("hex");
  const hash = require("node:crypto")
    .scryptSync(password, salt, 64)
    .toString("hex");
  return `scrypt$${salt}$${hash}`;
}
