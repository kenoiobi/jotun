# Atomic commits

Prefer **one logical change per commit**. Reviewers (and future you) should understand the *why* from the subject alone.

## Subject line

```
<type>(<scope>): <imperative summary>
```

| Type | Use for |
|------|---------|
| `feat` | User-facing capability |
| `fix` | Bug fix |
| `chore` | Tooling, deps, docker, ignore files, renames |
| `docs` | README, PLAN, comments-only |
| `refactor` | Behavior-preserving code move/cleanup |
| `test` | Tests only |

**Scopes** (monorepo): `api`, `web`, `deploy`, or omit for cross-cutting root changes.

Examples:

- `feat(api): cache yt-dlp search results`
- `fix(web): restore queue after refresh`
- `chore: point compose at apps/api and apps/web`
- `docs: explain atomic commit conventions`

## What “atomic” means here

1. **One reason to change** — don’t mix a feature with unrelated formatting or a docker tweak.
2. **Buildable/runnable** — each commit should leave the tree in a coherent state (paths match, env examples updated with the code that needs them).
3. **Split by layer when the story is separate** — API endpoint in one commit, web UI that consumes it in the next (or a single `feat` if they are useless alone).
4. **Mechanical moves first** — `git mv` / renames alone, then a follow-up that edits paths/imports.
5. **No secrets** — never commit `.env`; update `.env.example` in the same commit that introduces a new variable.

## Before you commit

```bash
git status
git diff          # unstaged
git diff --cached # what will land
```

Ask: *Could I revert this commit alone without breaking an unrelated change?* If no, split further.

## Monorepo tips

- Touching only `apps/api/**` → scope `api`.
- Compose / `run.sh` / root env → `chore` or `deploy` at root (no scope or `deploy`).
- Prefer small PR-sized sequences of atomic commits over one mega-commit titled “wip”.
