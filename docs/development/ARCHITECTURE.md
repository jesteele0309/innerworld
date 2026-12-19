# Architecture map

Observed local baseline: Priority 15.1 snapshot. Inspect actual tree and deployed configuration before modifying. This guide records module boundaries, not a mandate to replatform.

| Concern | Existing locations |
| --- | --- |
| Hosted shell, routing, shared design | `innerworlds-web/index.html`, `workspace.js`, `wayfinding.js`, `design.css` and feature styles/views |
| Local/classic app | Root `server.js`, `src/`, `index.html`; stay compatible with deployed and local surfaces as relevant |
| Studio and generation | `studio.js`, `engine.js`, `painter.js`, `variations.js`, `api/paint.js`, `original.js` |
| Canvas and preservation | `living.js`, `canvas-view.js`, `canvas-panels.js`, `draft-model.js`, `draft-view.js`, `director-area.js` |
| Signature and personal guidance | `signature.js`, `atlas.js`, `language.js`, `collection-memory.js`, `curator.js`, `calibration.js`, `validation.js`, `evolution.js`, `retraining.js` |
| Accounts, sync, storage | `account.js`, `account-data.js`, `cloud.js`, `cloud-resume.js`, `storage.js`, `api/artist.js`, `api/sync.js` |
| Billing and AI gating | `membership.js`, `credits.js`, `api/membership.js`, `api/insight.js`, `api/finetune.js`; inspect server-side limits alongside client pause |
| Local image bridge | `mac-studio/studio.py`, `render.py`, two `.command` launchers; local binary/weights outside repo |
| Deployment | Hosted `vercel.json`; Node 22.x, `@vercel/blob` 2.9.0 in inspected package; root GitHub Actions test workflow |

The current hosted app uses modular JavaScript/CSS with Vercel functions. Use the existing module interfaces, stable routes and data shapes. A new framework or database requires a separate evidence-backed architecture decision, not an incidental dependency upgrade.

## Data paths

1. Local creative input → browser state → on-device tools (no provider required).
2. Explicit, permitted generation → validated prompt/seed/shape → paired loopback service → fixed engine + local weights → temporary PNG → browser review.
3. Optional hosted AI → gated server function/credit accounting → authorized provider (billable or potentially billable; disabled in no-spend tests).
4. Artist-enabled cloud sync → encrypted workspace parts and revision index → private Vercel Blob. Journal/birth/profile privacy exceptions require exact schema review; no blanket claims that all prompts are non-sensitive.
5. Future collaboration → explicit, scoped shared artifact record with server-authorized audience; never reuse encrypted private workspace identifiers as public objects.

Preserve capability negotiation, stable identifiers, cancel and failure states, old-data compatibility and repeat-safe operations. For future shared/cost-bearing workloads, evaluate scaling need and storage semantics first. Supabase may be researched for collaborative transactions, but is not in the observed current dependency set and no new DB is authorized.
