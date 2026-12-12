import { translate } from "../translations";
﻿import { ApiError } from "../services/api";
import { pick, type Lang } from "../i18n";
export default function ContentStatus({
  query,
  lang,
}: {
  query: { isPending: boolean; isError: boolean; error: unknown; refetch: () => unknown };
  lang: Lang;
}) {
  if (query.isPending)
    return (
      <div className="content-feedback section-pad" role="status">
        {translate(lang, "content-status:loadingContent")}
      </div>
    );
  if (query.isError)
    return (
      <div className="content-feedback section-pad" role="alert">
        <p>
          {query.error instanceof ApiError && query.error.status === 404
            ? translate(lang, "content-status:thisContentIsCurrentlyUnavailable")
            : translate(lang, "content-status:couldNotLoadContentPleaseRetry")}
        </p>
        <button className="button button-secondary" onClick={() => query.refetch()}>
          {translate(lang, "content-status:retry")}
        </button>
      </div>
    );
  return null;
}
