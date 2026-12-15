# Vanguard release candidate — QA milestone 43

## Verified candidate

- Commit: `2c88c10cece548d30988a159b9ba85b96073cfef`
- Branch: `lumenvale-combat-engine`
- Build root: `vanguard`
- Build command: `npm run build`
- Output: `dist`
- Node.js: 22
- CI: [run 49676620160](https://github.com/AnasAbuJamal/myFirstRepostory/actions/runs/49676620160), completed successfully on December 15, 2026.
- Integrated transformations: 26 original + 39 subsequent patches = 65; seven inline scripts checked.
- Release manifest and SHA-256 output checksum verified. A second build of the same commit produced byte-identical HTML and manifest.

## Verified automated browser coverage

- Three viewport smoke cycles (1280x800, 800x600, 390x844).
- Five repeated settings/reset/exit cycles with overlay cleanup.
- Two keyboard-accessibility cycles.
- Actual origin-scoped browser localStorage: modified camera settings persisted after reload; reset defaults persisted after another reload.
- Zero JavaScript page errors reported across these suites.
- Browser compatibility renderer, not hardware GPU verification.

[Browser screenshots and manifest artifact](https://github.com/AnasAbuJamal/myFirstRepostory/actions/runs/49676620160/artifacts/16944151257). Size 2,201,760 bytes; seven-day retention, expires December 22, 2026. Artifact digest: sha256:7ab6ad76aa38f2c1d872899fec3f3364e8e27c981b52d88ebb198f20858dd844.

## Production handoff

Existing Vercel project: lumenvale-vanguard. Latest production deployment verified READY at commit `f3b34a2d73c5c20c5ee036743d206cc1e71e74a6` (Pass 23), deployment `dpl_HTiQP8z18EbJXoL58EDbNwz6tiAv`. Live alias: https://lumenvale-vanguard.vercel.app.

The verified candidate is **not deployed**. Previous deployment request hit the daily quota; no new request was made during the reported cooldown. When deployment is available, use the exact verified candidate commit, retain the existing production configuration and protection, verify READY and commit metadata, inspect the deployed build manifest and run post-deploy browser checks before declaring release complete. Retain the previous READY deployment as rollback candidate. No billing, access-control, or production-alias changes were made in this milestone.

## Remaining scope

Permanent campaign storage is not implemented. Actual hardware GPU performance, full gameplay coverage, and live production smoke testing are not established. These are separate from the verified interface and build checks. The original 43-milestone plan is at its final release gate; production deployment is outstanding, so do not describe the entire game as 100% complete.

