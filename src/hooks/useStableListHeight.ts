import { useLayoutEffect, useRef, useState } from "react";
import { staffListRestore } from "../utils/staffListNavigation";

/** Reserve the last settled layout only for the duration of the next request. */
export function useStableListHeight(pending: boolean, page: number, search: string) {
  const content = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(0);
  const [updateScroll, setUpdateScroll] = useState<number | null>(null);
  const fetching = useRef(pending);
  const pageChange = useRef<{ page: number; top: number; focus: boolean } | null>(null);
  const historyScroll = useRef<number | null>(null);
  useLayoutEffect(() => {
    const cancelUpdate = () => {
      setUpdateScroll(null);
      pageChange.current = null;
      historyScroll.current = null;
    };
    const restore = (event: Event) => {
      cancelUpdate();
      historyScroll.current = (event as CustomEvent<number>).detail;
    };
    window.addEventListener(staffListRestore, restore);
    window.addEventListener("wheel", cancelUpdate, { passive: true });
    window.addEventListener("touchmove", cancelUpdate, { passive: true });
    return () => {
      window.removeEventListener(staffListRestore, restore);
      window.removeEventListener("wheel", cancelUpdate);
      window.removeEventListener("touchmove", cancelUpdate);
    };
  }, []);
  useLayoutEffect(() => {
    const observer = new ResizeObserver(() => {
      if (content.current && !fetching.current)
        setHeight(Math.ceil(content.current.getBoundingClientRect().height));
    });
    if (content.current) observer.observe(content.current);
    return () => observer.disconnect();
  }, []);
  useLayoutEffect(() => {
    fetching.current = pending;
    if (!content.current) return;
    if (pending) {
      // Native scroll anchoring can also move the viewport when the loading
      // status changes above the results. Keep the requested position while
      // the reserved height is in place.
      const top = updateScroll ?? pageChange.current?.top;
      if (top !== undefined) window.scrollTo({ top, behavior: "instant" });
      return;
    }
    setHeight(Math.ceil(content.current.getBoundingClientRect().height));
    if (historyScroll.current !== null) {
      window.scrollTo({ top: historyScroll.current, behavior: "instant" });
      historyScroll.current = null;
      return;
    }
    if (updateScroll !== null) {
      // Cancel native anchoring/focus movement after Apply/Refresh. The browser
      // may clamp this to the natural end of a shorter document; never add space.
      window.scrollTo({ top: updateScroll, behavior: "instant" });
      setUpdateScroll(null);
    }
    const change = pageChange.current;
    pageChange.current = null;
    if (!change || change.page !== page) return;
    // Pagination can remove the focused pager and substantially shorten the page.
    // Reveal the result count/table start only when the reader is below it.
    const top = content.current.getBoundingClientRect().top;
    if (top < 0) window.scrollTo({ top: window.scrollY + top - 24, behavior: "instant" });
    const active = document.activeElement;
    if (change.focus && (active === document.body || active?.closest(".record-pager")))
      content.current
        .querySelector<HTMLElement>(".staff-list-heading")
        ?.focus({ preventScroll: true });
  }, [pending, page, search, updateScroll]);
  const preparePageChange = (nextPage: number) => {
    historyScroll.current = null;
    setUpdateScroll(null);
    if (content.current) setHeight(Math.ceil(content.current.getBoundingClientRect().height));
    pageChange.current = {
      page: nextPage,
      top: window.scrollY,
      focus: !!document.activeElement?.closest(".record-pager"),
    };
  };
  const prepareUpdate = () => {
    historyScroll.current = null;
    pageChange.current = null;
    if (content.current) setHeight(Math.ceil(content.current.getBoundingClientRect().height));
    setUpdateScroll(window.scrollY);
  };
  return {
    content,
    minHeight: pending && height ? height : undefined,
    preparePageChange,
    prepareUpdate,
  };
}
