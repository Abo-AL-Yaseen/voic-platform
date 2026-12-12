# Localization

VOIC supports Arabic (`ar`, RTL), English (`en`, LTR), and German (`de`, LTR). German uses `de-DE` for regional formatting and addresses users formally with “Sie”. Official brand spellings, identifiers, addresses and user content retain their source values.

## Interface and navigation

An explicit `?lang=` controls the current page. The selector stores the choice on this site origin. An unqualified URL uses that preference, with Arabic as the fresh-visit default. An explicit unsupported code resolves to Arabic. Language changes retain the route, search parameters and hash, and browser history restores the prior language.

`frontend/src/locale.ts` declares locale names, directions and formatting locales. Feature JSON in `frontend/src/locales/` supplies typed i18next messages. Keep entire phrases together and format numbers and units with Intl. Catalog and content query keys include the requested language. Staff editors fetch full authorized revision bodies for editing all locales in the same document.

The React SPA sets metadata after loading content. Alternate URLs use the configured HTTPS public origin and the known published locale set. Arabic is the x-default when available. Indexing still requires the existing explicit production opt-in. Validate rendering and crawlability separately before enabling indexing.

- [W3C language declarations](https://www.w3.org/International/questions/qa-html-language-declarations.en)
- [i18next translation guidance](https://www.i18next.com/principles/best-practices)
- [Google localized versions guidance](https://developers.google.com/search/docs/specialty/international/localized-versions)

## Editorial content

German product prose uses the existing catalog translation rows. Term, package and media labels use nullable German columns. The CMS revision model stores German alongside Arabic and English. Existing drafts can save without German and retain their Arabic and English publication eligibility.

German product availability requires a published name, description, category and use labels. Numeric packages use German decimal formatting, and editor-entered German labels take precedence. Recipes require a German title, description, ingredients and matching preparation steps. Structured pages require German text and row translations. An unavailable product retains identity and locale availability. Untranslated recipes and pages are omitted from German listings and return 404 for direct German API requests. The interface displays a localized unavailable state.

Editors can save German fields and request review. Authorized publishers use the same publication controls as before. German ingredient prose shares the existing product ingredient approval gate.

Verification and recovery messages use the locale requested when a code is issued. Resending retains that locale. Inquiry notifications use the inquiry’s persisted locale, including staff copies about that inquiry. Existing records keep their saved locale. An email-code request without a locale defaults to Arabic.

Staff invitations issued or resent from the German workspace use German email copy and open the German acceptance form. Staff editorial searches include German product and recipe names, taxonomy labels and media alt text.

## Existing development database

Use an interactive terminal in `backend/`. Build the backend, then run the additive migration. The helper prompts for the existing MySQL migration password locally. It verifies the VOIC loopback target and requires the German migration to be the only pending migration.

```powershell
pnpm.cmd build
node scripts/migrate-german-local.mjs
node scripts/import-german-development.mjs
```

The last command previews the import. Review the reported keys, then apply eligible translations.

```powershell
$env:CONFIRM_GERMAN_CONTENT = 'yes'
node scripts/import-german-development.mjs --apply
Remove-Item Env:CONFIRM_GERMAN_CONTENT
```

The command checks source text and adds a revision for each eligible development document. It retains prior revisions and skips archived, unpublished, diverged or reviewed material. Exit code 2 reports conflicts. Eligible records can still update during that run. A repeat reports already imported documents as unchanged. On a fresh development installation, run this after the standard catalog and content imports. Production publication follows the staff approval workflow.

The development import updated 33 documents. `products:aseel` was unpublished, and `recipes:fish-with-vegetables` had a pending review. Their German baseline translations remain available for editorial use. The import preserved the existing publication and review states. A follow-up refined the German cooking instructions for the three eligible recipes after checking the ingredient names and steps against the source. It matched the prior German values before adding new revisions.

## Production crawlability and release requirements

The initial HTML is a shared React shell. The route’s content, language, title, description, canonical URL and reciprocal language links depend on JavaScript and, for editorial pages, successful published API calls. A browser DOM check demonstrates what that browser rendered. It cannot establish what a crawler indexed. The example proxy also rewrites frontend paths to the shell, so a missing route or unavailable locale can return HTTP 200 at the page URL even when the content API returns 404. This can produce a soft 404. [Google’s JavaScript SEO guide](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics)

The current default build emits a `noindex, nofollow` meta tag and a blocking `robots.txt`. The uninstalled proxy example also sends an `X-Robots-Tag` noindex header. Crawlers need an allowed fetch to see a page’s noindex directive. Keep staging behind access controls. Preserve the current gates until publication and indexing are explicitly approved. [Google’s noindex guidance](https://developers.google.com/search/docs/crawling-indexing/block-indexing)

Before requesting indexing approval:

1. Confirm the approved HTTPS origin and inventory the approved, actually published versions of each route. Keep untranslated entries and private routes out of language alternates and any sitemap.
2. Make the initial production response verifiable. Prefer server rendering or prerendering for published locale variants, with translated HTML and metadata in the first response. Return meaningful HTTP status codes for missing routes and locale variants. Keep private, preview and unavailable URLs on a route-specific noindex policy.
3. Test representative Arabic, English and German direct URLs in a release-like environment without a stored locale preference. Compare raw HTTP with the JavaScript-rendered page. Verify localized titles, visible content, status, self-canonical URLs, reciprocal self-inclusive `hreflang`, x-default and any sitemap entries. Check that the required scripts, styles and published API reads are reachable, and that a failed content read cannot expose private data or an indexable empty page. [Google’s localized versions guidance](https://developers.google.com/search/docs/specialty/international/localized-versions)
4. At the approved rollout, coordinate the build setting, robots directives and proxy headers for eligible public routes. Use the approved host only. After rollout, check live and indexed inspection results on the verified property and address rendering, indexing and soft-404 discrepancies before broadening coverage.

## Copy review

- **Pending native-speaker review** for German copy before public release, especially preparation wording, staff workflows and supply inquiries.
- **Pending legal review** of the German privacy text by the appropriate legal owner for the intended audience.

## Verification

- The additive migration ran with the development migration operator and in fresh disposable MySQL. The disposable import updated all 35 baseline documents and a repeat added no revisions. The development import updated 33 documents and reports the two editorial exclusions above.
- Development API readiness and published German home and product reads passed. Al-Nabatin displayed `1,7 kg`. German Fish with Vegetables returned 404 while the English recipe remained published.
- Frontend and backend unit suites, type checks and builds passed. Playwright ran 21 German, Arabic and English cases for URL state, catalog, the chooser, comparison, recipes, the planner and store selection. Desktop and mobile German views were inspected.
- Disposable browser verification used a dedicated test customer for German registration, captured email verification, sign-in and inquiry submission. A dedicated administrator enrolled in MFA, previewed a German product draft, requested review and published it. Arabic and English descriptions matched their originals. Inquiry and verification email stayed in local capture.

### Follow-up verification

- Chrome and disposable MySQL verified the German password-recovery email, invalid, expired and reused codes, password confirmation, reset, revocation of the prior session and sign-in with the new password. The old password was rejected. The expiry case aged only the synthetic challenge.
- Dedicated administrator, sales and content editor accounts verified German role access and denials; MFA enrollment and a recovery-code challenge; employee invitations, acceptance and account actions; audit filters and empty results; store validation and management; sales dashboard, inquiry list and detail, and the disconnected customer directory; and editorial lists, editors and previews for products, categories, uses, recipes and page content. Desktop and narrow views were checked, along with dialog focus and dismissal. Injected transient errors in audit and editorial reads verified localized feedback and recovery.
- A synthetic image verified media upload validation and invalid-file feedback, search and edits using German alt text, dialog focus and deletion. German-only terms found product, recipe, category and use records in staff searches.
- The sales workflow verified German empty-message validation, an internal note, a status change and the cancel and confirm paths for closing an inquiry.
- Read-only development snapshots matched before and after verification. Al-Aseel remains unpublished. Fish with Vegetables retains its pending review and existing publication. The German API returned 404 for both records, and the English fish recipe returned 200.
- Backend and frontend type checks, builds and 58 unit tests passed. Of 42 selected Playwright cases, 37 passed on the first run and five passed on focused reruns. Two needed test fixes for recipe image and mobile navigation locators. Three passed without further changes to those tests.
- The default local build produced a shared HTML shell with no initial route content, canonical or alternate links, plus noindex/nofollow and blocking robots directives. Verification used local environments only.
