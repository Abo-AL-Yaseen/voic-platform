import { readDemoCatalog } from "./catalog";
import { demoInquiries, demoSession } from "./inquiries";

export function demoResponse(url: URL, method: string, body: unknown) {
  if (method === "GET" && url.pathname === "/api/v1/auth/session") return demoSession();
  if (method === "GET" && url.pathname === "/api/v1/staff/access") {
    const session = demoSession();
    if (session.user?.role === "administrator") return { role: session.user.role, permissions: session.permissions };
    return;
  }
  if (method === "GET" && url.pathname === "/api/v1/account/profile") return demoSession().user;
  if (url.pathname.startsWith("/api/v1/account/inquiries") || url.pathname.startsWith("/api/v1/staff/inquiries"))
    return demoInquiries(url, method, body);
  if (method === "GET") return readDemoCatalog(url);
}
