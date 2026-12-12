import { translate } from "../translations";
import { useEffect, useRef, useState } from "react";
import AppLink from "../components/AppLink";
import SessionGate from "../components/SessionGate";
import InquiryProductSelector from "../components/InquiryProductSelector";
import { SelectField, TextAreaField, TextField } from "../components/FormFields";
import { useAllProducts } from "../hooks/products/queries";
import CatalogStatus from "../components/CatalogStatus";
import { msg, productName, withLang, type Lang } from "../i18n";
import { useAuth } from "../hooks/auth/queries";
import { useInquiry, useInquiryWrite, inquiryFailure } from "../hooks/inquiries/queries";
import type { Inquiry, InquiryFields, InquiryItem } from "../services/inquiries";
import { inquiryPayload } from "../utils/inquiryPayload";
import { businessSectorNote, inquiryLocation } from "../utils/businessInquiry";

type Props = {
  lang: Lang;
  go: (href: string) => void;
  search?: string;
  initialStep?: 1 | 2 | 3;
  previewSuccess?: boolean;
};
const idsFrom = (search: string) =>
  [
    ...new Set(
      (new URLSearchParams(search).get("products") || "")
        .split(",")
        .filter((id) => /^[a-z0-9-]{1,64}$/.test(id)),
    ),
  ].slice(0, 30);
const blank = (productId: string): InquiryItem => ({
  productId,
  packageId: null,
  quantity: null,
  unit: null,
  requirements: "",
});
export default function NewInquiryPage({ lang, go, search = "" }: Props) {
  const auth = useAuth(),
    draft = new URLSearchParams(search).get("draft") || "";
  if (draft)
    return (
      <SessionGate lang={lang} go={go}>
        <OwnedDraft lang={lang} go={go} search={search} id={draft} />
      </SessionGate>
    );
  return (
    <Selection
      key={`${auth.session?.user?.id || "public"}:${auth.epoch}`}
      lang={lang}
      go={go}
      search={search}
    />
  );
}
function Heading({ lang }: { lang: Lang }) {
  return (
    <header className="flow-heading">
      <p className="eyebrow">VOIC</p>
      <h1>{translate(lang, "new-inquiry-page-forms:newSupplyInquiry")}</h1>
      <p>
        {translate(lang, "new-inquiry-page-forms:sendYourRequirementsForCompanyReviewAnInquiry")}
      </p>
    </header>
  );
}
function Selection({ lang, go, search = "" }: Props) {
  const auth = useAuth(),
    user = auth.session?.user,
    catalog = useAllProducts({ locale: lang }),
    write = useInquiryWrite();
  const [ids, setIds] = useState(() => idsFrom(search)),
    [key] = useState(() => crypto.randomUUID());
  const sector = new URLSearchParams(search).get("sector");
  const sectorNote = businessSectorNote(search, lang);
  const returnTo = inquiryLocation(ids, sector);
  const canContinue = ids.length > 0 && !catalog.isError && ids.every((id) =>
    catalog.data?.some((product) => product.id === id && product.translationAvailable !== false));
  return (
    <main className="inquiry-flow section-pad">
      <Heading lang={lang} />
      <section className="flow-panel">
        <h2>{translate(lang, "new-inquiry-page-forms:chooseProducts")}</h2>
        {sectorNote && <p>{sectorNote}</p>}
        <p>
          {translate(lang, "new-inquiry-page-forms:chooseUpTo30ProductsThenContinueTo")}
        </p>
        <CatalogStatus query={catalog} lang={lang} empty={catalog.data?.length === 0} />
        <InquiryProductSelector products={catalog.data} ids={ids} change={setIds} lang={lang} disabled={write.isPending} />
        {auth.pending ? (
          <p role="status">{translate(lang, "new-inquiry-page-forms:checkingSession")}</p>
        ) : auth.error ? (
          <p role="alert">
            {translate(lang, "new-inquiry-page-forms:sessionCheckFailed")}{" "}
            <button onClick={auth.retry}>{translate(lang, "new-inquiry-page-forms:retry")}</button>
          </p>
        ) : user ? (
          user.role === "customer" ? (
            <button
              className="button button-primary"
              disabled={!canContinue || write.isPending}
              onClick={async () => {
                try {
                  const d = await write.mutateAsync({ type: "create", creationKey: key, lang });
                  go(withLang(inquiryLocation(ids, sector, d.id), lang));
                } catch {}
              }}
            >
              {write.isPending
                ? translate(lang, "new-inquiry-page-forms:creatingDraft")
                : translate(lang, "new-inquiry-page-forms:createDraftAndContinue")}
            </button>
          ) : (
            <p>
              {translate(lang, "new-inquiry-page-forms:inquiriesAreAvailableToCustomerAccountsOnly")}
            </p>
          )
        ) : (
          <div className="page-actions">
            {["login", "register"].map((route) => (
              <AppLink
                key={route}
                className="button button-primary"
                go={go}
                href={withLang(`/${route}?returnTo=${encodeURIComponent(returnTo)}`, lang)}
              >
                {route === "login"
                  ? translate(lang, "new-inquiry-page-forms:signInToContinue")
                  : translate(lang, "new-inquiry-page-forms:createAccount")}
              </AppLink>
            ))}
          </div>
        )}
        {write.error && <p role="alert">{inquiryFailure(write.error, lang)}</p>}
        <AppLink
          className="text-link"
          go={go}
          href={withLang("/account/inquiries?status=draft", lang)}
        >
          {translate(lang, "new-inquiry-page-forms:continueASavedDraft")}
        </AppLink>
      </section>
    </main>
  );
}
function OwnedDraft({ lang, go, search, id }: Props & { id: string }) {
  const query = useInquiry(id);
  if (query.isPending)
    return (
      <main className="inquiry-flow section-pad" role="status">
        {translate(lang, "new-inquiry-page-forms:loadingDraft")}
      </main>
    );
  if (query.error || !query.data)
    return (
      <main className="inquiry-flow section-pad" role="alert">
        <p>{inquiryFailure(query.error, lang)}</p>
        <button onClick={() => query.refetch()}>{translate(lang, "new-inquiry-page-forms:retry")}</button>
      </main>
    );
  if (query.data.status !== "draft")
    return (
      <main className="inquiry-flow section-pad">
        <h1>{translate(lang, "new-inquiry-page-forms:inquirySavedAndSubmitted")}</h1>
        <p>{query.data.reference}</p>
        <AppLink
          className="button button-primary"
          go={go}
          href={withLang(`/account/inquiries/${id}`, lang)}
        >
          {translate(lang, "new-inquiry-page-forms:viewInquiry")}
        </AppLink>
      </main>
    );
  return (
    <DraftEditor
      key={id}
      initial={query.data}
      lang={lang}
      go={go}
      search={search}
      reload={() => query.refetch()}
    />
  );
}
function DraftEditor({
  initial,
  lang,
  go,
  search = "",
  reload,
}: Props & { initial: Inquiry; reload: () => unknown }) {
  const auth = useAuth(),
    catalog = useAllProducts({ locale: lang }),
    write = useInquiryWrite();
  const [record, setRecord] = useState(initial),
    [fields, setFields] = useState<InquiryFields>(() => {
      const note = initial.revision === 1 && !initial.fields.notes ? businessSectorNote(search, lang) : "";
      return note ? { ...initial.fields, notes: note } : initial.fields;
    });
  const [items, setItems] = useState<InquiryItem[]>(() =>
    initial.items.length ? initial.items : initial.revision === 1 ? idsFrom(search).map(blank) : [],
  );
  const [packageChoice, setPackageChoice] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(initial.items.map((i) => [i.productId, true])),
  );
  const [step, setStep] = useState(1),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [uncertain, setUncertain] = useState(false);
  const [submitKey, setSubmitKey] = useState(() => crypto.randomUUID());
  const heading = useRef<HTMLHeadingElement>(null);
  const products = catalog.data || [];
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [step]);
  // Explicit reload resolves conflicts without silently overwriting unsaved local edits.
  const refresh = () => {
    go(withLang(`/account/inquiries/${record.id}`, lang));
  };
  const set = (key: keyof InquiryFields, value: string) => setFields({ ...fields, [key]: value });
  const update = (id: string, patch: Partial<InquiryItem>) =>
    setItems(items.map((x) => (x.productId === id ? { ...x, ...patch } : x)));
  const selectProducts = (ids: string[]) => {
    setItems(ids.map((id) => items.find((item) => item.productId === id) ?? blank(id)));
    setPackageChoice((current) => Object.fromEntries(Object.entries(current).filter(([id]) => ids.includes(id))));
  };
  const validate = () => {
    if (catalog.isPending || catalog.isError)
      return translate(lang, "new-inquiry-page-forms:waitForProductsToLoadOrRetryBefore");
    if (
      !items.length ||
      items.some(
        (x) => !products.some((p) => p.id === x.productId && p.translationAvailable !== false),
      )
    )
      return translate(lang, "new-inquiry-page-forms:selectAvailableProductsOrRemoveUnavailableOnes");
    if (
      items.some(
        (x) =>
          !x.packageId &&
          !packageChoice[x.productId] &&
          (products.find((p) => p.id === x.productId)?.packageOptions?.length || 0) > 0,
      )
    )
      return translate(lang, "new-inquiry-page-forms:chooseAKnownPackageOrExplicitlyChoosePackaging");
    if (
      items.some((x) =>
        x.packageId
          ? !Number.isInteger(x.quantity) || x.quantity! < 1 || x.quantity! > 100000
          : x.quantity != null
            ? x.quantity <= 0 || x.quantity > 1000000 || !["kg", "L"].includes(x.unit || "")
            : !x.requirements.trim(),
      )
    )
      return translate(lang, "new-inquiry-page-forms:forEachProductEnterAWholePackageCount");
    return "";
  };
  const save = async (next: boolean) => {
    if (write.isPending) return;
    if (
      next &&
      step === 2 &&
      (!fields.name.trim() ||
        !fields.destination.trim() ||
        (fields.kind === "company" && !fields.company.trim()))
    ) {
      setError(
        translate(lang, "new-inquiry-page-forms:enterNameDestinationAndCompanyNameForA"),
      );
      return;
    }
    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }
    setError("");
    setNotice("");
    try {
      const result = await write.mutateAsync({
        type: "save",
        id: record.id,
        body: inquiryPayload(record.revision, lang, fields, items),
      });
      setRecord(result);
      setSubmitKey(crypto.randomUUID());
      setNotice(translate(lang, "new-inquiry-page-forms:draftSaved"));
      if (next) setStep(Math.min(3, step + 1));
    } catch {}
  };
  const pending = write.isPending;
  return (
    <main className="inquiry-flow section-pad">
      <Heading lang={lang} />
      <ol className="flow-steps">
        {[
          translate(lang, "new-inquiry-page-forms:products"),
          translate(lang, "new-inquiry-page-forms:details"),
          translate(lang, "new-inquiry-page-forms:review"),
        ].map((s, index) => (
          <li
            className={step === index + 1 ? "active" : ""}
            aria-current={step === index + 1 ? "step" : undefined}
            key={s}
          >
            <span>{index + 1}</span>
            <strong>{s}</strong>
          </li>
        ))}
      </ol>
      <CatalogStatus query={catalog} lang={lang} />
      <form
        className="flow-panel"
        onSubmit={(e) => {
          e.preventDefault();
          if (step < 3) void save(true);
        }}
      >
        <h2 ref={heading} tabIndex={-1} className="route-heading">
          {step === 1
            ? translate(lang, "new-inquiry-page-forms:productsAndQuantities")
            : step === 2
              ? translate(lang, "new-inquiry-page-forms:contactAndDestination")
              : translate(lang, "new-inquiry-page-forms:reviewInquiry")}
        </h2>
        {(error || write.error) && (
          <div className="error-summary" role="alert">
            {error || inquiryFailure(write.error, lang)}{" "}
            <button
              type="button"
              onClick={() => {
                void catalog.refetch();
              }}
            >
              {translate(lang, "new-inquiry-page-forms:reloadOptions")}
            </button>
            <button type="button" onClick={refresh}>
              {translate(lang, "new-inquiry-page-forms:checkSavedRecord")}
            </button>
          </div>
        )}
        <p role="status" aria-live="polite">
          {pending ? translate(lang, "new-inquiry-page-forms:saving") : notice}
        </p>
        <fieldset disabled={pending || uncertain} className="inquiry-fields">
          {step === 1 && (
            <>
              <div className="inquiry-line-list">
                {items.map((item) => {
                  const p = products.find((x) => x.id === item.productId),
                    options = p?.packageOptions || [];
                  return (
                    <article className="workspace-section" key={item.productId}>
                      <h3>{p ? productName(p, lang) : item.productId}</h3>
                      {!p && (
                        <p role="alert">
                          {translate(lang, "new-inquiry-page-forms:thisProductIsUnavailableRemoveItOrReload")}
                        </p>
                      )}
                      <button
                        type="button"
                        className="text-link"
                        onClick={() => selectProducts(items.filter((line) => line !== item).map(({ productId }) => productId))}
                      >
                        {translate(lang, "new-inquiry-page-forms:removeProduct")}
                      </button>
                      <SelectField
                        label={translate(lang, "new-inquiry-page-forms:packageOption")}
                        value={
                          item.packageId ||
                          (!packageChoice[item.productId] && options.length ? "__choose" : "")
                        }
                        onChange={(e) => {
                          setPackageChoice({ ...packageChoice, [item.productId]: true });
                          update(item.productId, {
                            packageId: e.target.value || null,
                            quantity: e.target.value ? 1 : null,
                            unit: e.target.value ? "packages" : null,
                          });
                        }}
                      >
                        {!!options.length && (
                          <option value="__choose" disabled>
                            {translate(lang, "new-inquiry-page-forms:chooseTheRequiredPackage")}
                          </option>
                        )}
                        <option value="">
                          {translate(lang, "new-inquiry-page-forms:discussPackagingWithSales")}
                        </option>
                        {item.packageId && !options.some((o) => o.id === item.packageId) && (
                          <option value={item.packageId}>
                            {translate(lang, "new-inquiry-page-forms:savedOptionUnavailableChooseAgain")}
                          </option>
                        )}
                        {options.map((o) => (
                          <option key={o.id} value={o.id}>
                            {o.label}
                          </option>
                        ))}
                      </SelectField>
                      <div className="quantity-row">
                        <TextField
                          label={
                            item.packageId
                              ? translate(lang, "new-inquiry-page-forms:numberOfPackages")
                              : translate(lang, "new-inquiry-page-forms:requestedAmountOptionalWithRequirements")
                          }
                          type="number"
                          min={item.packageId ? 1 : 0.001}
                          max={item.packageId ? 100000 : 1000000}
                          step={item.packageId ? 1 : 0.001}
                          required={!!item.packageId}
                          error={
                            error &&
                            item.packageId &&
                            (!Number.isInteger(item.quantity) ||
                              item.quantity! < 1 ||
                              item.quantity! > 100000)
                              ? translate(lang, "new-inquiry-page-forms:enterAWholeCountFrom1To100000")
                              : undefined
                          }
                          value={item.quantity ?? ""}
                          onChange={(e) =>
                            update(item.productId, {
                              quantity: e.target.value === "" ? null : Number(e.target.value),
                              unit: item.packageId
                                ? "packages"
                                : e.target.value
                                  ? item.unit || "kg"
                                  : null,
                            })
                          }
                        />
                        {item.packageId ? (
                          <p>{translate(lang, "new-inquiry-page-forms:unitPackage")}</p>
                        ) : (
                          <SelectField
                            label={translate(lang, "new-inquiry-page-forms:unit")}
                            value={item.unit || "kg"}
                            onChange={(e) =>
                              update(item.productId, {
                                unit: e.target.value as "kg" | "L",
                              })
                            }
                          >
                            <option value="kg">{translate(lang, "new-inquiry-page-forms:kg")}</option>
                            <option value="L">{translate(lang, "new-inquiry-page-forms:l")}</option>
                          </SelectField>
                        )}
                      </div>
                      <TextAreaField
                        label={translate(lang, "new-inquiry-page-forms:packagingRequirements")}
                        maxLength={1000}
                        required={!item.packageId && item.quantity == null}
                        error={
                          error &&
                          !item.packageId &&
                          item.quantity == null &&
                          !item.requirements.trim()
                            ? translate(lang, "new-inquiry-page-forms:describePackagingRequirementsOrEnterAnAmountAnd")
                            : undefined
                        }
                        value={item.requirements}
                        onChange={(e) => update(item.productId, { requirements: e.target.value })}
                      />
                    </article>
                  );
                })}
              </div>
              <details className="inquiry-edit-products">
                <summary>{translate(lang, "new-inquiry-page-forms:editSelectedProducts")}</summary>
                <InquiryProductSelector products={catalog.data} ids={items.map(({ productId }) => productId)}
                  change={selectProducts} lang={lang} />
              </details>
            </>
          )}
          {step === 2 && (
            <div className="form-grid">
              <SelectField
                label={translate(lang, "new-inquiry-page-forms:customerType")}
                value={fields.kind}
                onChange={(e) => set("kind", e.target.value)}
              >
                <option value="individual">{translate(lang, "new-inquiry-page-forms:individual")}</option>
                <option value="company">{translate(lang, "new-inquiry-page-forms:company")}</option>
              </SelectField>
              <TextField
                label={translate(lang, "new-inquiry-page-forms:fullName")}
                required
                maxLength={100}
                value={fields.name}
                onChange={(e) => set("name", e.target.value)}
              />
              {fields.kind === "company" && (
                <TextField
                  label={translate(lang, "new-inquiry-page-forms:companyName")}
                  required
                  maxLength={150}
                  value={fields.company}
                  onChange={(e) => set("company", e.target.value)}
                />
              )}
              <TextField
                label={translate(lang, "new-inquiry-page-forms:destinationCountryAndCity")}
                required
                maxLength={200}
                value={fields.destination}
                onChange={(e) => set("destination", e.target.value)}
              />
              <TextField
                label={translate(lang, "new-inquiry-page-forms:accountEmail")}
                value={record.contactEmail}
                disabled
              />
              <TextField
                label={translate(lang, "new-inquiry-page-forms:phoneOptional")}
                maxLength={40}
                value={fields.phone}
                onChange={(e) => set("phone", e.target.value)}
              />
              <TextAreaField
                label={translate(lang, "new-inquiry-page-forms:notesOptional")}
                maxLength={3000}
                value={fields.notes}
                onChange={(e) => set("notes", e.target.value)}
              />
            </div>
          )}
          {step === 3 && (
            <>
              <div className="review-items">
                {record.items.map((item) => {
                  const p = products.find((p) => p.id === item.productId);
                  return (
                    <article key={item.productId}>
                      <div>
                        <h3>{p ? productName(p, lang) : item.productId}</h3>
                        <p>
                          {item.packageId
                            ? p?.packageOptions?.find((o) => o.id === item.packageId)?.label ||
                              translate(lang, "new-inquiry-page-forms:packageUnavailableReturnToProductsAndChoose")
                            : translate(lang, "new-inquiry-page-forms:discussPackagingWithSales")}
                        </p>
                        <p>{item.requirements}</p>
                      </div>
                      <strong>
                        {item.quantity}{" "}
                        {item.unit === "packages"
                          ? translate(lang, "new-inquiry-page-forms:packages")
                          : item.unit === "L"
                            ? translate(lang, "new-inquiry-page-forms:l")
                            : item.unit === "kg"
                              ? translate(lang, "new-inquiry-page-forms:kg")
                              : ""}
                      </strong>
                    </article>
                  );
                })}
              </div>
              <div className="review-contact">
                <p>
                  {record.fields.name}
                  <br />
                  {record.fields.company}
                  <br />
                  {record.contactEmail}
                  <br />
                  {record.fields.phone}
                </p>
                <p>
                  {record.fields.destination}
                  <br />
                  {record.fields.notes}
                </p>
              </div>
              <p className="commercial-note">
                {translate(lang, "new-inquiry-page-forms:theCompanyWillReviewYourRequestAndContact")}
              </p>
            </>
          )}
        </fieldset>
        <div className="flow-controls">
          <button
            type="button"
            className="button button-secondary"
            disabled={step === 1 || pending || uncertain}
            onClick={() => {
              setStep(step - 1);
              setError("");
              write.reset();
            }}
          >
            {translate(lang, "new-inquiry-page-forms:back")}
          </button>
          {step < 3 && (
            <>
              <button
                type="button"
                className="button button-secondary"
                disabled={pending || uncertain}
                onClick={() => void save(false)}
              >
                {translate(lang, "new-inquiry-page-forms:saveDraft")}
              </button>
              <button className="button button-primary" disabled={pending || uncertain}>
                {translate(lang, "new-inquiry-page-forms:saveAndContinue")}
              </button>
            </>
          )}
        </div>
      </form>
      {step === 3 && (
        <section className="flow-panel">
          {!auth.session?.user?.emailVerified ? (
            <AppLink
              className="button button-primary"
              go={go}
              href={withLang(
                `/verify-email?returnTo=${encodeURIComponent(`/inquiries/new?draft=${record.id}`)}`,
                lang,
              )}
            >
              {translate(lang, "new-inquiry-page-forms:verifyEmailToContinue")}
            </AppLink>
          ) : (
            <button
              className="button button-primary"
              disabled={pending || uncertain || catalog.isPending || catalog.isError}
              onClick={async () => {
                if (pending || uncertain) return;
                setError("");
                try {
                  const result = await write.mutateAsync({
                    type: "submit",
                    id: record.id,
                    key: submitKey,
                    revision: record.revision,
                  });
                  go(withLang(`/account/inquiries/${result.id}?submitted=1`, lang));
                } catch {
                  setUncertain(true);
                }
              }}
            >
              {pending
                ? translate(lang, "new-inquiry-page-forms:submitting")
                : translate(lang, "new-inquiry-page-forms:submitInquiry")}
            </button>
          )}
          {uncertain && (
            <div role="alert">
              <p>
                {translate(lang, "new-inquiry-page-forms:submissionCouldNotBeConfirmedCheckTheInquiry")}
              </p>
              <button
                className="button button-secondary"
                onClick={async () => {
                  const q = (await reload()) as { data?: Inquiry; error?: unknown };
                  if (q.data && q.data.status !== "draft")
                    go(withLang(`/account/inquiries/${record.id}`, lang));
                  else if (q.data && q.data.revision === record.revision) {
                    setUncertain(false);
                    setNotice(
                      translate(lang, "new-inquiry-page-forms:stillADraftYouCanRetrySubmission"),
                    );
                  } else refresh();
                }}
              >
                {translate(lang, "new-inquiry-page-forms:checkSubmissionResult")}
              </button>
            </div>
          )}
        </section>
      )}
    </main>
  );
}
