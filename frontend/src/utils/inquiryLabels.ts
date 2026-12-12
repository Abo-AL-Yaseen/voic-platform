import { localized, translateCount } from "../translations";
import { msg, type Lang } from "../i18n";
export function inquiryResultCount(total: number, lang: Lang) {
  if (lang === "de") return translateCount(lang, "common:results", total);
  if (lang === "en") return `${total} ${total === 1 ? "result" : "results"}`;
  const count = new Intl.NumberFormat("ar-PS").format(total);
  switch (new Intl.PluralRules("ar").select(total)) {
    case "zero":
      return "لا توجد نتائج";
    case "one":
      return "نتيجة واحدة";
    case "two":
      return "نتيجتان";
    case "few":
      return `${count} نتائج`;
    default:
      return `${count} نتيجة`;
  }
}

export function inquiryStatus(status: string, lang: Lang) {
  const labels: Record<string, { ar: string; en: string }> = {
    draft: localized("inquiry-labels:draft"),
    submitted: localized("inquiry-labels:submittedForReview"),
    under_review: localized("inquiry-labels:underReview"),
    awaiting_customer: localized("inquiry-labels:needsCustomerInformation"),
    responded: localized("inquiry-labels:responded"),
    closed: localized("inquiry-labels:closed"),
    cancelled: localized("inquiry-labels:cancelled"),
  };
  return msg(lang, labels[status] || localized("inquiry-labels:statusUnavailable"));
}
