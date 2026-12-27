# Continuous research and opportunity watch

**Cadence:** owner-configured recurring review. Read-only report, no install, upgrades, downloads, paid API, repository writes or deployment. A recurring task can deliver the review without adding infrastructure. Keep individual schedules and private research preferences in authorized storage.

## Sources and freshness

Source order: current repo/package and model pins → official version-matched documentation/Context7 → maintainer release notes/model cards/license/full paper → reproducible technical reports → design reference catalogs. Date the review and capture source link, source version/publication date and the inspected repo commit (if accessible). Mark inaccessible sources; avoid treating social posts, marketing claims or an untested benchmark as proof. Never give private artwork or prompts to external research APIs.

| Area | Preferred source |
| --- | --- |
| Agent workflow and skills | https://developers.openai.com/plugins/concepts/skills ; https://developers.openai.com/blog/rethinking-skills-and-prompts-for-gpt-6-astra ; https://github.com/obra/superpowers/releases |
| API / library docs | https://context7.com/docs/overview ; official docs and pinned release tags |
| Local renderer and models | https://github.com/leejet/stable-diffusion.cpp/releases ; https://huggingface.co/docs/hub/model-cards ; https://huggingface.co/docs/diffusers/ ; https://github.com/Comfy-Org/ComfyUI ; https://drawthings.ai/ ; https://github.com/ml-explore/mlx-examples |
| Research | https://arxiv.org/ ; paper/code/model-card evidence for conditioning, editing, personalization and evaluation |
| Platform & dependency health | https://vercel.com/docs ; https://github.blog/changelog/ ; https://nodejs.org/en/about/previous-releases ; https://docs.github.com/en/code-security |
| QA / UX | https://playwright.dev/docs/ ; https://www.w3.org/WAI/standards-guidelines/wcag/ ; https://refero.design/ ; official release notes for relevant product patterns |

## Triage

Evaluate each candidate: relevance to active roadmap; demonstrable artistic benefit or engineering gain; supported/pinned APIs; device memory/disk/runtime; privacy, commercial license, provenance and dependencies; total costs; failure/recovery path. Score each 0–2 (unknown / mixed / favorable) only as a triage heuristic, not a fidelity score. A hard blocker (spend, unexplained permission/licensing, unsupported device, data exposure) prevents adoption regardless of other scores. Separate security urgency from routine updates.

Disposition: **adopt proposal** (evidence supports a reviewed PR), **experiment** (need safe bounded test), **monitor** (immature or not relevant yet), **reject** (known blocker). No automatic changes.

## Recurring report prompt

> Read-only INNERWORLDS Technology Watch. Inspect current public official documentation, model cards, primary papers and release notes for meaningful developments since the previous report. If authorized access is available, read the latest verified production branch (currently innerworlds-web; default main is distinct) and open PRs in this repository and compare the active roadmap and actual package/model pins. Prioritize reference-conditioned image generation/editing on resource-constrained devices, artistic fidelity and personalized model evaluation, UX/accessibility, secure/private sync and scoped collaboration, Vercel/GitHub/JavaScript/Python/testing/tooling improvements and relevant dependency security notices. Distinguish supported today, candidate, and unverified. Report only material changes in a short table: verified date and direct sources, relevance/milestone, what changed, compatibility/resources, license/privacy/cost, recommended evidence or experiment, and decision (propose / experiment / monitor / reject). Add top three actionable recommendations and blockers; do not repeat old announcements unless status changed. Cite official sources. If sources or repo are unavailable say so. Do not send private data, install anything, generate images, use paid services, modify files/repo/settings, open PRs, deploy, contact anyone or commit the artist to spend. Deliver the report in ChatGPT, with no paid provider calls.

Compare with available prior reports. Include a prompt for one no-cost bounded test only if it would answer a concrete question. The founder decides whether to add it to the next feature plan.

## Baseline research (2026-12-19; review before updating)

- Superpowers: select one compatible lead version rather than loading multiple copies. Upstream: https://github.com/obra/superpowers/releases .
- Context7 provides version-scoped source documentation. https://context7.com/docs/tips ; use with actual package versions rather than automatically applying latest API examples.
- Existing Node 22 project remains supported in the published release listing; do not migrate simply for novelty. https://nodejs.org/en/about/previous-releases .
- Upstream stable-diffusion.cpp supports newer model families, but that does not establish feasibility on every target device. https://github.com/leejet/stable-diffusion.cpp ; research a small controlled candidate before installation.
- IP-Adapter supports visual reference conditioning in compatible diffusion pipelines; ControlNet can add structural constraints; no support claim for the pinned local executable. https://huggingface.co/docs/diffusers/using-diffusers/ip_adapter .
- Vercel's environment docs, updated 2026-12-16 when inspected, distinguish preview from production variables and promotion. https://vercel.com/docs/deployments/environments .
- Playwright supports screenshot comparison and axe integration; manual review remains necessary. https://playwright.dev/docs/test-snapshots ; https://playwright.dev/docs/accessibility-testing .
