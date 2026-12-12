import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Lang } from "../../i18n";
import { ApiError } from "../../services/api";
import { readStaffStores, readStores, writeStore, type StoreAction, type StoreFilters, type StoreForm } from "../../services/stores";
import { useAuth } from "../auth/queries";

export const emptyStoreFilters: StoreFilters = { q: "", city: "", region: "", product: "" };

export function useStores(lang: Lang, filters: StoreFilters) {
  return useQuery({
    queryKey: ["stores", "public", lang, filters],
    queryFn: ({ signal }) => readStores(lang, filters, signal),
    placeholderData: (data, previous) => previous?.queryKey[2] === lang ? data : undefined,
    retry: false,
  });
}

export function useStaffStores(q: string, status: string, page: number) {
  const auth = useAuth();
  return useQuery({
    queryKey: ["stores", "staff", auth.session?.user?.id, auth.epoch, q, status, page],
    queryFn: ({ signal }) => readStaffStores(q, status, page, signal),
    enabled: auth.session?.permissions?.includes("stores:manage") === true,
    retry: false,
    meta: { private: true },
  });
}

export function useStoreWrite() {
  const auth = useAuth();
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (item: StoreForm | { id: string; change: StoreAction }) => {
      if (!auth.session?.csrfToken) throw new ApiError("Session unavailable.", 401);
      return writeStore(auth.session.csrfToken, item);
    },
    onSuccess: () => client.invalidateQueries({ queryKey: ["stores"] }),
    retry: false,
  });
}
