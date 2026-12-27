# INNERWORLDS development playbook

**Operating contract:** artwork-first, artist-controlled, private by default, zero new spending. This kit contains instructions and templates; it does not create permissions, accounts, models, or infrastructure. Use the repository and task-specific approval as source of truth. Start at [AGENTS.md](../../AGENTS.md).

## Feature lifecycle

| Gate | Actions and evidence | Stop if |
| --- | --- | --- |
| Intake | Read latest code, roadmap, open PRs, test results; identify existing functionality and intended change, identify owner/release scope | Overlap with another branch or ambiguous high-impact decision |
| Research | Resolve installed dependency versions; retrieve official documentation or Context7; compare alternatives; log sources and decision | Compatibility, cost or licensing unknown |
| Design | Describe user journey, data boundaries, failure states and acceptance criteria; use Figma/Refero/A1 Gallery when relevant | Significant design or privacy tradeoff needs owner decision |
| Build | Isolated branch or patch; reproduction test first on defects; small reversible changes | Conflicting work, unauthorized infrastructure change |
| Verify | Run relevant automated and manual checks; match actual tested revision; differentiate mocks and physical hardware results | Test fails, proof missing, necessary resource authorization absent |
| Preview | Only with approval; isolated environment/storage, no provider calls; test viewport and critical flows | Preview can touch real data or cost money |
| Release | Explicit applicable merge/production approval, rollback plan; confirm expected production revision and smoke checks | Approval or required checks missing, accidental auto-deploy exposure |
| Learn | Update verified status, decisions, tests, docs and model registry; add pending issues | Never mark untested work done |

For small fixes, compress documentation while preserving the same safety boundaries. In no-spend mode, disable billable endpoints in the test context and prove no outgoing provider calls. Free credits are not a license to make provider requests. Do not modify production spend settings just to achieve a test.

## Which tools to use

- Engineering process: Superpowers 7.1.0 (instead of simultaneously loading 6.4.2); Agent Engineering selectively for plan/verify/publish. Use one workflow as lead, others as supporting capability.
- Versioned docs: Context7 plus provider official release notes and pinned-source docs. When versions disagree, installed code and the matching source tag govern implementation; latest docs inform research.
- Product/design: Ambition Lenses for alternatives; Refero and A1 Gallery for interaction inspiration; Figma design-context for handoff; 21st UI selectively and adapted to the existing non-React app; Design accessibility reviews.
- Models: official model cards and engine releases, Hugging Face/Diffusers, ComfyUI/Draw Things/MLX research; local resource readings only with permission. Prompt authoring skills are not inference engines.
- Testing/release: GitHub, Node test runner, Playwright, Python unittest, Vercel logs/preview (approved), remote desktop for authorized local diagnostics. Existing external tools are sufficient; do not add paid services.
- Research: [research protocol](RESEARCH.md), not a separate competing product roadmap.

## Verification lanes

Read current scripts first. In the inspected 15.1 project snapshot the root `npm test` runs `node --test tests/*.test.js`, `npm run check` checks selected source modules, and `npm run e2e` runs the classic daily loop. The hosted code has additional `tests/*-browser.mjs` scripts: these are not automatically covered by the base CI just because they exist.

For a relevant release, run these in the isolated test checkout, with network/provider calls intercepted:
- Node tests, syntax checks for touched files (including hosted modules), relevant server-route tests.
- Playwright on Chromium at narrow 320px, common mobile 390px, desktop ~1366px; screenshots in a consistent environment. Manually inspect affected states, keyboard and reduced-motion behavior. Add Firefox/WebKit when compatibility-sensitive and supported.
- Local renderer/service: Python unittest with mocks, using `python3 -B -m unittest -v` from `mac-studio/` when installed environment permits. Resource-heavy real generation requires explicit approval; only one job and stop on pressure.
- Privacy/account/credit tests: synthetic test data, no actual keys, consent, cancellation, cross-tab state, account isolation and provider call count assertions.
- No production migrations or live payments. Real isolated storage checks require verified test-only credentials and approval.
- Kit lint: `python3 tools/development/check-kit.py` from repo root; no network or package install.

Document baseline vs after, failed and skipped checks, actual provider counts, resource readings, test commit and residual unknowns. See [templates](TEMPLATES.md).

## Rollback

Keep an isolated diff and known-good production commit; check whether deployment is automatic. Use reversible data contracts and feature flags where already supported. If storage changes are necessary, design read compatibility, backout and data-preservation tests first. Do not reset other developers' branches, remove user data, or deploy a rollback without applicable approval; report urgent blockers instead.
