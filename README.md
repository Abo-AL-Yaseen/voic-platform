# VOIC frontend

The VOIC web application uses React, TypeScript and Vite. Arabic is the default locale with right-to-left layout. English and German use left-to-right layout.

## Install and build

Use Git LFS, Node.js 22.20.0 and pnpm 10.23.0. Run these commands from the repository root.

```sh
git lfs install
git lfs pull
pnpm install --frozen-lockfile
pnpm test
pnpm typecheck
pnpm build
```

## Run locally

Run `pnpm dev` and open [http://127.0.0.1:8443](http://127.0.0.1:8443). Vite proxies `/api/v1` to `http://127.0.0.1:3000`. API-backed screens need a separately running VOIC API. For another API origin, see [.env.example](.env.example) and the [VOIC setup guide](https://github.com/Abo-AL-Yaseen/voic-platform/blob/mahmoud/README.md#local-setup).

Run `pnpm test:e2e` with Chrome and a VOIC API configured for isolated browser testing.
