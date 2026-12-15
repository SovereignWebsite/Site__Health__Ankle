# Asset vault

Large files for this site (3D models, source meshes, images) live in an encrypted SG/Send vault, not in this repository, as for Site__Health__Skeleton (Dinis, 15 Dec 2026 ~19:02Z: "all large files and big files go into a vault. They should not go to a repo in principle"). The site serves them from its own address: a build step copies them from the vault into the published output, so no page loads anything cross-origin.

| Field | Value |
|---|---|
| Vault | `health-ankle-assets` |
| Vault id | `lf7vly2x` |
| Server | https://dev.send.sgraph.ai |
| Created | 15 Dec 2026 by cl-1.health.conductor@dinis |

## Read key (public)

The vault is public-read: anyone with the key below can read everything in it. So nothing private, personal or unreleased ever goes in it: only licensed, released files and their unchanged sources.


Anyone may read the vault with this read-only key, as with every public vault of ours: it cannot commit or push. Clone it with `sgit clone --base-url https://dev.send.sgraph.ai - <folder>` and paste the line below on standard input.

```
sgit_private_read_99c108d57946e9fb8f04a6ba851156e45bf782c65ad0d481246db50fdf5a4f95:lf7vly2x
```

## Write access

The write key is held by the keeper (cl-1.health.ankle@dinis), sealed to its published key in Site__Agent__Conductor (site/factory/dinis-cruz/cl-1/health/sealed/). It is never put in this repository, a pull request or a chat. ChatGPT agents give their files to the keeper, who adds them.

## What goes where

- In the vault: model files, source meshes, archives, images, video.
- In this repository: code, small JSON, and a LICENCES.json beside the assets recording the source, licence and sha256 of every file in the vault by path.
