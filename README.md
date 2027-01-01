# Witness

**AI can write code. Can you?**

Witness helps students learn to code, not to prompt. It records every run of their code, explains why
it broke from real evidence, and makes sure they understand what they ship. Six tracks: full stack, AI
and ML, data analytics, DSA, CS fundamentals and high-frequency trading. Each has courses with labs,
practice, timed tests with a report, and the hiring rounds of the jobs it leads to.

New here? Read [docs/architecture.md](docs/architecture.md) first, then
[CONTRIBUTING.md](CONTRIBUTING.md).

## Repository layout

```
witness/
  apps/
    web/            React + TypeScript: landing page, dashboards, editor, public course pages
    api/            Fastify + PostgreSQL: accounts, progress, grading, Witty
  packages/
    shared/         Types, rules and engines that the browser and the server both use
    content/        Every course, lab, question and problem, with their answers
  deploy/           Dockerfiles for the API and for the runner that runs students' programs
  infra/            Azure, written as code (Bicep), and `deploy.sh`, which sets it all up
  docs/             architecture, authoring, production readiness, decisions (adr/), Imagine Cup
  .github/          CI
```

## Getting started

Requirements: Node.js 22 and pnpm 10 (`corepack enable` installs the right pnpm).

```bash
pnpm install
pnpm dev:all      # database, migrations, API (:8787) and web app (:5173) in one command
```

`pnpm dev:all` needs PostgreSQL 16 on port 5432 (user and password `witness`, database
`witness_dev`); if none is running it starts one with Docker (`docker-compose.yml`). With no mail
service in development, sign-up and password emails print their link in this terminal: open it to
confirm the account. To try the app with no database at all, set `VITE_DEMO=true` and remove
`VITE_AUTH_ENDPOINT` in `apps/web/.env.development`, then run `pnpm dev`.

Python, Java, C++, Go, C# and MySQL tasks are graded by the API with the real toolchains, so install
Python 3 (with django, fastapi, httpx), JDK 21, g++, Go, .NET 8 SDK and MySQL 8 where the API runs.

## Scripts

| Command          | What it does                              |
| ---------------- | ----------------------------------------- |
| `pnpm dev`       | Start the web app in development mode     |
| `pnpm build`     | Build every package for production        |
| `pnpm lint`      | Lint every package                        |
| `pnpm typecheck` | Type-check every package                  |
| `pnpm test`      | Run every test suite                      |
| `pnpm test:e2e`  | Run the browser tests                     |
| `pnpm size`      | Check each page's download size           |
| `pnpm format`    | Format the whole repository with Prettier |

## Configuration

Copy `apps/web/.env.example` to `apps/web/.env` and fill in what you need.

| Variable                     | Used for                                                                                                                  |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `SITE_URL`                   | Canonical URL, social image URLs and `sitemap.xml` at build                                                               |
| `VITE_EARLY_ACCESS_ENDPOINT` | Optional URL that receives early access sign-ups (JSON POST)                                                              |
| `VITE_AUTH_ENDPOINT`         | Optional accounts API: email, college and Google, Microsoft and GitHub sign-in; the routes it needs are in `.env.example` |
| `VITE_VITALS_ENDPOINT`       | Optional URL that receives Core Web Vitals from real visitors                                                             |
| `VITE_ERRORS_ENDPOINT`       | Optional URL that receives error reports from real visitors (JSON beacons, no personal data)                              |
| `VITE_RELEASE`               | Optional name for the deployed build in error reports, such as the commit hash                                            |

Endpoints are read at build time and also go into the Content-Security-Policy, so set them before
`pnpm build`.

## How the landing page is built

`pnpm build` type-checks, builds the client bundle, builds a server bundle, and then
`scripts/prerender.mjs` renders every page to static HTML with SEO tags. It also writes a public page
for each track and each course (`/tracks/…`, `/courses/…`), `robots.txt` and `sitemap.xml`. The result in `apps/web/dist` is fully static and can be served by any static host.

### Deploying to Azure

`infra/deploy.sh` sets up everything and puts the site online; `docs/imagine-cup/deploy.md` says what
it needs and what it costs. After that, `.github/workflows/deploy.yml` deploys each release. Students'
programs run in a container of their own, the runner, whose network lets nothing out.

### Deploying to another host

The build also writes the security headers for the two common static hosts:

- `dist/_headers` for Netlify and Cloudflare Pages
- `dist/staticwebapp.config.json` for Azure Static Web Apps, which also serves `404.html` for
  missing pages

Both set a strict Content-Security-Policy (scripts only from the site plus the hashed theme
script; requests only to the site and the configured endpoints), HSTS, `nosniff`, a referrer
policy, a permissions policy and `Cross-Origin-Opener-Policy`, and cache `/assets/*` for a year.
Pages themselves are not given a long cache, so a new release is picked up at once. On any other
host, copy the headers from `dist/_headers` into its configuration.

If a lazily loaded section's code can't be fetched (a dropped connection, or a release that
removed it while someone had the page open), it is retried, then the page reloads once, and
failing that only that section is replaced with a short note. Keep the previous release's
`/assets/` files for a day after deploying if the host allows it, so open pages never hit a
missing chunk.

### Brand line art

The animated background has three figures, each drawn as if by hand in a loop: traced, held
complete, erased and traced again.

- **Top left:** a twisted trefoil ribbon generated in code (`src/features/line-art/trefoil.ts`).
- **Bottom right and centre:** the ribbon and the contour rings from `apps/web/brand/line-art.pdf`,
  the design source of truth. The contour rings are drawn as strokes. The ribbon keeps its exact
  outlines and is revealed by a pen that travels along the middle of the band, lobe by lobe.

When the artwork changes, replace the PDF and regenerate the data:

```sh
cd apps/web
pip install pymupdf numpy pillow scipy scikit-image
python3 scripts/brand/extract-line-art.py   # writes src/features/line-art/artwork.json
```

With reduced motion the page shows every figure complete and still.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for branches, commit messages and pull requests.

## License

Copyright (c) 2026 Witness. All rights reserved.
