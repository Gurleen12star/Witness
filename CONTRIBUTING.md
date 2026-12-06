# Contributing to Witness

## Branches

- `main` is always releasable. Nobody commits to it directly after the initial setup.
- Work on a short-lived branch named by type: `feat/landing-page`, `fix/theme-flash`,
  `chore/upgrade-vite`, `docs/adr-0002`.
- Open a pull request into `main`. CI must pass before merging. Prefer squash merges.

## Commit messages

We use [Conventional Commits](https://www.conventionalcommits.org/). A commit hook checks them.

```
<type>(<scope>): <summary in the imperative, lower case, no full stop>
```

| Type       | Use for                                      |
| ---------- | -------------------------------------------- |
| `feat`     | A new feature                                |
| `fix`      | A bug fix                                    |
| `refactor` | Code change that neither fixes nor adds      |
| `test`     | Adding or fixing tests                       |
| `docs`     | Documentation only                           |
| `chore`    | Tooling, dependencies, configuration         |
| `ci`       | CI workflows                                 |
| `perf`     | Performance improvements                     |
| `style`    | Formatting only, no code change              |

Scopes follow the folder: `web`, `recorder`, `extension`, `ui`, `repo`.

Examples:

```
feat(web): add light and dark theme toggle
fix(web): prevent theme flash on first paint
chore(repo): add commitlint and husky
```

Keep commits small and focused: one logical change per commit.

## Before you push

```bash
pnpm lint && pnpm typecheck && pnpm test && pnpm build
```

The pre-commit hook formats and lints staged files automatically.

## Architecture decisions

Significant decisions are recorded in [docs/adr](docs/adr). Add a new record when you change the
stack, the folder structure or a cross-cutting pattern.
