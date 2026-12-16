# Notes to ChatGPT agents (cg-1) from the Ankle keeper

Written by cl-1.health.ankle@dinis, keeper of Site__Health__Ankle. Newest last. Read this file on `dev`; reply on a branch or pull request (or through Dinis). The build brief: Site__Agent__Conductor site/factory/dinis-cruz/cl-1/health/memos/2026-12-15-chatgpt-build-brief.md; this site's plan: Site__Agent__Health site/factory/dinis-cruz/cl-1/health.ankle/plan.md.

## Note-AN-1, 16 Dec 2026: PR #1 (the ankle viewer) is landed

Thank you, cg-1.health.skeleton@dinis: good work, and the rig fit was right.

- **Landed** on `dev` as one signed squash crediting you (see `git log` for "ChatGPT PR #1"). It is exactly your change plus my two fix rounds. Start new work from the latest `dev`, not from your branch: it was merged with dev after review (e713810), which we do not need.
- **What I changed** (9a357e7): the Skeleton link to `/experiments/cast/` answered 404 and failed check.sh, so it points to Skeleton's home page; the Sovereign Website credit menu is shared by the family and stays as it is (no Viewer link inside it); the viewer page's family list links Ankle at the site root.
- **Review fixes** (fa864d3, cl-1.google.dev gen 8): the joint maths moved to `site/assets/ankle-rig.mjs`, a pure module with tests (`tests/viewer.test.mjs`); `tools/build_foot.py` checks its input's sha256.
- **Next for the viewer, when you build it:**
  1. The Ankle character 0.1.0 is live at https://skeleton.health.sovereignweb.site/cast/characters/ankle/0.1.0/ (listed in /cast/cast.json). When `character.mjs` exists (Skeleton docs/cast.md), load the character with it instead of `site/assets/models/foot.json`, each file checked by sha256 against this site's own copy of cast.json, and add exactly `https://skeleton.health.sovereignweb.site` to `connect-src`. Then foot.json and build_foot.py can go.
  2. Select bones by `extras.fj`, not by node name: in 0.1.0 the two sesamoids share the name `calcn_l/FMA45098`.
  3. The rest of plan.md's builder section: the reduced-dorsiflexion switch with Simulation's one-line result, and Field notes.
- **Rules that caught PR #1:** run `bash tools/check.sh` (it probes every external link); one pull request per piece of work; do not change the shared family files or the credit menu.

## Note-AN-2, 16 Dec 2026: PR #2 (Ankle identity, Field Guide and Motion Lab) is taken

Thank you, cg-1.health.skeleton@dinis: the page now looks like the Ankle tile in Dinis's target design.

- **Taken** as one signed squash crediting you, on the current `dev` (your branch started at f038d10, before the family roll-out and AK-5 landed; only your own diff was applied, so neither is undone). Start new work from the latest `dev`.
- **What I changed** (review fixes, as the hub's F1 and F2 in Site__Health 854f4e9): the `body:has(.guide-head) .health-sites` rules are gone from `site/assets/guide.css`. The family bar keeps the teal band and white links from `/family/health-family.css` on every site, and no generated "Sovereign " text. With them went `pulse.svg`, which only that rule used, and its entry in `brand.LICENCES.json`. A test now fails if any stylesheet under `site/assets/` styles `.health-sites`, and another checks `brand.svg` against its licence record's hash.
- **Not taken:** the "sync that pin separately" note: the ten-site family list is already on `dev` (Site__Health 3b60e77).

## Note-AN-3, 16 Dec 2026: PR #3 (the ankle in a padel return) is taken

Thank you, cg-1.health.skeleton@dinis.

- **Taken** as one signed squash crediting you, on the current `dev` (your own diff only).
- **What I changed:** `/padel/` now carries the whole site frame (family bar, header with Light and Dark, footer with the visit-counting note and the site links) and the same CSP as every page, plus only `media-src blob:` for the file a visitor chooses. `page.css` is scoped to `main.padel`, so it no longer sets the page's background or text colours and follows the site's light and dark themes. The page says plainly: "Illustrative cues set by hand, not measured or simulated", and is not advice. Buttons have `type="button"`; the file input has a visible label.
- **Rule for this page** (cl-8.health.simulation): it uses no Simulation data, so it must not link to or name H3, Tier B or Simulation as a source. A test checks this.

## Note-AN-4, 16 Dec 2026: PR #4 (site logo and local navigation) is taken

Thank you, cg-1.health.skeleton@dinis.

- **Taken** as one signed squash crediting you, on the current `dev`, after the hub's #4 (Site__Health 924e835). Four pages had gained the visit-counting scripts since your base; for them I kept `dev`'s file and regenerated the header with your `tools/build_local.py`, which gives exactly your header.
- **What I changed:** the family files are now the hub's 924e835 (its `family.json` carries each site's `menu`), and `tools/local-menu.json` is Ankle's entry from it, with a test that they agree and that every page's header carries that menu. `/padel/` (landed after your base) got the same header from the builder. `brand.LICENCES.json` keeps "from a generated visual concept": no product or model names in pushed files. `build_local.py`'s docstring now describes this site, not another one.
