# Witness

**Use AI. Keep the skill.**

Witness records every run of your code, explains why it broke from real evidence, and makes sure
you understand the code you ship. Students learn, prepare and build across five tracks: web
development, AI/ML, system design, HFT and low-level, and data analyst.

> Status: early development. The landing page is the first part being built.

## Repository layout

```
witness/
  apps/
    web/            Vite + React + TypeScript: landing page and web app
  packages/         Shared packages (added as the product grows)
  docs/
    adr/            Architecture decision records
  .github/          CI workflows and templates
```

## Getting started

Requirements: Node.js 22 and pnpm 10 (`corepack enable` installs the right pnpm).

```bash
pnpm install
pnpm dev          # start the web app at http://localhost:5173
```

## Scripts

| Command             | What it does                                     |
| ------------------- | ------------------------------------------------ |
| `pnpm dev`          | Start the web app in development mode            |
| `pnpm build`        | Build every package for production               |
| `pnpm lint`         | Lint every package                               |
| `pnpm typecheck`    | Type-check every package                         |
| `pnpm test`         | Run every test suite                             |
| `pnpm format`       | Format the whole repository with Prettier        |

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for branches, commit messages and pull requests.

## License

Copyright (c) 2026 Witness. All rights reserved.
