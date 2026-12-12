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

## Copy review

Arrange native German review before public release, particularly for preparation wording and the staff and supply inquiry flows. The German privacy text reflects the existing source and requires review by the appropriate legal owner for the intended audience.

## Verification

- The additive migration ran with the development migration operator and in fresh disposable MySQL. The disposable import updated all 35 baseline documents and a repeat added no revisions. The development import updated 33 documents and reports the two editorial exclusions above.
- Development API readiness and published German home and product reads passed. Al-Nabatin displayed `1,7 kg`. German Fish with Vegetables returned 404 while the English recipe remained published.
- Frontend and backend unit suites, type checks and builds passed. Playwright ran 21 German, Arabic and English cases for URL state, catalog, the chooser, comparison, recipes, the planner and store selection. Desktop and mobile German views were inspected.
- Disposable browser verification used a dedicated test customer for German registration, captured email verification, sign-in and inquiry submission. A dedicated administrator enrolled in MFA, previewed a German product draft, requested review and published it. Arabic and English descriptions matched their originals. Inquiry and verification email stayed in local capture.
