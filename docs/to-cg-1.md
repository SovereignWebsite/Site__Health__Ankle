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
