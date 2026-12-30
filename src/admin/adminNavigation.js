import {
  Activity,
  BadgePercent,
  Building2,
  ChartLine,
  FileText,
  History,
  LayoutDashboard,
  Megaphone,
  Newspaper,
  Package,
  ScanText,
  Settings2,
  ShieldCheck,
  Users,
} from "lucide-react";

export const ADMIN_BASE = "/admin";

const route = (definition) => Object.freeze({
  ...definition,
  path: definition.segment ? `${ADMIN_BASE}/${definition.segment}` : ADMIN_BASE,
  titleKey: `admin.routes.${definition.id}.title`,
  breadcrumbKey: `admin.routes.${definition.id}.breadcrumb`,
  telemetryName: `admin.route.${definition.id}`,
  requiredCapability: definition.capability,
});

// The one list of admin pages: sidebar, search, breadcrumb and router read it. A page shows only when the server allows its capability.
// formerSegments: addresses the page had in the two earlier consoles (/admin and /admin-v2); they redirect here.
export const adminNavigation = Object.freeze([
  route({ id: "command-center", group: "overview", icon: LayoutDashboard, segment: "", capability: "admin.dashboard.read", risk: "R0", aliases: ["dashboard", "overview", "tổng quan"], formerSegments: [] }),
  route({ id: "accounts", group: "people", icon: Users, segment: "users", capability: "admin.accounts.read", risk: "R0", aliases: ["users", "người dùng", "account"], formerSegments: [] }),
  route({ id: "companies", group: "people", icon: Building2, segment: "companies", capability: "admin.companies.read", risk: "R1", aliases: ["công ty", "doanh nghiệp", "company", "khách hàng"], formerSegments: [] }),
  route({ id: "reports", group: "people", icon: FileText, segment: "reports", capability: "admin.reports.read", risk: "R1", aliases: ["report", "support", "hỗ trợ", "góp ý"], formerSegments: [] }),
  route({ id: "content", group: "content", icon: Newspaper, segment: "content", capability: "admin.content.read", risk: "R1", aliases: ["blog", "posts", "nội dung"], formerSegments: ["blogs", "blogs/create"] }),
  route({ id: "advertising", group: "content", icon: Megaphone, segment: "advertising", capability: "admin.advertising.read", risk: "R0", aliases: ["campaigns", "ads", "banner"], formerSegments: ["ads"] }),
  route({ id: "billing", group: "sales", icon: BadgePercent, segment: "billing", capability: "admin.billing.read", risk: "R1", aliases: ["plans", "voucher", "orders", "đơn hàng", "gói kinh doanh", "tặng gói"], formerSegments: ["transaction"] }),
  route({ id: "revenue", group: "sales", icon: ChartLine, segment: "revenue", capability: "admin.billing.read", risk: "R1", aliases: ["sales", "thống kê", "doanh số"], formerSegments: [] }),
  route({ id: "subscriptions", group: "sales", icon: Package, segment: "subscriptions", capability: "admin.subscriptions.read", risk: "R0", aliases: ["membership", "premium", "gói dịch vụ"], formerSegments: ["packages"] }),
  route({ id: "receipt-ai", group: "system", icon: ScanText, segment: "receipt-ai", capability: "admin.ai.settings", risk: "R3", aliases: ["ai", "ocr", "quét hoá đơn", "gemini", "groq", "cloudflare"], formerSegments: ["ai-management"] }),
  route({ id: "configuration", group: "system", icon: Settings2, segment: "configuration", capability: "admin.configuration.read", risk: "R0", aliases: ["system config", "tham số"], formerSegments: ["config"] }),
  route({ id: "operations", group: "system", icon: Activity, segment: "operations", capability: "admin.operations.read", risk: "R0", aliases: ["health", "maintenance", "bảo trì"], formerSegments: [] }),
  route({ id: "platform", group: "system", icon: ShieldCheck, segment: "platform", capability: "admin.platform.read", risk: "R3", aliases: ["security", "quyền"], formerSegments: [] }),
  route({ id: "audit", group: "system", icon: History, segment: "audit", capability: "admin.audit.read", risk: "R2", aliases: ["history", "nhật ký", "kiểm toán"], formerSegments: [] }),
]);

export const adminNavigationById = Object.freeze(Object.fromEntries(adminNavigation.map((item) => [item.id, item])));

export function adminRouteSegment(id) {
  const item = adminNavigationById[id];
  if (!item) throw new Error(`Unknown admin route: ${id}`);
  return item.segment || undefined;
}

export function validateAdminNavigationRegistry() {
  const ids = new Set();
  const paths = new Set();
  for (const item of adminNavigation) {
    if (ids.has(item.id)) throw new Error(`Duplicate admin route id: ${item.id}`);
    for (const segment of [item.segment, ...item.formerSegments]) {
      if (paths.has(segment)) throw new Error(`Duplicate admin route path: ${segment}`);
      paths.add(segment);
    }
    if (!item.capability || !item.risk || !item.group) throw new Error(`Incomplete admin route metadata: ${item.id}`);
    ids.add(item.id);
  }
  return true;
}

validateAdminNavigationRegistry();

export const adminNavigationByPath = (pathname) =>
  adminNavigation
    .filter((item) => pathname === item.path || (item.segment && pathname.startsWith(`${item.path}/`)))
    .sort((left, right) => right.path.length - left.path.length)[0] ?? adminNavigation[0];

/** The pages this session may open, from the server's capability projection. */
export function allowedAdminNavigation(projection) {
  if (projection?.status !== "success") return [];
  const modules = new Map((projection.data?.modules ?? []).map((module) => [module.key, module]));
  return adminNavigation.filter((item) => ["V2_READ", "LEGACY_CONTRACT"].includes(modules.get(item.capability)?.availability));
}

/** Where an address of an earlier console lives now; query and hash are kept by the caller. */
export function currentAdminPath(pathname) {
  const segment = String(pathname).replace(/^\/admin(?:-v2)?\/?/, "").replace(/\/+$/, "");
  const former = adminNavigation.find((item) => item.formerSegments.includes(segment));
  if (former) return former.path;
  const post = /^blogs\/([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i.exec(segment);
  if (post) return `${adminNavigationById.content.path}?blogId=${post[1].toLowerCase()}`;
  return segment ? `${ADMIN_BASE}/${segment}` : ADMIN_BASE;
}

export const adminNavigationGroups = (items = adminNavigation) =>
  items.reduce((groups, item) => {
    groups[item.group] ??= [];
    groups[item.group].push(item);
    return groups;
  }, {});
