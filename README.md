# VOIC frontend showcase

Static React and Vite showcase with Arabic, English and German versions. The homepage, catalog, recipes, meal planner, company pages and points of sale load from bundled display content.

## Run or publish

Use Node.js 22.20.0 and pnpm 10.23.0.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

For static hosting, build from the branch root with `pnpm build` and publish `dist`. Leave `VITE_API_BASE_URL` unset for the showcase. The included Netlify and Vercel routing rules support opening pages directly. On another host, configure an SPA fallback to `index.html` for navigation routes.

The build verifies the original VOIC images and fonts. If a checkout provides Git LFS pointers, the build resolves their pinned media files and checks their hashes. A checkout with `git lfs pull` already completed builds from the files on disk. The built site serves the images and fonts with the app.

## Explore the showcase

Start at the homepage, browse products and open a local supply inquiry. The demo customer uses sample contact information. After review and submission, open the demo admin dashboard from the banner and find the submission in the inquiries list. Requests, replies and status changes stay in this browser. The banner switches between the customer and admin views.

The bundled content is drawn from VOIC's reference catalog, company pages, recipes and sample points of sale. It uses public display data and sample accounts. For a separate live VOIC installation, set `VITE_API_BASE_URL` to its API origin before building.
