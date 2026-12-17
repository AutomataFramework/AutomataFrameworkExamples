# Working in Examples

## Local verification

Local checks are approved. Use Node 24, pnpm 10 and Bun from the repository root.

- [ ] Install with `pnpm install --frozen-lockfile`.
- [ ] Run `pnpm lint`, `pnpm typecheck` and `pnpm test` for PRs and `pnpm check:games` on main.
- [ ] Both run `node scripts/check-content-license.ts`, `pnpm build:games`, `pnpm build:splat` and `pnpm check:ruken`.
- [ ] On main run `pnpm harness` once, including Ruken against the local stand-in.
  For focused local play after building, use `pnpm harness --case <id>`.
- [ ] For workflow changes run `actionlint` and verify gate outcomes for PRs and main.
- [ ] Run `git diff --check`, inspect staged changes and report what passed, failed or could not run.

## Routing

Use global pstack (`poteto-mode`) for multi-file changes, shared signatures, design, architecture, unknown-cause bugs
and performance work. Global model preferences override pstack defaults. Verify trivial edits directly on the real artifact.

- Neon orchestrates and reviews code independently. Astra implements code.
- Opus designs visuals and reviews all designs, including multi-screen flows.
- Fable asks design questions before writing specs and designs new multi-screen flows.

## Never Block on the Human

Follow the [Framework queue](https://github.com/AutomataFramework/AutomataFramework/blob/main/docs/queue.md)
for order and the [Examples queue](docs/queue.md) for scope. Follow [owner rules](docs/owner-rules.md) unless superseded.

- Get owner approval for new product direction. Show UI mockups at real device sizes for approval before building.
- Capture real browser screenshots on a small phone, tablet and computer in all supported orientations.
  Always show them inline and record missing device checks.
- Ask before changing dependencies, workflows, protections or accounts, spending money or writing real data.
- Get explicit approval for releases, tags and production deployments.
- Finish routine, reversible work. If blocked, give evidence and the smallest decision needed. Continue independent work.

## Implementation

- Keep changes focused. Agree on observable results, trace callers, test changed behavior and review the diff.
- Use full words in names. Keep components, services and utilities inside the feature that uses them.
- Inject clocks and random seeds for replay. Never weaken or skip tests to pass a build.

## Game development

- Keep examples small, separate and playable. Each shows one thing. Update its README, content notices,
  [feature map](docs/superpowers/features.md) and Site preview.
- Build a playable slice first. Check art direction and visual hierarchy against approved mockups before expanding.
- Design for touch first. Support gamepad, keyboard, mouse and trackpad in menus and gameplay.
- Set a frame-time budget and measure it on real target hardware. Emulation cannot establish device performance.
- Never run fork code on a GPU pod. Review the full diff before copying fork changes.

## Delivery

- Work on a branch. Run fast checks before pushing. Never push to main, force-push or bypass protection.
- Require the fast PR gate and separate fail-closed `commit-authors` and `private-names` checks.
- Link and play the current PR commit’s preview behind Cloudflare Access. Resolve review findings.
- Follow [REVIEW.md](REVIEW.md). Merge green, reviewed PRs with a merge commit (`--merge`). Never use `--admin`.
- Run heavy rendering and the full playtest suite once per push to main. Investigate failures immediately.

## Identity and privacy

- On owner work use `McThayDT <107786093+mcthaydt@users.noreply.github.com>` as author and committer.
  Preserve other contributors’ identities. Include a truthful `Checked:` trailer. Omit tool credits.
- Keep private names, private projects, credentials and session links out of tracked files, logs, commits and PRs.
- End owner PR descriptions with `Requested by **McThayDT**`. Preserve the `<!-- automata-preview-link -->`
  workflow link unchanged. Verify both, commit identity and PR text after every edit.

## Learning

- Apply `principle-encode-lessons-in-structure` to repeated mistakes with tests, lint, scripts or short review rules.
- Run a short `reflect` pass at each milestone and record durable lessons in the playbook or docs.
