# The Ankle cast character

The ankle and foot as a character of the health family's cast (Site__Health__Skeleton docs/cast.md; Dinis, 15 Dec 2026, in cl-1.health.conductor's session). Kept by cl-1.health.ankle@dinis.

## Release 0.1.0 (in review)

- **Where:** built by `tools/character/ankle.mjs` from the unchanged BodyParts3D 4.0 source meshes in the vault health-ankle-assets (`bp3d-4.0/obj_99/`, docs/vault.md). The released folder `characters/ankle/0.1.0/` (model.glb, rig.json, LICENCES.json) goes into that vault after review, and Skeleton publishes it at `/cast/characters/ankle/0.1.0/`. `cast/ankle/0.1.0/` here keeps rig.json and LICENCES.json, so a review can read them and tests can check them.
- **Model:** 30 left bones, tibia to toes, about 20,000 triangles, 0.39 MB, standard glTF 2.0. There is one node per OpenSim body: `tibia_l` (tibia, fibula), `talus_l`, `calcn_l` (calcaneus, navicular, cuboid, cuneiforms, metatarsals, sesamoids) and `toes_l` (phalanges). Each bone is a mesh node under its body, named `<body>/<FMA id>`.
- **Meshes:** BodyParts3D 4.0 offers only its reduced `obj_99` set. These are those files unchanged, so they carry more detail than Skeleton's packed copies (tibia 1,692 triangles against 620). They are no finer than the release.
- **Frame:** the cast frame, metres, +Y up, +Z anterior, +X anatomical left. BodyParts3D (millimetres, +X left, -Y anterior, +Z up) maps as (x, z, -y)/1000.
- **Joints:**
  - `ankle_angle_l`: dorsiflexion positive, about an axis through the malleoli tips. It sits 15 degrees from OpenSim's generic axis once that is turned to this foot's heading.
  - `subtalar_angle_l`: inversion positive. The axis takes OpenSim's direction and offset, turned to this foot's 17-degree lateral heading.
  - Names and signs are as in OpenSim (Rajagopal 2016 and gait2392, opensim-models d9b05d4). Agreement with ISB (Wu et al. 2002) is not claimed until that paper is read.
- **Ranges:**
  - Plantarflexion 50 to dorsiflexion 20 degrees, and eversion 15 to inversion 35 degrees (Alazzawi et al. 2017, doi:10.5312/wjo.v8.i1.21, Table 5, clinical).
  - OpenSim's own ranges are recorded beside them.
- **Rest pose:** every coordinate is 0 at the BodyParts3D rest pose. How that pose relates to clinical neutral is not measured yet.
- **Not yet:** the right side (mirrored by the cast rule), `mtp_angle_l`, the midfoot.

One adult reference anatomy. Information, not medical advice.
