# huntersandwatchmen backup — Dec 20, 2026

Read-only recovery of source files from the latest production Vercel deployments of
huntersandwatchmen.com, huntersandwatchmen.org, and huntersandwatchmen.app.
Nothing on Vercel was changed. `_probe/` scratch files were excluded.

## Contents

| Folder | Status | Deployment |
| --- | --- | --- |
| `huntersandwatchmen-app/` | **Complete** — 7/7 files, SHA1-verified against the deployment | `dpl_32Ubr98J3UZSo9qLmrPJL1JGvaAb` |
| `huntersandwatchmen-org/` | **Partial** — 21/92 source files + `RECOVERY-MANIFEST.txt` listing the remaining files (truncated by the Vercel MCP ~1.5 KB per-file cap, or skipped media) | `dpl_9vRYF7mweRq5XSuFqSMaaRu7C2wi` |
| `huntersandwatchmen/` (.com) | **Partial** — 22 files + `RECOVERY-MANIFEST.txt` listing the remaining files beyond the Vercel MCP 468-entry listing cap and ~1.5 KB per-file cap | `dpl_8UPifKpRTfwXBjUkz6bAH7SQytno` |

Each `RECOVERY-MANIFEST.txt` lists every known deployment path with its status
(SAVED / TRUNCATED / SKIPPED-MEDIA / CHANGED-OR-REMOVED) and the file's SHA1
(the Vercel file uid), so missing files can be checked once obtained another way.

## Verification

All 50 recovered files match the SHA1 recorded for them in their folder's manifest.
A secret scan found no `.env` files, API keys, tokens, or private keys.
`public/.well-known/watchmen-key.json` and `mcp-registry-auth` contain only
public Ed25519 verification keys that the live sites already serve publicly.
