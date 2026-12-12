import { translate } from "../../translations";
import type { Lang as Locale } from "../../locale";
import { useEffect, useRef } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useAuth } from "../auth/queries";
import { authKeys } from "../auth/keys";
import { queryClient } from "../../services/queryClient";
import { ApiError } from "../../services/api";
import { inquiryKeys } from "./keys";
import * as api from "../../services/inquiries";
import type { Session } from "../../services/auth";
function useScope() {
  const auth = useAuth(),
    id = auth.session?.user?.id || "anonymous";
  return {
    auth,
    id,
    epoch: auth.epoch,
    enabled: !!auth.session?.user && auth.session.user.role === "customer",
  };
}
async function privateCall<T>(fn: () => Promise<T>) {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof ApiError && e.status === 401)
      window.dispatchEvent(new Event("voic:session-expired"));
    throw e;
  }
}
export function useInquiry(
  id: string,
  pages: api.DetailPages = { messagePage: 1, historyPage: 1 },
) {
  const s = useScope();
  return useQuery({
    queryKey: inquiryKeys.customerDetail(s.id, s.epoch, id, pages),
    queryFn: ({ signal }) => privateCall(() => api.readInquiry(id, signal, pages)),
    enabled: s.enabled && !!id,
    meta: { private: true },
    retry: false,
    staleTime: 0,
    refetchInterval: 15000,
  });
}
export function useInquiries(filters: api.InquiryFilters) {
  const s = useScope();
  return useQuery({
    queryKey: inquiryKeys.customerList(s.id, s.epoch, filters),
    queryFn: ({ signal }) => privateCall(() => api.readInquiries(filters, signal)),
    enabled: s.enabled,
    meta: { private: true },
    retry: false,
    staleTime: 0,
  });
}
export function useInquiryCounts() {
  const s = useScope();
  return useQuery({
    queryKey: inquiryKeys.counts(s.id, s.epoch),
    queryFn: ({ signal }) => privateCall(() => api.readInquiryCounts(signal)),
    enabled: s.enabled,
    meta: { private: true },
    retry: false,
    staleTime: 0,
  });
}
type Write =
  | { type: "create"; creationKey: string; lang: Locale }
  | { type: "save"; id: string; body: api.SaveInquiry }
  | { type: "submit"; id: string; key: string; revision: number };
export function useInquiryWrite() {
  const s = useScope(),
    alive = useRef(true),
    controllers = useRef(new Set<AbortController>());
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      controllers.current.forEach((c) => c.abort());
    };
  }, [s.id, s.epoch]);
  return useMutation({
    meta: { private: true },
    retry: false,
    mutationFn: async (input: Write) => {
      const controller = new AbortController();
      controllers.current.add(controller);
      const active = () =>
        alive.current &&
        !controller.signal.aborted &&
        queryClient.getQueryData<Session>(authKeys.current(s.epoch))?.user?.id === s.id;
      try {
        if (!s.enabled || !active()) throw new DOMException("Identity changed", "AbortError");
        const csrf = await s.auth.csrf();
        const result = await privateCall(() =>
          api.writeInquiry(
            input.type === "create"
              ? ""
              : `/${input.id}${input.type === "submit" ? "/submit" : ""}`,
            input.type === "create"
              ? { creationKey: input.creationKey, lang: input.lang }
              : input.type === "save"
                ? input.body
                : { key: input.key, revision: input.revision },
            csrf,
            controller.signal,
            input.type === "save" ? "PATCH" : "POST",
          ),
        );
        if (!active()) throw new DOMException("Identity changed", "AbortError");
        queryClient.setQueryData(inquiryKeys.customerDetail(s.id, s.epoch, result.id), result);
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: inquiryKeys.lists(s.id, s.epoch) }),
          queryClient.invalidateQueries({
            queryKey: inquiryKeys.counts(s.id, s.epoch),
            exact: true,
          }),
        ]);
        if (!active()) throw new DOMException("Identity changed", "AbortError");
        return result;
      } finally {
        controllers.current.delete(controller);
      }
    },
  });
}
export function inquiryFailure(error: unknown, lang: Locale) {
  const ar = lang === "ar",
    code = error instanceof ApiError ? (error.details as { code?: string })?.code : "";
  if (code === "INQUIRY_UNAVAILABLE")
    return translate(lang, "operations:aProductOrPackageIsUnavailable");
  if (code === "EMAIL_UNVERIFIED")
    return translate(lang, "operations:verifyYourAccountEmailBeforeSubmission");
  if (code === "WORKFLOW_FIELDS")
    return translate(lang, "operations:enterExplanatoryTextUpTo4000");
  if (code === "WORKFLOW_TRANSITION")
    return translate(lang, "operations:thisTransitionIsUnavailableFromThe");
  if (code === "WORKFLOW_CLOSED")
    return translate(lang, "operations:thisInquiryIsClosedAndReadOnly");
  if (code === "STAFF_WRITES_DISABLED")
    return translate(lang, "operations:staffBusinessActionsAreDisabledIn");
  if (code === "STAFF_FORBIDDEN")
    return translate(lang, "operations:youDoNotHaveInquiryManagement");
  if (code === "INQUIRY_FIELDS")
    return translate(lang, "operations:checkNameDestinationCompanyProductsQuantities");
  if (error instanceof ApiError && error.status === 409)
    return translate(lang, "operations:theInquiryChangedOrWasAlready");
  if (error instanceof ApiError && error.status === 404)
    return translate(lang, "operations:thisInquiryWasNotFoundIn");
  if (error instanceof ApiError && error.status === 401)
    return translate(lang, "operations:yourSessionExpiredSignInAgain");
  if (error instanceof ApiError && error.status === 403)
    return translate(lang, "operations:thisRequestIsForbiddenReloadTo");
  if (error instanceof ApiError && error.status === 429)
    return translate(lang, "operations:tooManyRequestsWait15Minutes");
  return translate(lang, "operations:theResultCouldNotBeConfirmed");
}
