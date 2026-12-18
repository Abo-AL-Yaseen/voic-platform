import type { Lang } from "../locale";
import { withLang } from "../i18n";
import { setDemoRole } from "./mode";

const labels = {
  ar: { demo: "نسخة عرض · الطلبات محفوظة على هذا المتصفح", visitor: "واجهة العميل", admin: "لوحة الإدارة" },
  en: { demo: "Demo · Requests are saved in this browser", visitor: "Customer view", admin: "Admin dashboard" },
  de: { demo: "Demo · Anfragen bleiben in diesem Browser", visitor: "Kundenansicht", admin: "Verwaltung" },
};

export default function DemoNavigation({ lang, staff }: { lang: Lang; staff: boolean }) {
  const label = labels[lang];
  return (
    <aside className="demo-navigation" aria-label={label.demo}>
      <span>{label.demo}</span>
      <button type="button" onClick={() => {
        setDemoRole(staff ? "customer" : "administrator");
        window.location.assign(withLang(staff ? "/" : "/staff", lang));
      }}>{staff ? label.visitor : label.admin}</button>
    </aside>
  );
}
