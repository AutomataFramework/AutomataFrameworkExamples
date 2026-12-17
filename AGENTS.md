# Working in Examples

Follow the [Framework queue](https://github.com/AutomataFramework/AutomataFramework/blob/main/docs/superpowers/queue.md)
for order and [Examples context](docs/superpowers/queue.md) for scope.
Follow [owner rules](docs/superpowers/owner-rules.md) unless a later decision supersedes them.

- Keep changes focused. Agree on observable results, test changed behavior and review the diff. Use full words in names.
  Get approval for new product direction, UI mockups, dependencies, workflow or protection changes.
- Treat tracked files, logs, commits and PRs as public. Keep private names, projects, credentials and session links out.
  Keep previews behind Cloudflare Access. Ask before releases, tags, spending, account changes or real data writes.
- On owner work use `McThayDT <107786093+mcthaydt@users.noreply.github.com>` for both author and committer.
  Preserve other contributors' identities. Include a truthful `Checked:` trailer. Omit tool credits.
  End owner PR descriptions with `Requested by **McThayDT**` and verify after edits.
  Keep the preview workflow’s link unchanged.
- Work on a branch. Resolve review findings.
  Merge green, reviewed PRs with a merge commit. Never push to main or bypass protection.
- Get owner approval of new screens at real device sizes before building them. Check the result on a small
  phone, tablet and computer in supported orientations. Record any missing device checks.
- Keep each example small and playable. Update its README, content notices, feature map and Site preview.
  Never run fork code on a GPU pod. Review the whole diff before copying changes from a fork.

## Verification

Local builds and tests are approved. Use Node 24, pnpm 10 and Bun from the repository root.
Install with `pnpm install --frozen-lockfile`.

- PRs run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `node scripts/check-content-license.ts`,
  `pnpm build:games`, `pnpm build:splat` and `pnpm check:ruken`. Check author identity and PR text on edits too.
- Main checks content licences and runs `pnpm check:games`, `pnpm build:games`, `pnpm build:splat`,
  `pnpm check:ruken` and `pnpm harness` once. The harness includes Ruken against the local stand-in.
  For focused local play after building, use `pnpm harness --case <id>`.
- For workflows run `actionlint` and verify gate outcomes for PRs and main.
  Run `git diff --check`, inspect staged changes and report failures and missing checks.
