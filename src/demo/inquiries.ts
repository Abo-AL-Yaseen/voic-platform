import { demoRole } from "./mode";
import { demoProducts, pageOf, productView } from "./catalog";
import { productDescription, productName } from "../i18n";
import { resolveLang } from "../locale";
import type { Session } from "../services/auth";
import { submittedStatuses, type Inquiry, type InquiryStatus, type SaveInquiry } from "../services/inquiries";
import type { StaffAction } from "../services/staffInquiries";

const key = "voic-demo-inquiries-v1";
type LocalInquiry = Inquiry & { creationKey: string; submissionKey?: string; internalNotes: { id: string; text: string; createdAt: string }[] };
const emptyPage = { page: 1, totalPages: 1, total: 0 };
const now = () => new Date().toISOString();

export function demoSession(): Session {
  const role = demoRole();
  return {
    user: {
      id: "voic-demo-" + role, role, kind: "company", email: "demo@example.test", name: "VOIC Demo",
      company: "Demo Market", country: "PS", phone: null, emailVerified: true,
    },
    csrfToken: "local-demo", sessionExpired: false,
    staffAuth: role === "administrator" ? "complete" : "none",
    permissions: role === "administrator" ? ["staff:access", "inquiries:manage"] : [],
  };
}

function loadInquiries(): LocalInquiry[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function staffView(record: LocalInquiry) {
  const open = record.status !== "closed" && record.status !== "cancelled";
  return {
    ...record,
    notePagination: { ...emptyPage, total: record.internalNotes.length },
    permissions: {
      writesEnabled: true, canMessage: open, canNote: open,
      transitions: open ? submittedStatuses.filter((status) => status !== record.status && status !== "submitted") : [],
    },
  };
}

export function demoInquiries(url: URL, method: string, body: unknown) {
  const [, , , scope, resource, id, action] = url.pathname.split("/");
  if (resource !== "inquiries") return;
  const staff = scope === "staff";
  if (demoRole() !== (staff ? "administrator" : "customer")) return;
  const rows = loadInquiries();
  const visible = staff ? rows.filter((record) => record.status !== "draft") : rows;
  if (method === "GET" && id === "stats" && staff) {
    return { total: visible.length, byStatus: Object.fromEntries(submittedStatuses.map((status) => [status, visible.filter((record) => record.status === status).length])), scope: "all_submitted_inquiries", writesEnabled: true };
  }
  if (method === "GET" && id === "counts" && !staff) {
    return { draft: rows.length - rows.filter((record) => record.submittedAt).length, submitted: rows.filter((record) => record.submittedAt).length, total: rows.length };
  }
  if (method === "GET" && !id) {
    const p = url.searchParams;
    const q = (p.get("q") || "").toLowerCase();
    const matches = visible.filter((record) =>
      (!p.get("status") || p.get("status") === record.status)
      && (!p.get("destination") || record.fields.destination.toLowerCase().includes(p.get("destination")!.toLowerCase()))
      && [record.reference, record.fields.name, record.fields.company, record.fields.destination].join(" ").toLowerCase().includes(q));
    matches.sort((a, b) => a.createdAt.localeCompare(b.createdAt) * (p.get("sort") === "asc" ? 1 : -1));
    return pageOf(matches.map((record) => ({
      id: record.id, reference: record.reference, status: record.status,
      createdAt: record.createdAt, submittedAt: record.submittedAt, destination: record.fields.destination,
      customer: {name: record.fields.name, company: record.fields.company, email: record.contactEmail},
    })), p);
  }
  if (method === "POST" && !id && !staff) {
    const input = body as { creationKey: string; lang: string };
    const prior = rows.find((row) => row.creationKey === input.creationKey);
    if (prior) return prior;
    const timestamp = now();
    const record: LocalInquiry = {
      id: crypto.randomUUID(), creationKey: input.creationKey, reference: "DEMO-" + String(rows.length + 1).padStart(4, "0"),
      status: "draft", revision: 1, lang: resolveLang(input.lang),
      fields: { kind: "company", name: "VOIC Demo", company: "Demo Market", destination: "Nablus", phone: "", notes: "" },
      contactEmail: "demo@example.test", items: [], createdAt: timestamp, updatedAt: timestamp,
      submittedAt: null, history: [], historyPagination: emptyPage, messages: [], messagePagination: emptyPage,
      notifications: [], internalNotes: [],
    };
    localStorage.setItem(key, JSON.stringify([...rows, record]));
    return record;
  }
  const record = visible.find((item) => item.id === id);
  if (!record) return;
  if (method === "GET" && !action) return staff ? staffView(record) : record;
  const updatedAt = now();
  const save = () => {
    record.updatedAt = updatedAt;
    record.revision++;
    record.historyPagination = { ...emptyPage, total: record.history.length };
    record.messagePagination = { ...emptyPage, total: record.messages.length };
    localStorage.setItem(key, JSON.stringify(rows));
  };
  if (!staff && method === "PATCH" && record.status === "draft") {
    const input = body as SaveInquiry;
    if (input.revision !== record.revision) return;
    record.fields = input.fields;
    record.items = input.items;
    record.lang = input.lang;
    save();
    return record;
  }
  if (!staff && method === "POST" && action === "submit") {
    const input = body as { revision: number; key: string };
    if (record.submissionKey === input.key) return record;
    if (record.status !== "draft" || input.revision !== record.revision || !record.items.length) return;
    record.status = "submitted";
    record.submittedAt = updatedAt;
    record.submissionKey = input.key;
    record.history.push({ status: "submitted", occurredAt: updatedAt });
    record.items = record.items.map((item) => {
      const raw = demoProducts.find((product) => product.id === item.productId);
      if (!raw) return item;
      const product = productView(raw, record.lang);
      return { ...item, snapshot: { name: productName(product, record.lang), description: productDescription(product, record.lang), package: product.packageOptions?.find((pack) => pack.id === item.packageId)?.label || null } };
    });
    save();
    return record;
  }
  if (method === "POST" && (staff ? action === "actions" : action === "replies")) {
    const input = body as StaffAction;
    if (input.revision !== record.revision || !staffView(record).permissions.canMessage) return;
    const actionId = crypto.randomUUID();
    if (staff && input.type === "status" && input.status && staffView(record).permissions.transitions.includes(input.status as Exclude<InquiryStatus, "draft">)) {
      record.status = input.status;
      record.history.push({ status: input.status, occurredAt: updatedAt });
    } else if (staff && input.type === "note" && input.text?.trim()) {
      record.internalNotes.push({ id: actionId, text: input.text.trim(), createdAt: updatedAt });
    } else if (input.text?.trim()) {
      record.messages.push({ id: actionId, text: input.text.trim(), sender: staff ? "staff" : "customer", createdAt: updatedAt });
    } else return;
    save();
    return { record: staff ? staffView(record) : record, actionId, appliedRevision: record.revision };
  }
}
