# History

Closed milestones and standing permissions. Carried forward from
`docs/superpowers/archive/2026-11-29/carry-forward.md` at the kit v8 setup.

## Standing permissions

- Merging (the owner, decision card 2026-11-27 04:32 UTC, confirmed 2026-11-27 13:14 UTC): sessions may merge any
  pull request in Framework, Examples, Editors and Site, lane 3 included, once its required reviews pass and CI is
  green, and report after. Not covered: product choices, money, new accounts, releases and tags, credentials,
  production data, and running fork code on RunPod pods. It never lowers a lane or removes a check.
- The kit v8 setup (the owner, 2026-12-01 15:44 UTC): the owner's request is the standing permission for the setup check
  (first-time setup is lane 2).
- RunPod CI for this repo within the cap below (the owner, the approved roadmap, 2026-11-27). Fork code never
  runs on a pod, even after queueing.
- Stage 0 spike (the owner, decision card 2026-12-01 16:49 UTC): deploy one test room server to the owner's Fly.io
  account, smallest machine, stopped when idle; stop and report if it passes $5 a month. Add one test game to the
  owner's Ruken maker account, for test play only and never sent live, with the room host as its one website.
- Stage 0 spike, more (the owner, decision card 2026-12-01 17:06 UTC): a `FLY_API_TOKEN` Actions secret scoped to the
  one Fly.io app `automata-examples-rooms`, made on the owner's Mac; Ruken's GitHub app installed for this repo only,
  read access. The room server's uptime check waits for its queue item.
- Fly.io room server (recorded 2026-12-01 18:04 UTC): app `automata-examples-rooms` in the owner's personal Fly org
  (account snekprty). First deployed 2026-12-01 17:54 UTC by `deploy.yml` run 46708502459 from `main` 4ffb136: one
  shared-cpu-1x 256 MB machine in ord, auto-stop "stop", min 0, confirmed stopped 18:03:41 UTC. Actions secret
  `FLY_API_TOKEN` (deploy token for that one app, 8760h) set by the owner on the Mac at 17:53 UTC. PRs #27 and #29.
- Stage 0 spike done (recorded 2026-12-01 19:38 UTC): the Ruken test game, PR #38 merged at 0b5f54a, room server on
  the Fly app above. The gamepad and second-device checks are assumed to pass, not tested (owner, 19:31 UTC).

## Budgets

- RunPod: $50 a month for Examples and Editors CI together, $25 each (`ax-ci-*` pods here). Spend is counted
  by a ledger of our own pods; the key cannot read billing.
- Fly.io: one shared examples/test room server on the owner's account, smallest machine, stopped when idle.

## Setup

- 2026-12-01 15:44 UTC: kit v8 installed (claude-md-kit tag `v8`, commit 38d7c37, Base 8, Apps 8). The setup check results follow
  in the setup pull request.
- 2026-12-08 12:13 UTC: kit updated to v18 (claude-md-kit tag `v18`, commit 558b682, Base 18, Apps 12), from the v15
  content it carried; the owner's request (2026-12-08 12:04 UTC, "fetch the latest claude kit, we dropped sonnet").
