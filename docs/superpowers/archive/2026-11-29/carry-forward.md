# Carry forward (AutomataFrameworkExamples)

What the new setup needs from the old one, written when the old workflow was cleared on 2026-11-29 (Stage 0 of
the roadmap). Everything else from the old workflow is in this folder, or in git: the old rules, skills, hooks,
workflows and RunPod gate are at `1e7df06` (`git show 1e7df06:.github/workflows/gpu.yml`,
`git show 1e7df06:scripts/gpu/gate.ts`, and so on).

## Standing permissions

- Merging (the owner, decision card 2026-11-27 04:32 UTC): sessions may merge any pull request in Framework,
  Examples, Editors and Site, lane 3 included, once its required reviews pass and CI is green, and report after.
  Fork code never runs on a pod, even after queueing. Not covered: product choices, money, new accounts, releases and
  tags, credentials.
- RunPod CI for this repo within the slice 0 cap (the owner, the approved roadmap, 2026-11-27).

## Budgets

- RunPod: $50 a month for Examples and Editors CI together, split $25 for Examples (`ax-ci-*` pods) and $25 for
  Editors (`ae-ci-*` pods). The RunPod key cannot read billing or the GPU catalog, so spend was counted by a ledger of
  our own pods, not from RunPod's bill.
- The old GPU pick: cheapest NVIDIA card under $3 an hour, skipping cards with no stock.
- GitHub's runners: free (public repo).

## Keys and settings (names only, no values)

- Actions secrets: `RUNPOD_API_KEY` (pods read and write only), `EXAMPLES_CI_APP_KEY` (this repo's own GitHub App,
  for just-in-time runners), `PRIVATE_NAMES` (the private-name check).
- Actions variables: `EXAMPLES_CI_APP_ID`, and one ledger variable per running pod folded into a monthly total.
- Branch protection: the old setup asked for a `main` ruleset requiring `gate` and `private-names`, no force-push or
  delete, the merge queue with merge commits, and a fork pull request approval policy
  (`setup/examples-slice0.sh` in the project's files). Repo settings read 2026-11-27: auto-merge on, merged branches
  deleted, squash and rebase merges off.
- With `gpu.yml` gone, nothing sweeps stray `ax-ci-*` pods any more (it ran at :07 and :37 each hour). The RunPod
  console, or `GET https://rest.runpod.io/v1/pods`, shows any left running.

## Checks kept for the new CI

These scripts stay in `scripts/` with their tests in `tests/scripts/`, for the new CI to call:

- `check-private-names.ts`: no private name in this public repo (needs `PRIVATE_NAMES`).
- `check-content-license.ts`: every sample-game content folder carries its `CONTENT-LICENSE.md`.
- `check-commit-authors.ts`: every commit authored by McThayDT.
- The examples harness (`pnpm check:games`, `pnpm build:games`, `pnpm newcomer`). `harness/ready.ts` still draws
  with Vulkan when it finds a GPU.

## Known flaky tests

- None recorded.
