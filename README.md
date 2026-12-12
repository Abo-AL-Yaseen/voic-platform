# VOIC Platform

[![VOIC release verification](https://github.com/Abo-AL-Yaseen/voic-platform/actions/workflows/verification.yml/badge.svg?branch=mahmoud)](https://github.com/Abo-AL-Yaseen/voic-platform/actions/workflows/verification.yml)

VOIC is a multilingual food-product discovery and supply-inquiry platform. This repository contains the hackathon and development implementation for local review. The project has no documented production deployment. [Release requirements and operational limits](docs/operations.md)

**نبذة عربية** — يتيح المشروع تصفّح المنتجات ومقارنتها، واستكشاف الوصفات وتعديل مقاديرها، والبحث عن نقاط البيع، وإرسال استفسارات التوريد. يدعم العربية افتراضيًا من اليمين إلى اليسار والإنجليزية والألمانية من اليسار إلى اليمين.

![English VOIC homepage with food and product photography](docs/assets/homepage.jpg)

[Store locator screenshot](docs/assets/store-locator.jpg) · [Arabic Sufra planner screenshot](docs/assets/sufra-planner.jpg)

## Implemented features

| Area | What is available |
| --- | --- |
| Website and catalog | Arabic RTL, English LTR, and German LTR, published product pages, search, filters, comparison, and the guided product chooser. |
| Recipes and Sufra from Nablus | Published recipes with ingredient scaling. The Sufra planner builds a menu and estimates shopping quantities for an occasion, guest count and time budget. It supports sharing links and saving plans in the current browser on the same site origin. Plans are not synchronized with accounts. |
| Points of sale | Interactive MapLibre map, searchable list, product and area filtering, directions and a staff store workspace. Seeded store/product associations are demo assignments, not live inventory. |
| Business inquiries | Customers can manage drafts, submit supply inquiries after email verification and exchange replies with the company. Staff can manage submitted inquiries and keep internal notes. |
| Accounts and staff security | Customer accounts, server-side sessions, email verification and recovery codes, and required TOTP-based MFA for staff. |
| Content management | Drafts and review for products, terms, recipes, structured pages and media. Administrators manage publication, points of sale, employees and audit access. Sales staff manage inquiries. Content editors edit and submit for review. |

## Stack and repository layout

| Path | Purpose |
| --- | --- |
| [`frontend/`](frontend/) | React 19, TypeScript, Vite 8, Tailwind CSS 4, TanStack Query and MapLibre GL JS. |
| [`backend/`](backend/) | NestJS, TypeScript and TypeORM with explicit migrations on native MySQL/InnoDB. |
| [`docs/`](docs/) | Setup, data contracts, roles, verification and operations. |
| [`deploy/`](deploy/) | Example process manager, proxy and environment configuration for a future reviewed deployment. |
| [`.github/workflows/`](.github/workflows/) | GitHub Actions verification with native MySQL and Chrome. |

MySQL is the active runtime. Earlier MongoDB rehearsals are retained in Git history. [Runtime and history](docs/current-state.md)

## Local setup

Use Git with Git LFS, Node.js **22.20.0** and pnpm **10.23.0** to match CI. Native MySQL Server **8.0.44** was used for Windows development. MySQL Workbench is an optional client. Chrome is used by browser tests. Run the following from the repository root. On Linux or macOS, use `pnpm` in place of `pnpm.cmd`.

```powershell
git lfs install
git lfs pull
pnpm.cmd --dir backend install --frozen-lockfile
pnpm.cmd --dir frontend install --frozen-lockfile
```

### Environment and persistent MySQL

If `backend/.env` exists, keep it. On a fresh Windows setup, run these commands from `backend/`. The initializer creates the ignored file from [the example](backend/.env.example). The native helper prompts locally for the existing MySQL administrator password and provisions a dedicated `voic_development` database and `voic_app` account. It refuses existing resources. Run it in an interactive PowerShell terminal.

```powershell
node scripts/init-local-env.mjs
node scripts/init-email-code-key.mjs
node scripts/init-staff-security-env.mjs
pnpm.cmd build
node scripts/setup-native-mysql.mjs
```

The key scripts initialize missing keys and preserve valid existing keys. Keep passwords, keys, staff sessions and captured email private. Use mail capture for local testing. The [frontend example](frontend/.env.example) documents public-only settings and can be left unused with the default Vite proxy.

Migrations are explicit. Startup does not change the schema. From `backend/`, use the authorized schema operator for `pnpm.cmd migration:show` and `pnpm.cmd migration:run`, with the target verified first. The running API account should have no DDL grants. After migration, use the documented insert-only imports in this order. [Database setup and grants](backend/README.md#explicit-migrations)

1. Catalog via `pnpm.cmd catalog:seed`, with its development confirmation. [Catalog setup](backend/README.md#catalog-development-workflow)
2. Published development pages and recipes via `node scripts/import-development-content.mjs`, after building to its expected output directory and setting its development confirmation. [Content import](docs/content-management.md#أوامر-الإعداد-والتحقق)
3. Store records via `node dist/stores/seed-command.js seed`, with `check` for read-only verification. [Store seed and safe reruns](docs/store-locator.md#البيانات-والتشغيل-المحلي)

For the German development migration and repeatable content import, follow the [localization setup](docs/localization.md#existing-development-database).

MySQL data persists across app restarts. Uploaded editorial media is stored separately in the configured media directory. [Backup and restore](docs/operations.md)

### Start and verify

In two terminals at the repository root:

```powershell
# Terminal 1
pnpm.cmd --dir backend build
pnpm.cmd --dir backend start

# Terminal 2
pnpm.cmd --dir frontend dev --host 127.0.0.1 --port 8443 --strictPort
```

- **Website** · [http://127.0.0.1:8443](http://127.0.0.1:8443)
- **API** · `http://127.0.0.1:3000/api/v1`
- **Health** · [Liveness](http://127.0.0.1:3000/api/v1/health/live) checks the process. [Readiness](http://127.0.0.1:3000/api/v1/health/ready) checks MySQL.

In each of `frontend/` and `backend/`, run `pnpm.cmd test`, `pnpm.cmd typecheck` and `pnpm.cmd build`. Run `pnpm.cmd test:e2e` from `frontend/` against an isolated, seeded environment. The browser and real database suites require separate test resources. [Verification workflow](CONTRIBUTING.md#verification)

### Common problems

| Symptom | Check |
| --- | --- |
| Port already in use | Defaults are 8443 for Vite, 3000 for the API and 3306 for MySQL. Identify the existing process first. If you choose another app port, update the corresponding origin, CORS and frontend proxy or `VITE_API_BASE_URL` together. |
| Liveness works, readiness fails | Check native MySQL, the target schema and the app account’s grants. Read the fixed error guidance and use `pnpm.cmd db:check` with the intended local configuration. |
| Broken images or fonts | Run `git lfs pull` and verify Git LFS is installed. |
| Empty catalog, recipes or stores | Check migration status and the relevant development import. Public pages use API responses, so an API failure is shown explicitly. |
| Map tiles unavailable | Check outbound access to OpenFreeMap. The store list and filters still work independently. |

## Limitations and next steps

- Product availability should be confirmed with the store. Some development locations are approximate.
- Real email delivery requires separately configured and verified SMTP. Production staff business writes and production publication require operational approval.
- Production hosting, approved content, network and backup policies remain separate decisions. Orders, payments, live inventory and a standalone staff customer directory are outside the current implementation.

[Documentation index](docs/README.md) · [Contributing](CONTRIBUTING.md)
