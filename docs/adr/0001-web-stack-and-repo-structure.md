# ADR 0001: Web stack and repository structure

- Status: Accepted
- Date: 2026-12-06

## Context

Witness starts with a public landing page and grows into a web app, a VS Code extension, a Python
recorder and recorders for other languages. The landing page must rank well in search, and the
codebase must stay maintainable as several apps and packages are added.

## Decision

1. **Vite + React + TypeScript** for the web app (`apps/web`), with TypeScript in strict mode.
2. **Prerendered marketing pages.** Public pages are rendered to static HTML at build time and
   hydrated on the client, so search engines and link previews see full content without a server.
   App screens behind sign-in stay client-rendered.
3. **Tailwind CSS v4** with design tokens as CSS variables, so light and dark themes share one
   set of names.
4. **pnpm workspace** with `apps/*` and `packages/*`. Only `apps/web` exists today; the extension,
   recorder and shared packages are added as separate workspace packages when they are built.
5. **Quality gates:** ESLint, Prettier, Vitest with Testing Library, Conventional Commits checked
   by commitlint, and GitHub Actions running lint, typecheck, tests and build on every pull
   request.

## Consequences

- No Node server is needed to serve the landing page; it can be hosted on Azure Static Web Apps.
- Adding server-side features later (accounts, recordings, AI) happens in separate services, not
  in the static site.
- The prerender step is a small build script we own, so it must be covered by tests.
