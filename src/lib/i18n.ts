export type Lang = "bn" | "en";

type Dict = Record<string, { en: string; bn: string }>;

export const strings: Dict = {
  "app.name": { en: "C.shop", bn: "সি.শপ" },
  "nav.dashboard": { en: "Dashboard", bn: "ড্যাশবোর্ড" },
  "nav.customers": { en: "Customers", bn: "কাস্টমার" },
  "nav.jobs": { en: "Jobs", bn: "জব" },
  "nav.services": { en: "Services & Prices", bn: "সার্ভিস ও মূল্য" },
  "nav.files": { en: "Files", bn: "ফাইল" },
  "nav.tools": { en: "Studio Tools", bn: "স্টুডিও টুল" },
  "nav.templates": { en: "Templates", bn: "টেমপ্লেট" },
  "nav.reports": { en: "Reports", bn: "রিপোর্ট" },
  "nav.staff": { en: "Staff", bn: "স্টাফ" },
  "nav.subscription": { en: "Subscription", bn: "সাবস্ক্রিপশন" },
  "nav.shopSettings": { en: "Shop Settings", bn: "শপ সেটিংস" },
  "nav.profile": { en: "Profile / Settings", bn: "প্রোফাইল / সেটিংস" },
  "nav.shops": { en: "Shops", bn: "শপ" },
  "nav.plans": { en: "Plans", bn: "প্ল্যান" },
  "nav.payments": { en: "Payments", bn: "পেমেন্ট" },
  "nav.paymentMethods": { en: "Payment Methods", bn: "পেমেন্ট মেথড" },
  "nav.toolRegistry": { en: "Tools Registry", bn: "টুল রেজিস্ট্রি" },
  "nav.settings": { en: "Settings", bn: "সেটিংস" },
  "nav.activity": { en: "Activity Log", bn: "অ্যাক্টিভিটি লগ" },
  "action.save": { en: "Save", bn: "সংরক্ষণ" },
  "action.cancel": { en: "Cancel", bn: "বাতিল" },
  "action.delete": { en: "Delete", bn: "মুছুন" },
  "action.add": { en: "Add", bn: "যোগ করুন" },
  "action.search": { en: "Search", bn: "খুঁজুন" },
  "action.logout": { en: "Log out", bn: "লগ আউট" },
  "action.back": { en: "Back", bn: "ফিরে যান" },
  "action.edit": { en: "Edit", bn: "সম্পাদনা" },
  "action.download": { en: "Download", bn: "ডাউনলোড" },
  "action.upload": { en: "Upload", bn: "আপলোড" },
  "action.newJob": { en: "New Job", bn: "নতুন জব" },
  "action.newCustomer": { en: "New Customer", bn: "নতুন কাস্টমার" },
  "trial.title": { en: "Free trial", bn: "ফ্রি ট্রায়াল" },
  "trial.daysLeft": { en: "days left", bn: "দিন বাকি" },
  "locked.title": { en: "Subscription expired", bn: "সাবস্ক্রিপশন শেষ" },
  "locked.body": {
    en: "Your shop is in read-only mode. Renew a plan to create jobs, upload files and use studio tools.",
    bn: "আপনার শপ এখন শুধু দেখার মোডে আছে। জব তৈরি, ফাইল আপলোড ও স্টুডিও টুল ব্যবহার করতে প্ল্যান রিনিউ করুন।",
  },
  "theme.label": { en: "Theme", bn: "থিম" },
  "theme.system": { en: "System", bn: "সিস্টেম" },
  "theme.light": { en: "Light", bn: "লাইট" },
  "theme.dark": { en: "Dark", bn: "ডার্ক" },
  "theme.language": { en: "Language", bn: "ভাষা" },
  "status.pending": { en: "Pending", bn: "অপেক্ষমাণ" },
  "status.in_progress": { en: "In Progress", bn: "চলমান" },
  "status.ready": { en: "Ready", bn: "প্রস্তুত" },
  "status.delivered": { en: "Delivered", bn: "ডেলিভারি" },
  "status.cancelled": { en: "Cancelled", bn: "বাতিল" },
};

export function t(lang: Lang, key: string): string {
  const entry = strings[key];
  if (!entry) return key;
  return entry[lang] ?? entry.en;
}
