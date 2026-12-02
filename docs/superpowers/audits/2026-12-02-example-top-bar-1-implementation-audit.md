Current task: review of Examples #62 (top bar and Click to try in every example), round 1.
Last commit: examined 98ffd13 (2026-12-02 14:33 UTC).
Next step: none on a pass; recheck only a fix diff if the builder sends one.
Open decisions: none.

# Examples #62, implementation audit 1

**98ffd13 PASS** (0 important, 4 nits)

Reviewer: Fable 5.2, medium. Lane 2 (`harness/`, root `package.json`, lockfile). `REVIEW.md` and the feature map
were read from `main` (d7883eb). The owner's ask (2026-12-02 13:05 UTC): a header banner with the name on the
left and quick actions (full screen, mute, GitHub), and no autoplay: the first frame dimmed with click to try.

## What ran, at 98ffd13

- `bun check`: no type errors in 79 files. `pnpm lint`: clean. `pnpm test`: 187 pass, 0 fail (25 files).
- CI on 98ffd13 (run 46902071612): gate, games, checks, ruken, static, rules, plan, commit-authors, private-names
  and preview all success. An earlier run on the same commit was cancelled when the second started; its failed
  gate is that cancelled run.
- Not run by me: `pnpm build:games` and the harness pieces on this machine. CI's `games` and `checks` ran them.
- The live preview (https://pr-62-automata-examples-preview.ruken-beta.workers.dev, built from 98ffd13 per the
  bot comment) driven in Chromium (SwiftShader) at small phone 375x667, tablet 820x1180 (both touch) and
  computer 1440x900. Emulated sizes and touch, not real devices: real phone and tablet are assumed to pass, not
  tested. Screens and logs: project files `audits/top-bar-screens-98ffd13/` (`log.json`, `extras-log*.json`).

## Acceptance criteria

1. Page files: PASS. All 3 hold `topBar.source` for their own folder and `pressToStart: true`;
   `tests/harness/frame.test.ts` passes and reads the page file through `automata.json`, so a new example
   without them fails.
2. Waits, then plays after one press: PASS, on all 3 examples at all 3 sizes (table below).
3. Other harness cases press the cover first: PASS in CI (`games`, `checks`). `pressToTry` returns at once when
   nothing waits, so the splat spike and Ruken are untouched.
4. `automata check`, typecheck, lint, unit tests: PASS (above, and CI `static`).

## Reaches

Graphify (index at c013779): `openGame` has one caller, `play()` in `harness/run.ts`, which the body covers as
"every harness case through `openGame`". `pressToTry` is new; a search of the tree at 98ffd13 finds its three
callers (`openGame`, `core/debug-window-opens`, `core/moves-by-pad`), all named in the body. No caller left out.

## Feature map

The new case `core/window-waits-for-click-to-try` has its row and sits in piece 1. Every journey on the map
still has its case. Tests changed on purpose are named in the body with why; both changes only add the press a
person now makes.

## The walk on the live preview

Each row was seen at small phone, tablet and computer.

| Step | Open a window | Page around the game | Move with anything |
| --- | --- | --- | --- |
| Opens dimmed under "Click to try" ("Tap to try" with touch), bar above | PASS | PASS | PASS |
| Nothing moves while it waits: tick 0 and the same picture 1.5 s apart | PASS | PASS | PASS |
| One click or tap removes the cover and the example goes on | PASS | PASS | PASS |
| In play, seen 0.5 s and 3.5 s after: ticks and seconds count | 56 to 239, 0 s to 3 s | 66 to 250, 1 s to 4 s | 67 to 250 |
| "See the code" address ends in its own folder; GitHub answers 200 | PASS | PASS | PASS |
| Mute turns on and off (`aria-pressed`) | PASS | PASS | PASS |
| Full screen fills the screen, the button turns to "Leave full screen", and back | PASS | PASS | PASS |
| No two bar controls overlap; the bar does not cover the picture or the cover | PASS | PASS | PASS |
| No page errors | PASS | PASS | PASS |

Measured: bar 52 px tall; buttons 44 px tall, 44 px wide or more; the picture and the cover start at 52 px or
below at every size. On the small phone the buttons show icons only; from 720 px wide they carry their words.

More, at computer size:

- Keyboard alone: with nothing focused, Space or Enter starts the example; arrows, Escape and C do nothing while
  it waits. Enter on the focused cover starts it and focus lands on "New game"; a second Enter plays and the
  right arrow moves the square 144 px.
- Gamepad alone: a stand-in pad's A starts the waiting example (`waiting` true to false, menu shows).
- Mute while waiting mutes and does not start the example.
- Mute is the game's own: the bar's Mute turns the Sound screen's "Mute all sound" on and off, the Sound
  screen's switch turns the bar's button on, and it is still on after the page opens again.
- Keys still reach the game after a click on the bar: after Mute, two presses of Space change the colour twice
  and Mute stays as it was; after Full screen, the right arrow moves the square 120 px and Space changes the
  colour without leaving full screen.
- Remaps unaffected: Controls moves "Change colour" from Space to C; C changes the colour once and Space not at
  all; "Put the controls back" returns it to Space. The page opened again waits under the cover as before.
- Spanish: after Español, the bar reads "Pantalla completa", "Silenciar", "Ver el código", and the page opened
  again waits under "Haz clic para probar".
- `?debug`: the debug window opens at 52 px, under the bar, not over it.
- The tablet's on-screen button reads "C" on `main`'s preview too; this change does not touch it.

## Findings

No Important finding.

UNIT: the bar's name, small phone. TAG: Nit. REQUIREMENT: the drunk-grandma test (nothing that needs
explaining). REASON: at 375 px "The page around the game" is cut to "The page around th…". EVIDENCE:
`page-around-the-game-small-phone-1-waiting.png`; the heading is 183 px wide and its words are wider. EXPECTED:
the whole name shows, or a shorter name. FIX: a Framework change to the bar (smaller words or two lines under
400 px); nothing in this pull request.

UNIT: the bar's name, Spanish. TAG: Nit. REQUIREMENT: English and Spanish. REASON: after Español the bar's
buttons are in Spanish but its name stays "The page around the game", while the menu says "La página alrededor
del juego". EVIDENCE: `extra-spanish-1-menu.png`, `extras-log.json` (Spanish). EXPECTED: the bar shows the
game's name in the picked language. FIX: Framework, where the bar reads the name; nothing in this pull request.

UNIT: `harness/ready.ts`, the comment on `pressToTry`. TAG: Nit. REQUIREMENT: none. REASON: it says a case
that checks the cover "opens with `page.goto`", but the one such case uses `page.reload()`. EVIDENCE:
`harness/cases/core/open-a-window.ts`, `await page.reload()`. EXPECTED: the comment matches. FIX: one word in
`harness/ready.ts` when that file is next touched.

UNIT: Tab order while waiting. TAG: Nit. REQUIREMENT: one main action per screen. REASON: the first Tab lands
on Full screen, then Mute, then See the code; the cover, the one main action, comes last. Space or Enter starts
it without any Tab, so nobody is stuck. EVIDENCE: `extras-log.json` (keyboardOnly, tabOrder). EXPECTED: the
cover is first. FIX: Framework; nothing in this pull request.

## For later, not this pull request

The body says the site's "Running. Try it." line changes in a Site pull request after this merges (Site #161).
Full screen from inside the site's frame needs the frame to allow it; that is checked in the Site review.
